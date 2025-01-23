const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).send({ error: 'Token manquant' });

    try {
        const decoded = jwt.verify(token.split(' ')[1], process.env.JWT_SECRET);
        req.user = decoded; // Ajoute les informations décodées du JWT dans req.user
        next();
    } catch (err) {
        res.status(401).send({ error: 'Token invalide' });
    }
};

exports.refreshToken = async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(403).send({ error: 'Token manquant' });

    try {
        // Vérifiez la validité du refresh token
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        // Générer un nouveau token d'accès
        const newAccessToken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_SECRET,
            { expiresIn: '20d' }
        );

        res.status(200).send({ accessToken: newAccessToken });
    } catch (err) {
        res.status(403).send({ error: 'Token invalide ou expiré' });
    }
};


exports.verifyRole = (requiredRoles) => {
    return (req, res, next) => {
        const token = req.headers['authorization']?.split(' ')[1];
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

