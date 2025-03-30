const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const { verifyToken, verifyRole } = require('../middlewares/authMiddleware');

const configPath = path.join(__dirname, '../config/maintenance.json');

router.get('/', (req, res) => {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  res.json({ maintenance: config.maintenance });
});

router.post('/', (req, res) => {
    const { maintenance } = req.body;
  
    console.log("🛠️ Reçu :", maintenance);
  
    try {
      fs.writeFileSync(configPath, JSON.stringify({ maintenance }, null, 2));
      console.log("✅ Fichier mis à jour !");
      res.json({ success: true, maintenance });
    } catch (err) {
      console.error("❌ Erreur écriture :", err);
      res.status(500).json({ error: "Erreur d’écriture" });
    }
  });

module.exports = router;