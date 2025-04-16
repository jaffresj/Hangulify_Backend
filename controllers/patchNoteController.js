const { Op } = require('sequelize');
const PatchNote = require('../models/PatchNote');
const PatchComment = require('../models/PatchComment');

exports.getReleased = async (req, res) => {
  try {
    const released = await PatchNote.findAll({
      where: { status: 'released' },
      order: [['release_date', 'DESC']]
    });
    res.json(released);
  } catch (error) {
    console.error('Error fetching released patch notes:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.getUpcoming = async (req, res) => {
  try {
    const upcoming = await PatchNote.findAll({
      where: { status: { [Op.in]: ['future', 'in-progress', 'delayed'] } },
      include: [{ model: PatchComment, as: 'comments' }],
      order: [['planned_start', 'ASC']]
    });
    
    const result = upcoming.map(p => ({
      id:            p.id,
      version:       p.version,
      title:         p.title,
      description:   p.description,
      planned_start: p.planned_start,
      planned_end:   p.planned_end,
      status:        p.status,
      progress:      p.progress,
      comments:      p.comments
    }));
    res.json(result);
  } catch (error) {
    console.error('Error fetching upcoming patch notes:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.getAll = async (req, res) => {
  try {
    const patches = await PatchNote.findAll({
      include: [{ model: PatchComment, as: 'comments' }],
      order: [['created_at', 'DESC']]
    });
    res.json(patches);
  } catch (error) {
    console.error('Error fetching all patch notes:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.createPatchNote = async (req, res) => {
  try {
    const { version, title, description, status, planned_start, planned_end, progress } = req.body;
    const patch = await PatchNote.create({ version, title, description, status, planned_start, planned_end, progress });
    res.status(201).json(patch);
  } catch (error) {
    console.error('Error creating patch note:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.updatePatchNote = async (req, res) => {
  try {
    const { id } = req.params;
    const patch = await PatchNote.findByPk(id);
    if (!patch) return res.status(404).json({ error: 'Patch note non trouvée' });
    const fields = ['version','title','description','status','planned_start','planned_end','progress'];
    fields.forEach(f => { if (req.body[f] !== undefined) patch[f] = req.body[f]; });
    await patch.save();
    res.json(patch);
  } catch (error) {
    console.error('Error updating patch note:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.releasePatch = async (req, res) => {
  try {
    const { id } = req.params;
    const patch = await PatchNote.findByPk(id);
    if (!patch) return res.status(404).json({ error: 'Patch note non trouvée' });
    patch.status = 'released';
    patch.release_date = new Date();
    await patch.save();
    res.json(patch);
  } catch (error) {
    console.error('Error releasing patch note:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { author, message } = req.body;
    const patch = await PatchNote.findByPk(id);
    if (!patch) return res.status(404).json({ error: 'Patch note non trouvée' });
    const comment = await PatchComment.create({ patchId: id, author, message });
    res.status(201).json(comment);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const patch = await PatchNote.findByPk(id);
    if (!patch) return res.status(404).json({ error: 'Patch note non trouvée' });
    patch.status = status;
    if (status === 'released') patch.release_date = new Date();
    await patch.save();
    res.json(patch);
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

exports.deletePatchNote = async (req, res) => {
    try {
      const { id } = req.params;
      const patch = await PatchNote.findByPk(id);
      if (!patch) return res.status(404).json({ error: 'Patch note non trouvée' });
      await patch.destroy();
      res.status(204).end();
    } catch (error) {
      console.error('Error deleting patch note:', error);
      res.status(500).json({ error: 'Erreur interne du serveur' });
    }
  };
