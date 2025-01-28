const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');
const CourseAccess = require('../models/CourseAccess');
const User = require('../models/User');

const fs = require("fs");
const path = require("path");
const { type } = require('os');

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

    // Créer le cours et obtenir son ID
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
          const destinationPath = path.join(courseFolder, file.originalname);
          fs.renameSync(path.join(tempPath, file.originalname), destinationPath);
          filePath = `/uploads/${course.id}/${file.originalname}`;
          uploadedFiles.push(destinationPath);
        }

        await CourseSection.create(
          {
            course_id: course.id,
            section_order: i + 1,
            title: section.type === "title" ? section.title : null,
            content: section.type === "text" ? section.content : null,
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
    const userId = req.user.id;
    const userRole = req.user.role;

    try {
        const course = await Course.findByPk(courseId, {
            include: [{ model: User, attributes: ['username'], as: 'professor' }],
        });

        if (!course) {
            return res.status(404).send({ error: 'Cours non trouvé' });
        }

        if (!course.is_public) {
            const isProfessor = course.professor_id === userId;
            const isAdmin = userRole === 'admin' || userRole === 'superAdmin';

            if (!isProfessor && !isAdmin) {
                const access = await CourseAccess.findOne({ where: { course_id: courseId, student_id: userId } });
                if (!access) {
                    return res.status(403).send({ error: 'Accès interdit : vous n\'êtes pas autorisé à accéder à ce cours privé' });
                }
            }
        }

        const sections = await CourseSection.findAll({
            where: { course_id: courseId },
            order: [['section_order', 'ASC']],
        });

        res.status(200).send({ course, sections });
    } catch (error) {
        console.error('Erreur lors de la récupération du cours :', error);
        res.status(500).send({ error: 'Erreur lors de la récupération du cours' });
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
  
              const newFilePath = `/uploads/${courseId}/${file.originalname}`;
              fs.renameSync(
                path.join(__dirname, "../uploads/temp", file.originalname),
                path.join(courseFolder, file.originalname)
              );
              existingSection.file_path = newFilePath;
              existingSection.file_type = file.mimetype;
            } else if (!file && section.type === "file") {
              existingSection.file_path = existingSection.file_path;
              existingSection.file_type = existingSection.file_type;
            }
  
            existingSection.title = section.type === "title" ? section.title : null;
            existingSection.content = section.type === "text" ? section.content : null;
            existingSection.section_order = i + 1;
            existingSection.section_type = section.type;
            await existingSection.save({ transaction });
        } else {
          let newFilePath = null;
          if (file) {
            newFilePath = `/uploads/${courseId}/${file.originalname}`;
            fs.renameSync(
              path.join(__dirname, "../uploads/temp", file.originalname),
              path.join(courseFolder, file.originalname)
            );
            uploadedFiles.push(newFilePath);
          }
  
          await CourseSection.create(
            {
              course_id: course.id,
              section_order: i + 1,
              title: section.type === "title" ? section.title : null,
              content: section.type === "text" ? section.content : null,
              file_path: newFilePath,
              file_type: file ? file.mimetype : null,
              section_type: section.type,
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

    await CourseAccess.destroy({ where: { course_id: courseId } });
    await CourseSection.destroy({ where: { course_id: courseId } });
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
