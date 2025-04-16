const fs = require('fs');
const path = require('path');
const bannedWordsFile = path.join(__dirname, '../config/bannedWords.json');

function getBannedWords() {
  let bannedWords = [];
  if (fs.existsSync(bannedWordsFile)) {
    try {
      const fileData = fs.readFileSync(bannedWordsFile, 'utf8');
      bannedWords = fileData.trim().length ? JSON.parse(fileData) : [];
    } catch (err) {
      console.error("Erreur de lecture du fichier bannedWords.json", err);
    }
  }
  return bannedWords;
}

function saveBannedWords(bannedWords) {
  fs.writeFileSync(bannedWordsFile, JSON.stringify(bannedWords, null, 2));
}

function addBannedWord(word) {
  if (!word) return;
  const bannedWords = getBannedWords();
  if (!bannedWords.includes(word)) {
    bannedWords.push(word);
    saveBannedWords(bannedWords);
  }
}

function deleteBannedWord(word) {
  const bannedWords = getBannedWords();
  if (bannedWords.includes(word)) {
    const updatedWords = bannedWords.filter(item => item !== word);
    saveBannedWords(updatedWords);
  }
}

const violationCounts = {};
const MAX_VIOLATIONS = 4;
const { banIP } = require('./ipBlacklist');

const checkBannedWords = (req, res, next) => {
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  const url = req.originalUrl.toLowerCase();
  const bannedWords = getBannedWords(); 
  
  const hasBannedWord = bannedWords.some(word => url.includes(word.toLowerCase()));
  
  if (hasBannedWord) {
    violationCounts[ip] = (violationCounts[ip] || 0) + 1;
    console.log(`Tentative interdite détectée pour l'IP ${ip} (${violationCounts[ip]} infractions)`);
  
    if (violationCounts[ip] >= MAX_VIOLATIONS) {
      banIP(ip);
      delete violationCounts[ip];
      return res.status(403).send("Accès refusé : votre adresse IP a été bannie suite à plusieurs tentatives d'accès interdit.");
    }
  }
  next();
};

module.exports = {
  checkBannedWords,
  getBannedWords,
  addBannedWord,
  deleteBannedWord
};
