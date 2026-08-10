const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return res.status(401).json({ success: false, mensaje: 'No se proporcionó un token de acceso' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, payload) => {
        if (error) {
            return res.status(401).json({ success: false, mensaje: 'Token inválido o expirado' });
        }
        req.usuario = payload; // { id, nombre, rol }
        next();
    });
}

function requireRole(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({ success: false, mensaje: 'No tenés permisos para realizar esta acción' });
        }
        next();
    };
}

module.exports = { verifyToken, requireRole };
