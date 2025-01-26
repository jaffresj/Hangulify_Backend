const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');
const CourseAccess = require('../models/CourseAccess');
const User = require('../models/User');

const fs = require("fs");
const path = require("path");

exports.createCourse = async (req, res) => {
    const { title, description, is_public } = req.body;
    let sections = req.body.sections;
    const professor_id = req.user.id;
  
    if (typeof sections === "string") {
      sections = JSON.parse(sections);
    } else {
      sections = sections.map((section) => Object.assign({}, section));
    }
  
    const transaction = await Course.sequelize.transaction();
    const uploadedFiles = [];
    try {
      const professor = await User.findByPk(professor_id, { attributes: ["username"] });
      if (!professor) {
        return res.status(404).send({ error: "Professeur non trouvé" });
      }
  
      const course = await Course.create(
        {
          title,
          description,
          professor_id,
          professor_username: professor.username,
          is_public,
        },
        { transaction }
      );
  
      if (sections && Array.isArray(sections)) {
        for (let i = 0; i < sections.length; i++) {
          const section = sections[i];
          const file = req.files.find((f) => f.fieldname === `sections[${i}][file]`);
          
          if (file) {
            uploadedFiles.push(file.path);
          }
  
          await CourseSection.create(
            {
              course_id: course.id,
              section_order: i + 1,
              title: section.type === "title" ? section.title : null,
              content: section.type === "text" ? section.content : null,
              file_path: file ? `/uploads/${file.filename}` : null,
              file_type: section.type === "file" ? file.mimetype : null,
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
      for (const filePath of uploadedFiles) {
        fs.unlinkSync(filePath);
      }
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

    for (const section of course.sections) {
      const updatedSection = sections.find((s) => s.id === section.id);

      if (updatedSection && updatedSection.type === "file" && section.file_path) {
        filesToDelete.push(path.join(__dirname, "../uploads", section.file_path));
      }
    }

    await CourseSection.destroy({ where: { course_id: courseId }, transaction });

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const file = req.files.find((f) => f.fieldname === `sections[${i}][file]`);

      if (file) {
        uploadedFiles.push(file.path);
      }

      await CourseSection.create(
        {
          course_id: course.id,
          section_order: i + 1,
          title: section.type === "title" ? section.title : null,
          content: section.type === "text" ? section.content : null,
          file_path: file ? `/uploads/${file.filename}` : null,
          file_type: section.type === "file" ? file.mimetype : null,
          section_type: section.type,
        },
        { transaction }
      );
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
        const course = await Course.findOne({ where: { id: courseId, professor_id: professorId } });
        if (!course) {
            return res.status(404).send({ error: 'Cours non trouvé ou vous n\'êtes pas autorisé à le supprimer' });
        }

        await CourseAccess.destroy({ where: { course_id: courseId } });

        await course.destroy();

        res.status(200).send({ message: 'Cours supprimé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la suppression du cours' });
    }
};
