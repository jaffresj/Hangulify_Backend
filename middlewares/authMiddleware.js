const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.verifyToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
        return res.status(403).send({ error: "Token manquant" });
    }

    const tokenParts = authHeader.split(" ");
    if (tokenParts.length !== 2 || tokenParts[0] !== "Bearer") {
        return res.status(400).send({ error: "Format du token invalide. Utilisez 'Bearer <token>'" });
    }

    const token = tokenParts[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).send({ error: "Token expiré" });
        } else if (err.name === "JsonWebTokenError") {
            return res.status(401).send({ error: "Token invalide" });
        } else {
            return res.status(500).send({ error: "Erreur interne du serveur" });
        }
    }
};

exports.tokenInfo = (req, res, next) => {
    const authHeader = req.headers["authorization"];

    if (authHeader) {
        const tokenParts = authHeader.split(" ");
        if (tokenParts.length === 2 && tokenParts[0] === "Bearer") {
            const token = tokenParts[1];

            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                req.user = decoded;
            } catch (err) {
                if (err.name === "TokenExpiredError") {
                    req.user = null;
                } else if (err.name === "JsonWebTokenError") {
                    req.user = null;
                }
            }
        }
    }
    next();
}

exports.refreshToken = async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(403).send({ error: 'Token manquant' });

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const newtoken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(200).send({ token: newtoken });
    } catch (err) {
        res.status(403).send({ error: 'Token invalide ou expiré' });
    }
};


exports.verifyRole = (requiredRoles) => {
    return (req, res, next) => {
        const authHeader = req.headers["authorization"];
        const tokenParts = authHeader.split(" ");
        if (tokenParts.length !== 2 || tokenParts[0] !== "Bearer") {
            return res.status(400).send({ error: "Format du token invalide. Utilisez 'Bearer <token>'" });
        }

        const token = tokenParts[1];

        if (!token) {
            return res.status(403).send({ error: 'Token manquant' });
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = decoded;

            if (['admin', 'superAdmin'].includes(decoded.role) || requiredRoles.includes(decoded.role)) {
                return next();
            }

            return res.status(403).send({ error: 'Accès interdit : rôle insuffisant' });
        } catch (err) {
            res.status(401).send({ error: 'Token invalide' });
        }
    };
};

exports.checkSuspended = async (req, res, next) => {
    try {
      const user = await User.findByPk(req.user.id);
      if (user && user.isSuspended) {
        return res.status(403).send({ error: 'Votre compte est suspendu.' });
      }
      next();
    } catch (err) {
      console.error(err);
      return res.status(500).send({ error: 'Erreur lors de la vérification du statut de suspension' });
    }
  };