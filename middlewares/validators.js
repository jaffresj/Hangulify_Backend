const { check, validationResult } = require('express-validator');

exports.validateUpdatePassword = [
    check('oldPassword').isLength({ min: 6 }).withMessage('L\'ancien mot de passe est requis.'),
    check('newPassword').isLength({ min: 6 }).withMessage('Le nouveau mot de passe doit contenir au moins 6 caractères.'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        next();
    }
];
