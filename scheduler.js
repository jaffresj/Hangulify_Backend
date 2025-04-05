const cron = require('node-cron');
const Homework = require('./models/Homework');
const User = require('./models/User');
const transporter = require('./utils/email');
const { Op } = require('sequelize');
const handlebars = require('handlebars');

const fs = require('fs');
const path = require('path');

// Rappels pour les étudiants
cron.schedule('0 9 * * *', async () => { // Exécuté tous les jours à 9h
    try {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const homeworks = await Homework.findAll({
            where: {
                due_date: {
                    [Op.between]: [new Date(), tomorrow],
                },
            },
        });

        for (const homework of homeworks) {
            const student = await User.findByPk(homework.student_id); 

            const lang = student.lang;

            let pathToTemplate = './templateMails/enReminberStudents.hbs';
            let subject = `Reminder: Homework "${homework.title}"`;

            if (lang === "fr") {
                pathToTemplate = './templateMails/frReminberStudents.hbs';
                subject = `Rappel : Devoir à rendre "${homework.title}`;
            } else if (lang === "kr") {
                pathToTemplate = './templateMails/krReminberStudents.hbs';
                subject = `숙제 알림 "${homework.title}"`;
            }
            
            const templateSource = fs.readFileSync(path.join(__dirname, pathToTemplate), 'utf-8');
            const template = handlebars.compile(templateSource);

            const emailContent = template({
                username: student.username,
                title: homework.title,
                due_date: homework.due_date.toLocaleDateString(lang, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                }),
                assignmentUrl: `${process.env.FRONTEND_URL}/student-submit-homework/${homework.id}`,
            });

            if (homework.student) {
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
        console.log('Rappels envoyés avec succès');
    } catch (error) {
        console.error('Erreur lors de l\'envoi des rappels :', error);
    }
});
