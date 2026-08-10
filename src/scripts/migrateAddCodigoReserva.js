// Uso: node src/scripts/migrateAddCodigoReserva.js
// Agrega el código único de reserva (formato SR-<año>-<secuencial>) a la tabla
// `reserva` y completa las filas viejas que no lo tengan. Seguro de correr
// más de una vez (no rompe si la columna o el índice ya existen).
const db = require('../db');

function generarCodigo(anio, secuencia) {
    return `SR-${anio}-${String(secuencia).padStart(3, '0')}`;
}

function backfillYCerrar() {
    db.query("SELECT idReserva, fecha FROM reserva WHERE codigo IS NULL OR codigo = '' ORDER BY idReserva", (error, filas) => {
        if (error) {
            console.error('Error al leer reservas sin código:', error);
            process.exit(1);
        }

        if (filas.length === 0) {
            console.log('No hay reservas sin código para completar.');
            return agregarRestricciones();
        }

        const contadorPorAnio = {};
        let restantes = filas.length;
        filas.forEach((fila) => {
            const anio = new Date(fila.fecha).getFullYear();
            contadorPorAnio[anio] = (contadorPorAnio[anio] || 0) + 1;
            const codigo = generarCodigo(anio, contadorPorAnio[anio]);
            db.query('UPDATE reserva SET codigo = ? WHERE idReserva = ?', [codigo, fila.idReserva], (errorUpdate) => {
                if (errorUpdate) console.error(`Error al asignar código a la reserva ${fila.idReserva}:`, errorUpdate);
                else console.log(`Reserva ${fila.idReserva}: código ${codigo}`);
                restantes--;
                if (restantes === 0) agregarRestricciones();
            });
        });
    });
}

function agregarRestricciones() {
    db.query('ALTER TABLE reserva MODIFY codigo VARCHAR(20) NOT NULL', (error) => {
        if (error) console.error('No se pudo marcar codigo como NOT NULL (revisar si ya lo estaba):', error.message);

        db.query('ALTER TABLE reserva ADD UNIQUE INDEX idx_codigo (codigo)', (error2) => {
            if (error2 && error2.code !== 'ER_DUP_KEYNAME') {
                console.error('Error al agregar el índice único:', error2);
            } else if (!error2) {
                console.log('Índice único sobre codigo creado.');
            } else {
                console.log('El índice único ya existía.');
            }
            db.end();
        });
    });
}

db.query("SHOW COLUMNS FROM reserva LIKE 'codigo'", (error, columnas) => {
    if (error) {
        console.error('Error al revisar la tabla reserva:', error);
        process.exit(1);
    }

    if (columnas.length > 0) {
        console.log('La columna codigo ya existe, revisando datos...');
        return backfillYCerrar();
    }

    db.query('ALTER TABLE reserva ADD COLUMN codigo VARCHAR(20) NULL AFTER idReserva', (errorAlter) => {
        if (errorAlter) {
            console.error('Error al agregar la columna codigo:', errorAlter);
            process.exit(1);
        }
        console.log('Columna codigo agregada.');
        backfillYCerrar();
    });
});
