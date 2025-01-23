const Homework = require('../models/Homework');

const verifyHomeworkAccess = async (req, res, next) => {
    const { homework_id } = req.params; // Assurez-vous que vos routes passent `homework_id` dans les paramètres
    const user_id = req.user.id;
    const user_role = req.user.role;

    try {
        // Récupérer le devoir par ID
        const homework = await Homework.findByPk(homework_id);

        if (!homework) {
            return res.status(404).send({ error: 'Devoir non trouvé' });
        }

        // Vérifier les permissions en fonction du rôle
        if (user_role === 'etudiant' && homework.student_id !== user_id) {
            return res.status(403).send({ error: 'Accès interdit : ce devoir ne vous est pas assigné.' });
        }

        if (user_role === 'professeur' && homework.professor_id !== user_id) {
            return res.status(403).send({ error: 'Accès interdit : ce devoir n\'a pas été créé par vous.' });
        }

        // Tout va bien, continuer
        next();
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la vérification de l\'accès' });
    }
};

module.exports = verifyHomeworkAccess;
