const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const configPath = path.join(__dirname, '../config/maintenance.json');

router.get('/', (req, res) => {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  res.json({ maintenance: config.maintenance, pages: config.pages });
});

router.post('/', (req, res) => {
  const { maintenance, pages } = req.body;
  
    console.log("🛠️ Reçu :", maintenance, pages);
  
    try {
      fs.writeFileSync(configPath, JSON.stringify({ maintenance,  pages}, null, 2));
      console.log("✅ Fichier mis à jour !");
      res.json({ success: true, maintenance });
    } catch (err) {
      console.error("❌ Erreur écriture :", err);
      res.status(500).json({ error: "Erreur d’écriture" });
    }
  });

module.exports = router;