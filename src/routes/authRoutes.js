const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const SALT_ROUNDS = 10;

// LOGIN

router.post('/login', (req, res) => {
    const { email, password } = req.body;

    const sql = 'SELECT * FROM usuario WHERE email = ?';

    db.query(sql, [email], (error, resultados) => {
        if (error) {
            console.error('Error al consultar usuario:', error);
            return res.status(500).json({ error: 'Error interno del servidor' });
        }

        if (resultados.length === 0) {
            return res.status(401).json({ success: false, mensaje: 'Credenciales incorrectas' });
        }

        const usuarioEncontrado = resultados[0];

        bcrypt.compare(password, usuarioEncontrado['contraseña'], (errorBcrypt, coincide) => {
            if (errorBcrypt) {
                console.error('Error al verificar la contraseña:', errorBcrypt);
                return res.status(500).json({ error: 'Error interno del servidor' });
            }

            if (!coincide) {
                return res.status(401).json({ success: false, mensaje: 'Credenciales incorrectas' });
            }

            const payload = {
                id: usuarioEncontrado.IdUsuario,
                nombre: usuarioEncontrado.nombre,
                rol: usuarioEncontrado.rol
            };

            const token = jwt.sign(payload, process.env.JWT_SECRET, {
                expiresIn: process.env.JWT_EXPIRES_IN
            });

            res.json({
                success: true,
                mensaje: 'Login exitoso',
                token,
                usuario: payload
            });
        });
    });
});

// REGISTRO (siempre crea un Cliente, ver RF-05)

router.post('/register', (req, res) => {
    const { nombre, dni, email, password, fechaNac, telefono } = req.body;

    const rol = 'cliente';
    const puntosfid = 0;

    bcrypt.hash(password, SALT_ROUNDS, (errorHash, hash) => {
        if (errorHash) {
            console.error('Error al hashear la contraseña:', errorHash);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        const sql = 'INSERT INTO usuario (nombre, dni, email, `contraseña`, fechanac, telefono, rol, puntosfid) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

        db.query(sql, [nombre, dni, email, hash, fechaNac, telefono, rol, puntosfid], (error, resultados) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ success: false, mensaje: 'Ya existe una cuenta con ese email o DNI' });
                }
                console.error('Error al registrar:', error);
                return res.status(500).json({ success: false, mensaje: 'Hubo un error al guardar en la base de datos' });
            }
            res.json({ success: true, mensaje: 'Usuario registrado correctamente' });
        });
    });
});

// ALTA DE EMPLEADO/ADMINISTRADOR (RF-05: exclusivo del Administrador)

router.post('/empleados', verifyToken, requireRole('admin'), (req, res) => {
    const { nombre, dni, email, password, fechaNac, telefono, rol, legajo } = req.body;

    if (!['empleado', 'admin'].includes(rol)) {
        return res.status(400).json({ success: false, mensaje: 'Rol inválido' });
    }

    bcrypt.hash(password, SALT_ROUNDS, (errorHash, hash) => {
        if (errorHash) {
            console.error('Error al hashear la contraseña:', errorHash);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        const sql = 'INSERT INTO usuario (nombre, dni, email, `contraseña`, fechanac, telefono, rol, puntosfid, legajo) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)';

        db.query(sql, [nombre, dni, email, hash, fechaNac, telefono, rol, legajo || null], (error, resultados) => {
            if (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ success: false, mensaje: 'Ya existe una cuenta con ese email o DNI' });
                }
                console.error('Error al crear la cuenta:', error);
                return res.status(500).json({ success: false, mensaje: 'Hubo un error al guardar en la base de datos' });
            }
            res.json({ success: true, mensaje: 'Cuenta creada correctamente', idUsuario: resultados.insertId });
        });
    });
});

module.exports = router;
