const Course = require('../models/Course');
const CourseSection = require('../models/CourseSection');
const CourseAccess = require('../models/CourseAccess');
const User = require('../models/User');

exports.createCourse = async (req, res) => {
    const { title, description, is_public, sections } = req.body;
    const professor_id = req.user.id;

    try {
        const professor = await User.findByPk(professor_id, { attributes: ['username'] });
        if (!professor) {
            return res.status(404).send({ error: 'Professeur non trouvé' });
        }

        professor_username = professor.username;

        const course = await Course.create({
            title,
            description,
            professor_id,
            professor_username,
            is_public,
        });

        for (let i = 0; i < sections.length; i++) {
            const section = sections[i];
            await CourseSection.create({
                course_id: course.id,
                section_order: i + 1,
                title: section.type === 'title' ? section.title : null,
                content: section.type === 'text' ? section.content : null,
                file_path: section.type === 'file' ? section.file_path : null,
                file_type: section.type === 'file' ? section.file_type : null,
                section_type: section.type,
            });
        }

        res.status(201).send({ message: 'Cours créé avec succès', course });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la création du cours' });
    }
};


exports.getCourse = async (req, res) => {
    const courseId = req.params.id;
    const userId = req.user.id;
    const userRole = req.user.role;

    try {
        const course = await Course.findByPk(courseId, {
            include: [{ model: User, attributes: ['username'], as: 'professor' }],
        });

        if (!course) {
            return res.status(404).send({ error: 'Cours non trouvé' });
        }

        if (!course.is_public) {
            const isProfessor = course.professor_id === userId;
            const isAdmin = userRole === 'admin' || userRole === 'superAdmin';

            if (!isProfessor && !isAdmin) {
                const access = await CourseAccess.findOne({ where: { course_id: courseId, student_id: userId } });
                if (!access) {
                    return res.status(403).send({ error: 'Accès interdit : vous n\'êtes pas autorisé à accéder à ce cours privé' });
                }
            }
        }

        const sections = await CourseSection.findAll({
            where: { course_id: courseId },
            order: [['section_order', 'ASC']],
        });

        res.status(200).send({ course, sections });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la récupération du cours' });
    }
};



exports.updateCourse = async (req, res) => {
    const courseId = req.params.id;
    const { title, description, is_public, sections } = req.body;
    const professorId = req.user.id;

    try {
        // Vérifiez si le cours existe et appartient au professeur
        const course = await Course.findOne({ where: { id: courseId, professor_id: professorId } });
        if (!course) {
            return res.status(404).send({ error: 'Cours non trouvé ou vous n\'êtes pas autorisé à le modifier' });
        }

        // Mettez à jour les informations générales du cours
        course.title = title;
        course.description = description;
        course.is_public = is_public;
        await course.save();

        // Supprimez les anciennes sections
        await CourseSection.destroy({ where: { course_id: courseId } });

        // Ajoutez les nouvelles sections
        for (let i = 0; i < sections.length; i++) {
            const section = sections[i];
            await CourseSection.create({
                course_id: course.id,
                section_order: i + 1,
                title: section.type === 'title' ? section.title : null,
                content: section.type === 'text' ? section.content : null,
                file_path: section.type === 'file' ? section.file_path : null,
                file_type: section.type === 'file' ? section.file_type : null,
                section_type: section.type,
            });
        }

        res.status(200).send({ message: 'Cours mis à jour avec succès', course });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la mise à jour du cours' });
    }
};


exports.deleteCourse = async (req, res) => {
    const courseId = req.params.id;
    const professorId = req.user.id;

    try {
        // Vérifiez si le cours existe et appartient au professor
        const course = await Course.findOne({ where: { id: courseId, professor_id: professorId } });
        if (!course) {
            return res.status(404).send({ error: 'Cours non trouvé ou vous n\'êtes pas autorisé à le supprimer' });
        }

        // Supprimez les accès associés
        await CourseAccess.destroy({ where: { course_id: courseId } });

        // Supprimez le cours (les sections sont supprimées automatiquement grâce à la clé étrangère)
        await course.destroy();

        res.status(200).send({ message: 'Cours supprimé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la suppression du cours' });
    }
};
