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

        for (const [i, question] of questions.entries()) {
            await ExerciseQuestion.create({
                exercise_id: exercise.id,
                question_type: question.type,
                question_text: question.text,
                options: question.type === 'multiple_choice' ? JSON.stringify(question.options) : null,
                correct_answers: JSON.stringify(question.correct_answers),
                question_order: question.order || (i + 1),
            });
        }

        res.status(201).send({ message: 'Exercice créé avec succès', exercise });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Erreur lors de la création de l'exercice" });
    }
};

exports.getExercises = async (req, res) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    try {
        let whereCondition = { professor_id: userId };
        if (userRole === 'admin' || userRole === 'superAdmin') {
            whereCondition = {};
        }
        
        const exercises = await Exercise.findAll({
            where: whereCondition,
            include: [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }],
            order: [
              ['created_at', 'DESC'],
              [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }, 'question_order', 'ASC']
            ]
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
    const userRole = req.user.role;

    try {
        const exercise = await Exercise.findOne({ where: { id: exerciseId } });
        if (!exercise || (exercise.professor_id !== professor_id && userRole !== 'admin' && userRole !== 'superAdmin')) {
            return res.status(403).send({ error: 'Accès interdit' });
        }

        exercise.title = title;
        exercise.description = description;
        exercise.is_public = is_public;
        await exercise.save();

        await ExerciseQuestion.destroy({ where: { exercise_id: exerciseId } });
        for (const [i, question] of questions.entries()) {
            await ExerciseQuestion.create({
                exercise_id: exerciseId,
                question_type: question.type,
                question_text: question.text,
                options: question.type === 'multiple_choice' ? JSON.stringify(question.options) : null,
                correct_answers: JSON.stringify(question.correct_answers),
                question_order: question.order || (i + 1),
            });
        }

        res.status(200).send({ message: 'Exercice mis à jour avec succès', exercise });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Erreur lors de la modification de l'exercice" });
    }
};

exports.getExercisesByProfessor = async (req, res) => {
    const professorId = req.params.professorId;
    const userRole = req.user.role;

    try {
        if (req.user.id !== parseInt(professorId) && userRole !== 'admin' && userRole !== 'superAdmin') {
            return res.status(403).send({ error: 'Accès interdit' });
        }

        const exercises = await Exercise.findAll({
            where: { professor_id: professorId },
            include: [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }],
            order: [
              ['created_at', 'DESC'],
              [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }, 'question_order', 'ASC']
            ]
          });

        res.status(200).send({ exercises });
    } catch (error) {
        console.error('Erreur lors de la récupération des exercices du professeur:', error);
        res.status(500).send({ error: "Erreur lors de la récupération des exercices" });
    }
};

exports.deleteExercise = async (req, res) => {
    const exerciseId = req.params.id;
    const professor_id = req.user.id;
    const userRole = req.user.role;

    try {
        const exercise = await Exercise.findOne({ where: { id: exerciseId } });
        if (!exercise || (exercise.professor_id !== professor_id && userRole !== 'admin' && userRole !== 'superAdmin')) {
            return res.status(403).send({ error: 'Accès interdit' });
        }

        await ExerciseQuestion.destroy({ where: { exercise_id: exerciseId } });
        await exercise.destroy();

        res.status(200).send({ message: 'Exercice supprimé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: "Erreur lors de la suppression de l'exercice" });
    }
};

exports.getExerciseById = async (req, res) => {
    const exerciseId = req.params.id;
    try {
      const exercise = await Exercise.findOne({
        where: { id: exerciseId },
        include: [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }],
        order: [
          ['created_at', 'DESC'],
          [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }, 'question_order', 'ASC']
        ]
      });
      if (!exercise) {
        return res.status(404).send({ error: 'Exercice non trouvé' });
      }
      res.status(200).send({ exercise });
    } catch (error) {
      console.error("Erreur lors de la récupération de l'exercice :", error);
      res.status(500).send({ error: "Erreur lors de la récupération de l'exercice" });
    }
  };
  