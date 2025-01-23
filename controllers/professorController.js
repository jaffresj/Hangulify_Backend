const professorStudent = require('../models/ProfessorStudent');
const User = require('../models/User');
const transporter = require('../utils/email');
const CourseAccess = require('../models/CourseAccess');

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
