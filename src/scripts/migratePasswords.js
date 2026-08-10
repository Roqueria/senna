// Uso: node src/scripts/migratePasswords.js
// Hashea con bcrypt cualquier contraseña de la tabla `usuario` que todavía esté en texto plano.
// Es seguro correrlo varias veces: si la contraseña ya es un hash bcrypt, la deja como está.
const bcrypt = require('bcryptjs');
const db = require('../db');

const SALT_ROUNDS = 10;
const REGEX_BCRYPT = /^\$2[aby]\$\d{2}\$/;

db.query('SELECT IdUsuario, `contraseña` FROM usuario', (error, usuarios) => {
    if (error) {
        console.error('Error al leer usuarios:', error);
        process.exit(1);
    }

    const pendientes = usuarios.filter((u) => !REGEX_BCRYPT.test(u['contraseña']));

    if (pendientes.length === 0) {
        console.log('No hay contraseñas en texto plano para migrar.');
        db.end();
        return;
    }

    let restantes = pendientes.length;
    pendientes.forEach((usuario) => {
        bcrypt.hash(usuario['contraseña'], SALT_ROUNDS, (errorHash, hash) => {
            if (errorHash) {
                console.error(`Error al hashear IdUsuario ${usuario.IdUsuario}:`, errorHash);
            } else {
                db.query('UPDATE usuario SET `contraseña` = ? WHERE IdUsuario = ?', [hash, usuario.IdUsuario], (errorUpdate) => {
                    if (errorUpdate) {
                        console.error(`Error al actualizar IdUsuario ${usuario.IdUsuario}:`, errorUpdate);
                    } else {
                        console.log(`IdUsuario ${usuario.IdUsuario}: contraseña migrada.`);
                    }
                    restantes--;
                    if (restantes === 0) db.end();
                });
            }
        });
    });
});
