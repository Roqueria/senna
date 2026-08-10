const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const VENTANA_CIERRE_INSCRIPCION_HORAS = 3; // RN-CT-02: se usa para inscribirse y para cancelar
const PREFIJO_CODIGO_INSCRIPCION = 'TOR';


// CREAR TORNEO (RF-24: exclusivo del Administrador)

router.post('/torneos', verifyToken, requireRole('admin'), (req, res) => {
  // 1. Recibimos los datos del frontend (nombres de variables del formulario HTML)
    const { nombre, imagen, descripcion, fecha, hora, cupoMin, cupoMax, precio } = req.body;

    // 2. Armamos la consulta SQL mapeando exactamente con las columnas de tu BD
    const sql = 'INSERT INTO torneo (nombre, descripcion, imagen_url, fecha_tor, horario, cupo_maximo, cupo_minimo, precio) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

    // 3. Ejecutamos la inserción en MySQL
    db.query(sql, [nombre, descripcion, imagen, fecha, hora, cupoMax, cupoMin, precio], (error, resultados) => {
        if (error) {
            console.error('Error al crear el torneo:', error);
            return res.status(500).json({ 
                success: false, 
                mensaje: 'Hubo un error al guardar el torneo en la base de datos.' 
            });
        }
        
        // ¡Éxito!
        res.json({ 
            success: true, 
            mensaje: '¡Torneo publicado con éxito!',
            idTorneo: resultados.insertId
        });
    });
});


// LISTAR TORNEOS

router.get('/torneos', (req, res) => {

    // Usamos LEFT JOIN para contar cuántas inscripciones CONFIRMADAS tiene cada
    // torneo (las canceladas no deben contar para el cupo)
    const sql = `
        SELECT
            t.idTorneo, t.nombre, t.descripcion, t.imagen_url,
            DATE_FORMAT(t.fecha_tor, '%Y-%m-%d') AS fecha_tor, t.horario,
            t.cupo_maximo, t.cupo_minimo, t.precio,
            COUNT(i.idInscripcion) AS inscriptos_actuales
        FROM torneo t
        LEFT JOIN inscripcion i ON t.idTorneo = i.idTorneo AND i.estado = 'Confirmada'
        GROUP BY t.idTorneo
        ORDER BY t.fecha_tor ASC, t.horario ASC
    `;

    db.query(sql, (error, resultados) => {
        if (error) {
            console.error('Error al obtener torneos:', error);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }
        res.json({ success: true, torneos: resultados });
    });
});

// INSCRIBIRSE Y PAGAR (RF-28, RN-CT-02/03/06)
// Igual que en reservas, el pago está simulado y es síncrono: inscripción +
// pago se confirman juntos en una transacción, si algo falla no queda nada
// guardado y el cupo sigue disponible para otro cliente.

router.post('/inscripciones', verifyToken, requireRole('cliente'), (req, res) => {
    const { idTorneo, kartpropio } = req.body;
    const idUsuario = req.usuario.id;
    const esKartPropio = !!kartpropio;

    if (!idTorneo) {
        return res.status(400).json({ success: false, mensaje: 'Debés indicar a qué torneo te querés inscribir.' });
    }

    const sqlTorneo = "SELECT *, DATE_FORMAT(fecha_tor, '%Y-%m-%d') AS fecha_tor_str FROM torneo WHERE idTorneo = ?";
    db.query(sqlTorneo, [idTorneo], (errorTorneo, filasTorneo) => {
        if (errorTorneo) {
            console.error('Error al buscar el torneo:', errorTorneo);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        if (filasTorneo.length === 0) {
            return res.status(404).json({ success: false, mensaje: 'Torneo no encontrado' });
        }

        const torneo = filasTorneo[0];
        const evento = new Date(`${torneo.fecha_tor_str}T${torneo.horario}`);
        const horasHastaEvento = (evento.getTime() - Date.now()) / (1000 * 60 * 60);

        if (horasHastaEvento < VENTANA_CIERRE_INSCRIPCION_HORAS) {
            return res.status(409).json({ success: false, mensaje: 'Las inscripciones para este torneo ya cerraron (deben hacerse con al menos 3 horas de anticipación).' });
        }

        db.beginTransaction((errorTx) => {
            if (errorTx) {
                console.error('Error al iniciar la transacción:', errorTx);
                return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
            }

            const abortar = (error, mensaje, status) => {
                if (error) console.error(mensaje, error);
                db.rollback(() => {
                    res.status(status).json({ success: false, mensaje });
                });
            };

            const sqlConteo = "SELECT COUNT(*) AS cantidad FROM inscripcion WHERE idTorneo = ? AND estado = 'Confirmada'";
            db.query(sqlConteo, [idTorneo], (errorConteo, filasConteo) => {
                if (errorConteo) return abortar(errorConteo, 'Error interno del servidor', 500);

                if (filasConteo[0].cantidad >= torneo.cupo_maximo) {
                    return abortar(null, 'Este torneo ya alcanzó el cupo máximo de participantes.', 409);
                }

                const continuarConKart = (idKartAsignado) => {
                    const anio = new Date().getFullYear();
                    db.query('SELECT COUNT(*) AS cantidad FROM inscripcion WHERE codigo LIKE ?', [`${PREFIJO_CODIGO_INSCRIPCION}-${anio}-%`], (errorCodigo, filasCodigo) => {
                        if (errorCodigo) return abortar(errorCodigo, 'Error interno del servidor', 500);

                        const secuencia = filasCodigo[0].cantidad + 1;
                        const codigo = `${PREFIJO_CODIGO_INSCRIPCION}-${anio}-${String(secuencia).padStart(3, '0')}`;
                        const fechaInscripcion = new Date().toISOString().split('T')[0];

                        const sqlInscripcion = "INSERT INTO inscripcion (codigo, fecha, estado, kartpropio, idTorneo, idUsuario, id_kart) VALUES (?, ?, 'Confirmada', ?, ?, ?, ?)";
                        db.query(sqlInscripcion, [codigo, fechaInscripcion, esKartPropio ? 1 : 0, idTorneo, idUsuario, idKartAsignado], (errorInscripcion, resultadoInscripcion) => {
                            if (errorInscripcion) {
                                if (errorInscripcion.code === 'ER_DUP_ENTRY') {
                                    return abortar(errorInscripcion, 'Se generó un choque de código de inscripción, probá de nuevo.', 409);
                                }
                                return abortar(errorInscripcion, 'Error al registrar la inscripción', 500);
                            }

                            const idInscripcion = resultadoInscripcion.insertId;
                            const total = Math.round(torneo.precio); // RN-CT-02: se paga el 100% de la inscripción
                            const sqlPago = "INSERT INTO pago (fecha, monto, metodo, estado, idReserva, idInscripcion) VALUES (?, ?, 'Tarjeta', 'Pagado', NULL, ?)";

                            db.query(sqlPago, [fechaInscripcion, total, idInscripcion], (errorPago) => {
                                if (errorPago) return abortar(errorPago, 'Error al registrar el pago', 500);

                                db.commit((errorCommit) => {
                                    if (errorCommit) return abortar(errorCommit, 'Error interno del servidor', 500);

                                    res.json({
                                        success: true,
                                        mensaje: '¡Inscripción confirmada y pago procesado con éxito!',
                                        idInscripcion,
                                        codigo,
                                        idKartAsignado,
                                        total
                                    });
                                });
                            });
                        });
                    });
                };

                if (esKartPropio) {
                    return continuarConKart(null);
                }

                // RN-CT-06: unidades propias se validan sólo con el texto informativo
                // del frontend (no hay datos de peso/motor en el modelo). Para
                // kartings del establecimiento, mismo patrón de exclusividad que
                // en reservas, acotado a este torneo en vez de a un fecha/hora.
                const sqlKart = `
                    SELECT id_kart FROM karting
                    WHERE estado = 'Disponible'
                    AND id_kart NOT IN (
                        SELECT id_kart FROM inscripcion
                        WHERE idTorneo = ? AND estado = 'Confirmada' AND id_kart IS NOT NULL
                    )
                    LIMIT 1
                `;
                db.query(sqlKart, [idTorneo], (errorKart, filasKart) => {
                    if (errorKart) return abortar(errorKart, 'Error interno del servidor', 500);

                    if (filasKart.length === 0) {
                        return abortar(null, 'No hay kartings disponibles para este torneo. Probá inscribirte con tu propio karting.', 409);
                    }

                    continuarConKart(filasKart[0].id_kart);
                });
            });
        });
    });
});

// LISTAR MIS INSCRIPCIONES (CU11)

router.get('/inscripciones', verifyToken, requireRole('cliente'), (req, res) => {
    const idUsuario = req.usuario.id;

    const sql = `
        SELECT i.idInscripcion, i.codigo, i.estado, i.kartpropio,
            t.nombre AS torneoNombre, DATE_FORMAT(t.fecha_tor, '%Y-%m-%d') AS fecha, t.horario
        FROM inscripcion i
        JOIN torneo t ON i.idTorneo = t.idTorneo
        WHERE i.idUsuario = ?
        ORDER BY t.fecha_tor DESC, t.horario DESC
    `;
    db.query(sql, [idUsuario], (error, inscripciones) => {
        if (error) {
            console.error('Error al listar inscripciones:', error);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }
        res.json({ success: true, inscripciones });
    });
});

// CANCELAR INSCRIPCIÓN (CU8, RN-CT-04)

router.put('/inscripciones/:id/cancelar', verifyToken, requireRole('cliente'), (req, res) => {
    const idInscripcion = req.params.id;
    const idUsuario = req.usuario.id;

    const sqlBuscar = `
        SELECT i.idUsuario, i.estado, DATE_FORMAT(t.fecha_tor, '%Y-%m-%d') AS fecha, t.horario
        FROM inscripcion i JOIN torneo t ON i.idTorneo = t.idTorneo
        WHERE i.idInscripcion = ?
    `;
    db.query(sqlBuscar, [idInscripcion], (errorBuscar, filas) => {
        if (errorBuscar) {
            console.error('Error al buscar la inscripción:', errorBuscar);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        if (filas.length === 0) {
            return res.status(404).json({ success: false, mensaje: 'Inscripción no encontrada' });
        }

        const inscripcion = filas[0];

        if (inscripcion.idUsuario !== idUsuario) {
            return res.status(403).json({ success: false, mensaje: 'No tenés permisos para cancelar esta inscripción' });
        }

        if (inscripcion.estado === 'Cancelada') {
            return res.status(409).json({ success: false, mensaje: 'Esa inscripción ya está cancelada' });
        }

        const evento = new Date(`${inscripcion.fecha}T${inscripcion.horario}`);
        const horasHastaEvento = (evento.getTime() - Date.now()) / (1000 * 60 * 60);
        if (horasHastaEvento < VENTANA_CIERRE_INSCRIPCION_HORAS) {
            return res.status(409).json({ success: false, mensaje: 'Ya no se puede cancelar: faltan menos de 3 horas para el torneo.' });
        }

        db.query("UPDATE inscripcion SET estado = 'Cancelada' WHERE idInscripcion = ?", [idInscripcion], (errorUpdate) => {
            if (errorUpdate) {
                console.error('Error al cancelar la inscripción:', errorUpdate);
                return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
            }
            res.json({ success: true, mensaje: 'Inscripción cancelada correctamente.' });
        });
    });
});

module.exports = router;