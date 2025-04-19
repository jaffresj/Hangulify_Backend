const professorStudent = require('../models/ProfessorStudent');
const User = require('../models/User');
const transporter = require('../utils/email');
const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');
const { encrypt } = require('../utils/cryptoUtils');
const handlebars = require('handlebars');

const fs = require('fs');
const path = require('path');

exports.getStudents = async (req, res) => {
    const professorId = req.user.id;

    try {
        const students = await professorStudent.findAll({
            where: { professor_id: professorId },
            include: [{ model: User, as: 'Student', attributes: ['id', 'username', 'email'] }],
        });

        res.status(200).send(students.map(student => student.Student));
    } catch (error) {
        console.error("Erreur lors de la récupération des étudiants :", error);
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

        const encryptEmail = encrypt(email);

        const student = await User.findOne({ where: { email: encryptEmail } });
        if (!student) {
            return res.status(404).send({ error: 'Étudiant non trouvé' });
        }

        const lang = student.lang;

        let pathToTemplate = '../templateMails/enInviteStudents.hbs';
        let subject = 'Invitation to join a course';

        if (lang === "fr") {
            pathToTemplate = '../templateMails/frInviteStudents.hbs';
            subject = 'Invitation à rejoindre un cours';
        } else if (lang === "kr") {
            pathToTemplate = '../templateMails/krInviteStudents.hbs';
            subject = '수업 초대';
        }
        
        const templateSource = fs.readFileSync(path.join(__dirname, pathToTemplate), 'utf-8');
        const template = handlebars.compile(templateSource);

        const emailContent = template({
            username: professor.username,
        });

        await professorStudent.create({ professor_id: professorId, student_id: student.id });

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: student.email,
                subject: subject,
                html: emailContent,
            });
            console.log("✅ Email envoyé");
        } catch (error) {
            console.error("❌ Erreur envoi email :", error);
        }

        res.status(200).send({ message: 'Invitation envoyée avec succès' });
    } catch (error) {
        console.error("Erreur lors de l'invitation de l'étudiant :", error);
        res.status(500).send({ error: "Erreur lors de l'envoi de l'invitation" });
    }
};

exports.updateStudentsList = async (req, res) => {
    const professorId = req.user.id;
    const { studentIds, lang } = req.body;

    try {
        const professor = await User.findByPk(professorId);
        if (!professor) {
            return res.status(404).send({ error: "Professeur non trouvé" });
        }

        const currentStudents = await professorStudent.findAll({ where: { professor_id: professorId } });
        const currentStudentIds = currentStudents.map(student => student.student_id);

        const studentsToRemove = currentStudentIds.filter(id => !studentIds.includes(id));
        const newStudentEntries = studentIds
            .filter(id => !currentStudentIds.includes(id))
            .map(id => ({ professor_id: professorId, student_id: id }));

        await professorStudent.destroy({ where: { professor_id: professorId, student_id: studentsToRemove } });

        await professorStudent.bulkCreate(newStudentEntries);

        for (const studentId of studentsToRemove) {
            const student = await User.findByPk(studentId, { attributes: ["email", "username"] });

            const lang = student.lang;

            let pathToTemplate = '../templateMails/enRemoveStudents.hbs';
            let subject = 'Access to courses removed';
    
            if (lang === "fr") {
                pathToTemplate = '../templateMails/frRemoveStudents.hbs';
                subject = "Suppression de l'accès aux cours";
            } else if (lang === "kr") {
                pathToTemplate = '../templateMails/krRemoveStudents.hbs';
                subject = '과정에 대한 접근이 제거됨';
            }

            const templateSource = fs.readFileSync(path.join(__dirname, pathToTemplate), 'utf-8');
            const template = handlebars.compile(templateSource);

            const emailContent = template({
                studentUsername: student.username,
                professorUsername: professor.username,
            });

            if (student) {
                try {
                    await transporter.sendMail({
                        from: process.env.EMAIL_USER,
                        to: student.email,
                        subject: subject,
                        html: emailContent,
                    });
                    console.log("✅ Email envoyé");
                } catch (error) {
                    console.error("❌ Erreur envoi email :", error);
                }
            }
        }

        res.status(200).send({ message: "Liste des étudiants mise à jour avec succès" });
    } catch (error) {
        console.error("Erreur lors de la mise à jour des étudiants :", error);
        res.status(500).send({ error: "Erreur lors de la mise à jour des étudiants" });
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
                        "youtube_url",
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