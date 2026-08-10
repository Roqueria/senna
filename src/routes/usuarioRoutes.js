const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

const SALT_ROUNDS = 10;

function esPropioUsuarioOAdmin(req, res, next) {
    const userId = Number(req.params.id);
    if (req.usuario.rol !== 'admin' && req.usuario.id !== userId) {
        return res.status(403).json({ success: false, mensaje: 'No tenés permisos para acceder a este perfil' });
    }
    next();
}

// OBTENER PERFIL

router.get('/usuarios/:id', verifyToken, esPropioUsuarioOAdmin, (req, res) => {

    const userId = req.params.id;
    const sql = 'SELECT nombre, dni, email, telefono FROM usuario WHERE IdUsuario = ?';

    db.query(sql, [userId], (error, resultados) => {
        if (error) {
            console.error('Error al obtener perfil:', error);
            return res.status(500).json({ success: false, mensaje: 'Error de servidor' });
        }
        if (resultados.length > 0) {
            res.json({ success: true, usuario: resultados[0] });
        } else {
            res.status(404).json({ success: false, mensaje: 'Usuario no encontrado' });
        }
    });
});


// ACTUALIZAR PERFIL

router.put('/usuarios/:id', verifyToken, esPropioUsuarioOAdmin, (req, res) => {

    const userId = req.params.id;
    const { nombre, dni, email, telefono, password } = req.body;

    if (!password || password.trim() === '') {
        const sql = 'UPDATE usuario SET nombre = ?, dni = ?, email = ?, telefono = ? WHERE IdUsuario = ?';
        return db.query(sql, [nombre, dni, email, telefono, userId], (error) => {
            if (error) {
                console.error('Error al actualizar perfil:', error);
                return res.status(500).json({ success: false, mensaje: 'Error al guardar los cambios' });
            }
            res.json({ success: true, mensaje: 'Perfil actualizado correctamente' });
        });
    }

    bcrypt.hash(password, SALT_ROUNDS, (errorHash, hash) => {
        if (errorHash) {
            console.error('Error al hashear la contraseña:', errorHash);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        const sql = 'UPDATE usuario SET nombre = ?, dni = ?, email = ?, telefono = ?, `contraseña` = ? WHERE IdUsuario = ?';
        db.query(sql, [nombre, dni, email, telefono, hash, userId], (error) => {
            if (error) {
                console.error('Error al actualizar perfil:', error);
                return res.status(500).json({ success: false, mensaje: 'Error al guardar los cambios' });
            }
            res.json({ success: true, mensaje: 'Perfil actualizado correctamente' });
        });
    });
});


module.exports = router;
