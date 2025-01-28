const professorStudent = require('../models/ProfessorStudent');
const User = require('../models/User');
const transporter = require('../utils/email');
const CourseAccess = require('../models/CourseAccess');
const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');

exports.getStudents = async (req, res) => {
    const professorId = req.user.id;

    try {
        const students = await professorStudent.findAll({
            where: { professor_id: professorId },
            include: [{ model: User, as: 'Student', attributes: ['id', 'username', 'email'] }],
        });

        res.status(200).send(students.map(student => student.Student));
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération des étudiants' });
    }
};


exports.inviteStudent = async (req, res) => {
    const professorId = req.user.id;
    const { email } = req.body;

    try {
        const professor = await User.findByPk(professorId, { attributes: ['username'] });
        if (!professor) {
            return res.status(404).send({ error: 'Professeur non trouvé' });
        }

        const student = await User.findOne({ where: { email } });
        if (!student) {
            return res.status(404).send({ error: 'Étudiant non trouvé' });
        }

        await professorStudent.create({ professor_id: professorId, student_id: student.id });

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Invitation à rejoindre un cours',
            html: `<p>Bonjour,</p>
                   <p>Vous avez été invité à rejoindre les cours de ${professor.username}. Connectez-vous pour accéder aux cours.</p>`,
        });

        res.status(200).send({ message: 'Invitation envoyée avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'envoi de l\'invitation' });
    }
};


exports.setCourseAccess = async (req, res) => {
    const { courseId, studentIds } = req.body;

    try {
        await CourseAccess.destroy({ where: { course_id: courseId } });

        const accessEntries = studentIds.map(studentId => ({
            course_id: courseId,
            student_id: studentId,
        }));
        await CourseAccess.bulkCreate(accessEntries);

        res.status(200).send({ message: 'Accès mis à jour avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la mise à jour des accès' });
    }
};


exports.getCoursesByProfessor = async (req, res) => {
    const professorId = req.user.id;
  
    try {
      const courses = await Course.findAll({
        where: { professor_id: professorId },
        attributes: ["id", "title", "description", "is_public", "createdAt"],
        include: [
          {
            model: CourseSection,
            as: "sections",
            attributes: [
              "id",
              "section_type",
              "title",
              "content",
              [CourseSection.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"],
              "file_type",
              "section_order",
            ],
            order: [["section_order", "ASC"]],
          },
        ],
        order: [["createdAt", "DESC"]],
      });
  
      res.status(200).send(courses.map((course) => ({
        id: course.id,
        ...course.toJSON(),
      })));
    } catch (error) {
      console.error("Erreur lors de la récupération des cours et sections :", error);
      res.status(500).send({ error: "Erreur lors de la récupération des cours" });
    }
  };  
  
