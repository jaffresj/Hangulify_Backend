const professorStudent = require('../models/ProfessorStudent');
const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');
const User = require('../models/User');

const fs = require("fs");
const path = require("path");
const { Op, Sequelize } = require('sequelize');
const sharp = require('sharp');

exports.createCourse = async (req, res) => {
  const { title, description, is_public } = req.body;
  let sections = req.body.sections;
  const professor_id = req.user.id;

  if (typeof sections === "string") {
    sections = JSON.parse(sections);
  }

  const transaction = await Course.sequelize.transaction();
  const uploadedFiles = [];
  const tempPath = path.join(__dirname, "../uploads/temp");

  try {
    const professor = await User.findByPk(professor_id, { attributes: ["username"] });
    if (!professor) {
      return res.status(404).send({ error: "Professeur non trouvé" });
    }

    const course = await Course.create(
      { title, description, professor_id, professor_username: professor.username, is_public },
      { transaction }
    );

    const courseFolder = path.join(__dirname, "../uploads", course.id.toString());
    fs.mkdirSync(courseFolder, { recursive: true });

    if (sections && Array.isArray(sections)) {
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const file = req.files.find((f) => f.fieldname === `sections[${i}][file]`);

        let filePath = null;
        if (file) {
          const originalPath = path.join(tempPath, file.originalname);
          const extname     = path.extname(file.originalname);
          const basename    = path.basename(file.originalname, extname);
          const destJpgPath = path.join(courseFolder, file.originalname);
          const webpName    = basename + '.webp';
          const destWebpPath= path.join(courseFolder, webpName);
        
          fs.renameSync(originalPath, destJpgPath);
        
          await sharp(destJpgPath)
            .webp({ quality: 80, lossless: false })
            .toFile(destWebpPath);
        
          fs.unlinkSync(destJpgPath);
        
          filePath = `/uploads/${course.id}/${webpName}`;
          uploadedFiles.push(destWebpPath);
        }

        await CourseSection.create(
          {
            course_id: course.id,
            section_order: i + 1,
            title: section.type === "title" ? section.title : null,
            content: section.type === "text" ? section.content : null,
            youtube_url: section.type === "youtube" ? section.youtube_url : null,
            file_path: filePath,
            file_type: file ? file.mimetype : null,
            section_type: section.type,
          },
          { transaction }
        );
      }
    }

    await transaction.commit();
    res.status(201).send({ message: "Cours créé avec succès", course });
  } catch (error) {
    await transaction.rollback();

    uploadedFiles.forEach((filePath) => {
      fs.unlinkSync(filePath);
    });

    console.error("Erreur lors de la création du cours :", error);
    res.status(500).send({ error: "Erreur lors de la création du cours" });
  }
};


exports.getCourse = async (req, res) => {
  const courseId = req.params.id;
  const userId = req.user ? req.user.id : null;
  const userRole = req.user ? req.user.role : null;

  try {
    const course = await Course.findByPk(courseId, {
      include: [
        { model: User, attributes: ['username'], as: 'professor' },
        { model: CourseSection, as: 'sections', order: [['section_order', 'ASC']] }
      ],
    });

    if (!course) {
      return res.status(404).send({ error: 'Cours non trouvé' });
    }

    let hasAccess = false;

    if (course.is_public) {
      hasAccess = true;
    } else if (userRole === 'admin' || userRole === 'superAdmin') {
      hasAccess = true;
    } else if (course.is_public) {
      hasAccess = true;
    } else {
      const isProfessor = course.professor_id === userId;
      const isStudent = await professorStudent.findOne({ where: { professor_id: course.professor_id, student_id: userId } });

      if (isProfessor || isStudent) {
        hasAccess = true;
      }
    }

    if (!hasAccess) {
      return res.status(403).send({ error: 'Accès interdit : Vous ne pouvez pas accéder à ce cours.' });
    }

    const sections = await CourseSection.findAll({
      where: { course_id: courseId },
      order: [['section_order', 'ASC']],
      attributes: [
        "id",
        "section_type",
        "title",
        "content",
        [CourseSection.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"],
        "file_type",
        "section_order",
        "youtube_url",
      ]
    });

    res.status(200).send({
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        is_public: course.is_public,
        professor: course.professor,
        sections: sections.map(section => ({
          id: section.id,
          section_order: section.section_order,
          title: section.title,
          content: section.content,
          file_path: section.file_path,
          file_type: section.file_type,
          section_type: section.section_type,
          youtube_url: section.youtube_url,
        }))
      }
    });

  } catch (error) {
    console.error("Erreur lors de la récupération du cours :", error);
    res.status(500).send({ error: "Erreur lors de la récupération du cours" });
  }
};


exports.getCoursesList = async (req, res) => {
  const { search, page = 1, limit = 10 } = req.query;
  const userId = req.user ? req.user.id : null;
  const userRole = req.user ? req.user.role : null;
  let whereCondition = {};

  try {
    if (!req.user) {
      whereCondition = { is_public: true };
    } else {
      whereCondition = {
        [Op.or]: [
          { is_public: true },
          { professor_id: userId },
          {
            professor_id: { 
              [Op.in]: Sequelize.literal(`(SELECT professor_id FROM professor_students WHERE student_id = ${userId})`)
            }
          }
        ]
      };

      if (userRole === 'admin' || userRole === 'superAdmin') {
        whereCondition = {};
      }
    }

    if (search) {
      whereCondition = {
        ...whereCondition,
        [Op.and]: [
          {
            [Op.or]: [
              { title: { [Op.like]: `%${search}%` } },
              { '$professor.username$': { [Op.like]: `%${search}%` } }
            ]
          }
        ]
      };
    }

    const offset = (page - 1) * limit;

    const result = await Course.findAndCountAll({
      where: whereCondition,
      include: [{ model: User, attributes: ['username'], as: 'professor' }],
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(result.count / limit);

    res.status(200).send({
      courses: result.rows.map(course => ({
        id: course.id,
        title: course.title,
        description: course.description,
        is_public: course.is_public,
        professor: course.professor
      })),
      totalPages
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la liste des cours :', error);
    res.status(500).send({ error: 'Erreur lors de la récupération de la liste des cours' });
  }
};


exports.updateCourse = async (req, res) => {
  const courseId = req.params.id;
  const { title, description, is_public } = req.body;
  let sections = req.body.sections;

  if (typeof sections === "string") {
    sections = JSON.parse(sections);
  }

  const transaction = await Course.sequelize.transaction();
  const uploadedFiles = [];
  const filesToDelete = [];

  try {
    const course = await Course.findOne({
      where: { id: courseId, professor_id: req.user.id },
      include: [{ model: CourseSection, as: "sections" }],
    });

    if (!course) {
      return res.status(404).send({ error: "Cours non trouvé ou accès non autorisé" });
    }

    course.title = title;
    course.description = description;
    course.is_public = is_public;
    await course.save({ transaction });

    const courseFolder = path.join(__dirname, "../uploads", courseId.toString());
    fs.mkdirSync(courseFolder, { recursive: true });

    if (!sections) {
      sections = [];
    }

    for (const section of course.sections) {
      let sectionExists = false;
      for (let i = 0; i < sections.length; i++) {
        if (section.id + "" === sections[i].id) {
          sectionExists = true;
          break;
        }
      }
      
      if (!sectionExists) {
        if (section.file_path) {
          const filePath = path.join(__dirname, "../", section.file_path);
          if (fs.existsSync(filePath)) {
            filesToDelete.push(filePath);
          }
        }
        await section.destroy({ transaction });
      }
    }

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const file = req.files.find((f) => f.fieldname === `sections[${i}][file]`);

        const existingSection = await CourseSection.findOne({ where: { id: section.id } });
        if (section.id && existingSection) {
          if (file) {
            if (existingSection.file_path) {
              const oldFilePath = path.join(__dirname, "../", existingSection.file_path);
              if (fs.existsSync(oldFilePath)) {
                filesToDelete.push(oldFilePath);
              }
            }

            const tempFile  = path.join(__dirname, "../uploads/temp", file.originalname);
            const ext       = path.extname(file.originalname);            
            const base      = path.basename(file.originalname, ext);      
            const webpName  = `${base}.webp`;                             
            const destWebp  = path.join(courseFolder, webpName);          

            await sharp(tempFile)
              .webp({ quality: 80 })
              .toFile(destWebp);

            try {
              fs.unlinkSync(tempFile);
            } catch (err) {
              console.warn(`Impossible de supprimer le temp ${tempFile} :`, err.code);
            }

            existingSection.file_path = `/uploads/${courseId}/${webpName}`;
            existingSection.file_type = 'image/webp';

            uploadedFiles.push(destWebp);
          } else if (!file && section.type === "file") {
              existingSection.file_path = existingSection.file_path;
              existingSection.file_type = existingSection.file_type;
            }
  
            existingSection.title = section.type === "title" ? section.title : null;
            existingSection.content = section.type === "text" ? section.content : null;
            existingSection.youtube_url = section.type === "youtube" ? section.youtube_url : null;
            existingSection.section_order = i + 1;
            existingSection.section_type = section.type;
            await existingSection.save({ transaction });
        } else {
          let newFilePath = null;
          if (file) {
            const tempFile = path.join(__dirname, "../uploads/temp", file.originalname);
            const ext      = path.extname(file.originalname);
            const base     = path.basename(file.originalname, ext);
            const webpName = base + '.webp';
            const destWebp = path.join(courseFolder, webpName);
          
            await sharp(tempFile)
              .webp({ quality: 80 })
              .toFile(destWebp);
          
            fs.unlinkSync(tempFile);
          
            newFilePath = `/uploads/${courseId}/${webpName}`;
            uploadedFiles.push(destWebp);
          }
  
          await CourseSection.create(
            {
              course_id: course.id,
              section_order: i + 1,
              title: section.type === "title" ? section.title : null,
              content: section.type === "text" ? section.content : null,
              youtube_url: section.type === "youtube" ? section.youtube_url : null,
              file_path: newFilePath,
              file_type: file ? file.mimetype : null,
              section_type: section.type
            },
            { transaction }
          );
        }
    }

    await transaction.commit();

    filesToDelete.forEach((filePath) => {
      fs.unlink(filePath, (err) => {
        if (err) console.error("Erreur lors de la suppression du fichier :", filePath, err);
      });
    });

    res.status(200).send({ message: "Cours mis à jour avec succès" });
  } catch (error) {
    await transaction.rollback();

    uploadedFiles.forEach((filePath) => {
      fs.unlinkSync(filePath);
    });

    console.error("Erreur lors de la mise à jour du cours :", error);
    res.status(500).send({ error: "Erreur lors de la mise à jour du cours" });
  }
};


exports.deleteCourse = async (req, res) => {
  const courseId = req.params.id;
  const professorId = req.user.id;

  try {
    const course = await Course.findOne({
      where: { id: courseId, professor_id: professorId },
      include: [{ model: CourseSection, as: "sections" }],
    });

    if (!course) {
      return res.status(404).send({ error: "Cours non trouvé ou vous n'êtes pas autorisé à le supprimer" });
    }

    const courseFolder = path.join(__dirname, "../uploads", courseId.toString());

    const filePaths = course.sections
      .filter((section) => section.file_path)
      .map((section) => path.join(__dirname, "../", section.file_path));

    filePaths.forEach((filePath) => {
      fs.unlink(filePath, (err) => {
        if (err) {
          console.error(`Erreur lors de la suppression du fichier : ${filePath}`, err);
        } else {
          console.log(`Fichier supprimé : ${filePath}`);
        }
      });
    });

    await CourseSection.destroy({ where: { id: courseId } });
    await course.destroy();

    if (fs.existsSync(courseFolder)) {
      fs.rm(courseFolder, { recursive: true, force: true }, (err) => {
        if (err) {
          console.error(`Erreur lors de la suppression du dossier : ${courseFolder}`, err);
        } else {
          console.log(`Dossier supprimé : ${courseFolder}`);
        }
      });
    }

    res.status(200).send({ message: "Cours supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression du cours :", error);
    res.status(500).send({ error: "Erreur lors de la suppression du cours" });
  }
};
