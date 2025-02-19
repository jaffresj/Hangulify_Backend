const Homework = require('../models/Homework');
const HomeworkSubmission = require('../models/HomeworkSubmission');
const HomeworkSubmissionHistory = require('../models/HomeworkSubmissionHistory');
const User = require('../models/User');
const transporter = require('../utils/email');
const Exercise = require('../models/Exercise');
const ExerciseQuestion = require('../models/ExerciseQuestion');
const ExerciseAnswer = require('../models/ExerciseAnswer');

const fs = require("fs");
const path = require("path");


exports.assignHomework = async (req, res) => {
    const { title, description, due_date, exercise_id } = req.body;
    let student_ids = req.body.student_ids;
    const professor_id = req.user.id;
  
    if (typeof student_ids === "string") {
      student_ids = JSON.parse(student_ids);
    }
  
    const transaction = await Homework.sequelize.transaction();
    const uploadedFiles = [];
    const tempPath = path.join(__dirname, "../uploads/temp");
  
    try {
      let filePath = null;
      if (req.file) {
        const homeworkFolderName = Date.now().toString();
        const homeworkFolder = path.join(__dirname, "../uploads/homework", homeworkFolderName);
        fs.mkdirSync(homeworkFolder, { recursive: true });
  
        const destinationPath = path.join(homeworkFolder, req.file.originalname);
        fs.renameSync(path.join(tempPath, req.file.originalname), destinationPath);
        filePath = `/uploads/homework/${homeworkFolderName}/${req.file.originalname}`;
        uploadedFiles.push(destinationPath);
      }
  
      for (const student_id of student_ids) {
        await Homework.create(
          {
            title,
            description,
            professor_id,
            student_id,
            due_date,
            exercise_id: exercise_id ? exercise_id : null,
            file_path: filePath,
          },
          { transaction }
        );
  
        const student = await User.findByPk(student_id);
        if (student) {
          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: student.email,
            subject: `Nouveau devoir assigné : ${title}`,
            text: `Vous avez un nouveau devoir intitulé "${title}" à rendre avant le ${due_date}.`,
          });
        }
      }
  
      await transaction.commit();
      res.status(201).send({ message: "Devoirs assignés avec succès" });
    } catch (error) {
      await transaction.rollback();
      uploadedFiles.forEach((f) => fs.unlinkSync(f));
      console.error("Erreur lors de l'assignation des devoirs :", error);
      res.status(500).send({ error: "Erreur lors de l'assignation des devoirs" });
    }
  };


exports.getAssignedHomeworks = async (req, res) => {
    const professor_id = req.user.id;

    try {
        const homeworks = await Homework.findAll({
            where: { professor_id },
            include: [{ model: User, as: 'student', attributes: ['username', 'email'] }],
        });

        res.status(200).send({ homeworks });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération des devoirs' });
    }
};


exports.getStudentHomeworks = async (req, res) => {
    const student_id = req.user.id;

    try {
        const homeworks = await Homework.findAll({
            where: { student_id },
            include: [{ model: Exercise, as: 'exercise' }],
        });

        res.status(200).send({ homeworks });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération des devoirs' });
    }
};


exports.getStudentHomeworkById = async (req, res) => {
    const homework_id = req.params.id;
    const student_id = req.user.id;
    try {
      const homework = await Homework.findOne({
        where: { id: homework_id, student_id },
        include: [
          { 
            model: Exercise, 
            as: 'exercise',
            include: [{ model: ExerciseQuestion, as: 'ExerciseQuestions' }]
          }
        ]
      });
      if (!homework) return res.status(404).send({ error: 'Devoir non trouvé' });
      res.status(200).send({ homework });
    } catch (error) {
      console.error(error);
      res.status(500).send({ error: "Erreur lors de la récupération du devoir" });
    }
  };  


exports.submitHomework = async (req, res) => {
    const { homework_id } = req.body;
    const student_id = req.user.id;
    const file_path = req.file?.path || null;
    const audio_path = req.body.audio_path || null;

    try {
        const homework = await Homework.findByPk(homework_id);

        if (!homework) {
            return res.status(404).send({ error: 'Devoir non trouvé' });
        }

        if (homework.student_id && homework.student_id !== student_id) {
            return res.status(403).send({ error: 'Vous n\'êtes pas autorisé à soumettre ce devoir' });
        }  
        
        const currentDate = new Date();
        if (homework.due_date && currentDate > new Date(homework.due_date)) {
            return res.status(403).send({ error: 'La date limite pour ce devoir est dépassée' });
        }

        const existingSubmission = await HomeworkSubmission.findOne({
            where: { homework_id, student_id },
        });

        if (existingSubmission) {
            await HomeworkSubmissionHistory.create({
                submission_id: existingSubmission.id,
                homework_id: existingSubmission.homework_id,
                student_id: existingSubmission.student_id,
                file_path: existingSubmission.file_path,
                audio_path: existingSubmission.audio_path,
            });

            existingSubmission.file_path = file_path;
            existingSubmission.audio_path = audio_path;
            await existingSubmission.save();

            res.status(200).send({ message: 'Rendu mis à jour avec succès', submission });
        } else {
            const submission = await HomeworkSubmission.create({
                homework_id,
                student_id,
                file_path,
                audio_path,
            });

            res.status(201).send({ message: 'Devoir soumis avec succès', submission });
        }
        
        const professor = await User.findByPk(homework.professor_id);
        const student = await User.findByPk(student_id);
        if (professor && student) {
          transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: professor.email,
            subject: `Devoir soumis : ${homework.title}`,
            text: `Un étudiant (${student.username}) a soumis le devoir "${homework.title}".`,
          }).catch(err => console.error("Erreur lors de l'envoi de l'email :", err));
        }
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la soumission du devoir' });
    }
};


exports.submitInteractiveHomework = async (req, res) => {
    const { homework_id, answers } = req.body;
    const student_id = req.user.id;
  
    try {
      const homework = await Homework.findByPk(homework_id);
      if (!homework) {
        return res.status(404).send({ error: 'Devoir non trouvé' });
      }
      if (homework.student_id && homework.student_id !== student_id) {
        return res.status(403).send({ error: 'Vous n\'êtes pas autorisé à soumettre ce devoir' });
      }
      const currentDate = new Date();
      if (homework.due_date && currentDate > new Date(homework.due_date)) {
        return res.status(403).send({ error: 'La date limite pour ce devoir est dépassée' });
      }
  
      for (const answer of answers) {
        const existingAnswer = await ExerciseAnswer.findOne({
          where: { homework_id, student_id, question_id: answer.question_id }
        });
        if (existingAnswer) {
          existingAnswer.answer = answer.response;
          await existingAnswer.save();
        } else {
          await ExerciseAnswer.create({
            homework_id,
            student_id,
            question_id: answer.question_id,
            answer: answer.response,
          });
        }
      }
  
      const professor = await User.findByPk(homework.professor_id);
      const student = await User.findByPk(student_id);
      if (professor && student) {
        transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: professor.email,
          subject: `Devoir interactif soumis : ${homework.title}`,
          text: `Un étudiant (${student.username}) a soumis ses réponses interactives pour l'exercice "${homework.title}".`,
        }).catch(err => console.error("Erreur lors de l'envoi de l'email :", err));
      }
  
      const existingResponses = await ExerciseAnswer.findAll({ where: { homework_id, student_id } });
      if (existingResponses.length > answers.length) {
        return res.status(200).send({ message: 'Réponses interactives mises à jour avec succès' });
      }
      return res.status(201).send({ message: 'Réponses interactives soumises avec succès' });
    } catch (error) {
      console.error(error);
      res.status(500).send({ error: 'Erreur lors de la soumission des réponses' });
    }
  };
  


exports.addCommentToSubmission = async (req, res) => {
    const submission_id = req.params.id;
    const { comment } = req.body;
    const professor_id = req.user.id;

    try {
        const submission = await HomeworkSubmission.findByPk(submission_id, {
            include: {
                model: Homework,
                where: { professor_id },
            },
        });

        if (!submission) {
            return res.status(404).send({ error: 'Soumission non trouvée ou vous n\'êtes pas autorisé à y accéder' });
        }

        submission.comment = comment;
        await submission.save();

        res.status(200).send({ message: 'Commentaire ajouté avec succès', submission });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'ajout du commentaire' });
    }
};


exports.autoEvaluateHomework = async (req, res) => {
    const { homework_id } = req.params;
    const student_id = req.user.id;

    try {
        const answers = await ExerciseAnswer.findAll({
            where: { homework_id, student_id },
            include: [{ model: ExerciseQuestion }],
        });

        let correctCount = 0;

        for (const answer of answers) {
            const correctAnswers = answer.ExerciseQuestion.correct_answers;

            const isCorrect = Array.isArray(correctAnswers)
                ? JSON.stringify(correctAnswers.sort()) === JSON.stringify(answer.answer.sort())
                : correctAnswers === answer.answer;

            if (isCorrect) {
                correctCount++;
            }
        }

        const score = (correctCount / answers.length) * 100;

        res.status(200).send({ message: 'Évaluation automatique réussie', score });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'évaluation automatique' });
    }
};


exports.getSubmissionHistory = async (req, res) => {
    const { homework_id, student_id } = req.params;
    const professor_id = req.user.id;

    try {
        const homework = await Homework.findOne({
            where: { id: homework_id, professor_id },
        });

        if (!homework) {
            return res.status(403).send({ error: 'Vous n\'êtes pas autorisé à accéder à ce devoir' });
        }

        const history = await HomeworkSubmissionHistory.findAll({
            where: { homework_id, student_id },
            include: [{ model: User, as: 'student', attributes: ['username'] }],
            order: [['submitted_at', 'DESC']],
        });

        res.status(200).send({ history });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération de l\'historique des rendus' });
    }
};
