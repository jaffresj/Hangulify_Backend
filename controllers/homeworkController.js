const Homework = require('../models/Homework');
const HomeworkSubmission = require('../models/HomeworkSubmission');
const User = require('../models/User');
const transporter = require('../utils/email');

const fs = require("fs");
const path = require("path");


exports.assignHomework = async (req, res) => {
    const { title, description, due_date } = req.body;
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
      if (req.files && req.files.length > 0) {
        // Récupérer le fichier dont le fieldname est "sections[file]"
        const file = req.files.find(f => f.fieldname === "sections[file]");
        if (file) {
          const homeworkFolderName = Date.now().toString();
          const homeworkFolder = path.join(__dirname, "../uploads/homework", homeworkFolderName);
          fs.mkdirSync(homeworkFolder, { recursive: true });

          const destinationPath = path.join(homeworkFolder, file.originalname);
          fs.renameSync(path.join(tempPath, file.originalname), destinationPath);
          filePath = `/uploads/homework/${homeworkFolderName}/${file.originalname}`;
        }
      }
  
      for (const student_id of student_ids) {
        await Homework.create(
          {
            title,
            description,
            professor_id,
            student_id,
            due_date,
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
        attributes: {
          include: [
            [Homework.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"]
          ]
        },
        include: [
          {
            model: User,
            as: 'student',
            attributes: ['username', 'email']
          }
        ]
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
      attributes: {
        include: [
          [Homework.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"]
        ]
      },
      where: { id: homework_id, student_id },
    });
    if (!homework) return res.status(404).send({ error: 'Devoir non trouvé' });
    
    const submission = await HomeworkSubmission.findOne({
      where: { homework_id, student_id },
      attributes: {
        include: [
          [HomeworkSubmission.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"]
        ]
      }
    });

    res.status(200).send({ homework, submission });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la récupération du devoir" });
  }
};


exports.submitHomework = async (req, res) => {
  const homework_id = req.params.homework_id;
  const student_id = req.user.id;
  let file_path = null;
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

    const tempPath = path.join(__dirname, "../uploads/temp");
    
    if (req.files && req.files.length > 0) {
      const file = req.files.find(f => f.fieldname === "sections[file]");
      if (file) {
        const homeworkFolderName = Date.now().toString();
        const homeworkFolder = path.join(__dirname, "../uploads/homework", homeworkFolderName);
        fs.mkdirSync(homeworkFolder, { recursive: true });

        const destinationPath = path.join(homeworkFolder, file.originalname);
        fs.renameSync(path.join(tempPath, file.originalname), destinationPath);
        file_path = `/uploads/homework/${homeworkFolderName}/${file.originalname}`;
      }
    }

    const submission = await HomeworkSubmission.create({
      homework_id,
      student_id,
      file_path,
      audio_path,
    });

    res.status(201).send({ message: 'Devoir soumis avec succès', submission });
    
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


exports.getHomeworkSubmissions = async (req, res) => {
  const homeworkId = req.params.id;
  const professorId = req.user.id;
  try {
    const homework = await Homework.findOne({ where: { id: homeworkId, professor_id: professorId } });
    if (!homework) {
      return res.status(404).send({ error: "Devoir non trouvé ou non autorisé" });
    }
    const submissions = await HomeworkSubmission.findAll({
      where: { homework_id: homeworkId },
      attributes: {
        include: [
          [HomeworkSubmission.sequelize.literal(`CONCAT('${process.env.URL}', file_path)`), "file_path"]
        ]
      },
      include: [{ model: User, as: 'student', attributes: ['username', 'email'] }]
    });
    res.status(200).send({ submissions });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la récupération des soumissions" });
  }
};


exports.updateHomework = async (req, res) => {
  const homeworkId = req.params.id;
  const professorId = req.user.id;
  const { title, description, due_date } = req.body;
  try {
    const homework = await Homework.findOne({ where: { id: homeworkId, professor_id: professorId } });
    if (!homework) {
      return res.status(404).send({ error: "Devoir non trouvé ou non autorisé" });
    }
    homework.title = title || homework.title;
    homework.description = description || homework.description;
    homework.due_date = due_date || homework.due_date;
    await homework.save();
    res.status(200).send({ message: "Devoir mis à jour avec succès", homework });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la mise à jour du devoir" });
  }
};


exports.deleteHomework = async (req, res) => {
  const homeworkId = req.params.id;
  const professorId = req.user.id;
  try {
    const homework = await Homework.findOne({ where: { id: homeworkId, professor_id: professorId } });
    if (!homework) {
      return res.status(404).send({ error: "Devoir non trouvé ou non autorisé" });
    }
    await homework.destroy();
    res.status(200).send({ message: "Devoir supprimé avec succès" });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la suppression du devoir" });
  }
};

