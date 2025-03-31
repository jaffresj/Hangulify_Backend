const cron = require('node-cron');
const Homework = require('./models/Homework');
const User = require('./models/User');
const transporter = require('./utils/email');
const { Op } = require('sequelize');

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
            include: [{ model: User, as: 'student', attributes: ['email'] }],
        });

        for (const homework of homeworks) {
            if (homework.student) {
                await transporter.sendMail({
                    from: process.env.EMAIL_USER,
                    to: homework.student.email,
                    subject: `Rappel : Devoir à rendre "${homework.title}"`,
                    text: `Bonjour, n'oubliez pas que votre devoir "${homework.title}" doit être rendu avant le ${homework.due_date}.`,
                });
            }
        }

        console.log('Rappels envoyés avec succès');
    } catch (error) {
        console.error('Erreur lors de l\'envoi des rappels :', error);
    }
});
