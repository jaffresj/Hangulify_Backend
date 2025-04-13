const fs = require('fs');
const path = require('path');

const bannedIPsFile = path.join(__dirname, '../config/bannedIPs.json');

let bannedIPs = [];
if (fs.existsSync(bannedIPsFile)) {
    try {
      const fileData = fs.readFileSync(bannedIPsFile, 'utf8');
      bannedIPs = fileData.trim().length ? JSON.parse(fileData) : [];
    } catch (err) {
      console.error("Erreur de lecture du fichier bannedIPs.json", err);
    }
  }

function saveBannedIPs() {
  fs.writeFileSync(bannedIPsFile, JSON.stringify(bannedIPs, null, 2));
}

const checkIP = (req, res, next) => {
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  if (bannedIPs.includes(ip)) {
    return res.status(403).send("Accès refusé : votre adresse IP est bannie.");
  }
  next();
};

const getBannedIPs = () => bannedIPs;

const banIP = (ip) => {
  if (!bannedIPs.includes(ip)) {
    bannedIPs.push(ip);
    saveBannedIPs();
  }
};

const unbanIP = (ip) => {
  bannedIPs = bannedIPs.filter(banned => banned !== ip);
  saveBannedIPs();
};

module.exports = {
  checkIP,
  getBannedIPs,
  banIP,
  unbanIP
};
