const Exercise = require('../models/Exercise');
const ExerciseQuestion = require('../models/ExerciseQuestion');

exports.createExercise = async (req, res) => {
    const { title, description, is_public, questions } = req.body;
    const professor_id = req.user.id;

    try {
        const exercise = await Exercise.create({
            title,
            description,
            professor_id,
            is_public,
        });

        for (const question of questions) {
            await ExerciseQuestion.create({
                exercise_id: exercise.id,
                question_type: question.type,
                question_text: question.text,
                options: question.type === 'multiple_choice' ? question.options : null,
                correct_answers: question.correct_answers,
            });
        }

        res.status(201).send({ message: 'Exercice créé avec succès', exercise });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la création de l\'exercice' });
    }
};


exports.getExercises = async (req, res) => {
    const professor_id = req.user.id;

    try {
        const exercises = await Exercise.findAll({
            where: { professor_id },
            include: [{ model: ExerciseQuestion }],
        });

        res.status(200).send({ exercises });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération des exercices' });
    }
};


exports.updateExercise = async (req, res) => {
    const exerciseId = req.params.id;
    const { title, description, is_public, questions } = req.body;
    const professor_id = req.user.id;

    try {
        const exercise = await Exercise.findOne({ where: { id: exerciseId, professor_id } });
        if (!exercise) {
            return res.status(404).send({ error: 'Exercice non trouvé ou vous n\'êtes pas autorisé à le modifier' });
        }

        exercise.title = title;
        exercise.description = description;
        exercise.is_public = is_public;
        await exercise.save();

        await ExerciseQuestion.destroy({ where: { exercise_id: exerciseId } });
        for (const question of questions) {
            await ExerciseQuestion.create({
                exercise_id: exerciseId,
                question_type: question.type,
                question_text: question.text,
                options: question.type === 'multiple_choice' ? question.options : null,
                correct_answers: question.correct_answers,
            });
        }

        res.status(200).send({ message: 'Exercice mis à jour avec succès', exercise });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la modification de l\'exercice' });
    }
};


exports.deleteExercise = async (req, res) => {
    const exerciseId = req.params.id;
    const professor_id = req.user.id;

    try {
        const exercise = await Exercise.findOne({ where: { id: exerciseId, professor_id } });
        if (!exercise) {
            return res.status(404).send({ error: 'Exercice non trouvé ou vous n\'êtes pas autorisé à le supprimer' });
        }

        await exercise.destroy();
        res.status(200).send({ message: 'Exercice supprimé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la suppression de l\'exercice' });
    }
};
