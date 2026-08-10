const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

// Valores de negocio (RN-RD-02 dice que deberían ser parametrizables por el
// administrador; no existe todavía una tabla de configuración, así que
// quedan fijos acá, iguales a los que ya se muestran en reservas.html)
const PRECIO_BASE = 60000;
const PRECIO_INSTRUCTOR = 20000;
const DESCUENTO_FIDELIZACION = 0.25;
const CICLO_FIDELIZACION = 3; // RN-RD-11: la 3ra reserva del ciclo trae el descuento
const CICLO_FIDELIZACION_DIAS = 60; // ~2 meses

const HORA_APERTURA = '09:00';
const HORA_CIERRE = '21:00';
const ANTICIPACION_MIN_HORAS = 2;
const ANTICIPACION_MAX_DIAS = 5;
const LIMITE_SIMULTANEO = 10; // RN-RD-13
const PREFIJO_CODIGO = 'SR';

// CREAR Y PAGAR RESERVA (RF-07, RN-RD-03/06/07/09/11/13)
// El pago está simulado y es síncrono, así que reserva + pago + puntos de
// fidelidad se confirman en una única transacción: si algo falla no queda
// nada guardado y el turno sigue libre para otro cliente (RN-RD-07).

router.post('/reservas', verifyToken, requireRole('cliente'), (req, res) => {
    const { fecha, hora, kartpropio, instructor } = req.body;

    if (!fecha || !hora || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) {
        return res.status(400).json({ success: false, mensaje: 'Debés indicar una fecha y hora válidas para el turno.' });
    }

    const turno = new Date(`${fecha}T${hora}:00`);
    if (Number.isNaN(turno.getTime())) {
        return res.status(400).json({ success: false, mensaje: 'La fecha u hora ingresada no es válida.' });
    }

    if (hora < HORA_APERTURA || hora > HORA_CIERRE) {
        return res.status(400).json({ success: false, mensaje: `El horario de reservas es de ${HORA_APERTURA} a ${HORA_CIERRE}hs.` });
    }

    const diffHoras = (turno.getTime() - Date.now()) / (1000 * 60 * 60);
    if (diffHoras < ANTICIPACION_MIN_HORAS) {
        return res.status(400).json({ success: false, mensaje: 'Las reservas deben hacerse con al menos 2 horas de anticipación.' });
    }
    if (diffHoras > ANTICIPACION_MAX_DIAS * 24) {
        return res.status(400).json({ success: false, mensaje: 'Las reservas no pueden hacerse con más de 5 días de anticipación.' });
    }

    const idUsuario = req.usuario.id;
    const esKartPropio = !!kartpropio;
    const pideInstructor = !!instructor;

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

        const sqlConteo = "SELECT COUNT(*) AS cantidad FROM reserva WHERE fecha = ? AND hora = ? AND estado = 'Confirmada'";
        db.query(sqlConteo, [fecha, hora], (errorConteo, filasConteo) => {
            if (errorConteo) return abortar(errorConteo, 'Error interno del servidor', 500);

            if (filasConteo[0].cantidad >= LIMITE_SIMULTANEO) {
                return abortar(null, 'Ese horario alcanzó el cupo máximo de 10 kartings simultáneos. Elegí otro turno.', 409);
            }

            const continuarConKart = (idKartAsignado) => {
                // Nota: no tocamos karting.estado acá. El estado es global (no
                // está atado a una fecha/hora puntual), así que la exclusividad
                // por turno (RN-RD-06) se resuelve consultando la tabla reserva,
                // no marcando el kart como "Reservado" para siempre.
                const sqlFidelizacion = `
                    SELECT puntosfid, (
                        SELECT MAX(fecha) FROM reserva WHERE idUsuario = ? AND estado = 'Confirmada'
                    ) AS ultimaFecha
                    FROM usuario WHERE IdUsuario = ?
                `;
                db.query(sqlFidelizacion, [idUsuario, idUsuario], (errorFid, filasFid) => {
                    if (errorFid) return abortar(errorFid, 'Error interno del servidor', 500);

                    const cicloActual = filasFid[0].puntosfid || 0;
                    const ultimaFecha = filasFid[0].ultimaFecha;

                    let nuevoCiclo;
                    if (!ultimaFecha) {
                        nuevoCiclo = 1;
                    } else {
                        const diasDesdeUltima = (turno.getTime() - new Date(ultimaFecha).getTime()) / (1000 * 60 * 60 * 24);
                        nuevoCiclo = diasDesdeUltima > CICLO_FIDELIZACION_DIAS ? 1 : cicloActual + 1;
                    }

                    let total = PRECIO_BASE + (pideInstructor ? PRECIO_INSTRUCTOR : 0);
                    let descuentoAplicado = false;

                    if (nuevoCiclo >= CICLO_FIDELIZACION) {
                        descuentoAplicado = true;
                        total = total * (1 - DESCUENTO_FIDELIZACION);
                        nuevoCiclo = 0; // se usó el beneficio, el ciclo arranca de nuevo
                    }

                    total = Math.round(total);
                    const sena = Math.round(total / 2); // RN-RD-07: seña del 50%

                    // RF-16: código único de reserva, formato SR-<año>-<secuencial>
                    const anio = new Date().getFullYear();
                    db.query("SELECT COUNT(*) AS cantidad FROM reserva WHERE codigo LIKE ?", [`${PREFIJO_CODIGO}-${anio}-%`], (errorCodigo, filasCodigo) => {
                        if (errorCodigo) return abortar(errorCodigo, 'Error interno del servidor', 500);

                        const secuencia = filasCodigo[0].cantidad + 1;
                        const codigo = `${PREFIJO_CODIGO}-${anio}-${String(secuencia).padStart(3, '0')}`;

                        const sqlReserva = "INSERT INTO reserva (idUsuario, codigo, fecha, hora, estado, kartpropio, id_kart, instructor) VALUES (?, ?, ?, ?, 'Confirmada', ?, ?, ?)";
                        db.query(sqlReserva, [idUsuario, codigo, fecha, hora, esKartPropio ? 1 : 0, idKartAsignado, pideInstructor ? 1 : 0], (errorReserva, resultadoReserva) => {
                            if (errorReserva) {
                                if (errorReserva.code === 'ER_DUP_ENTRY') {
                                    return abortar(errorReserva, 'Se generó un choque de código de reserva, probá de nuevo.', 409);
                                }
                                return abortar(errorReserva, 'Error al registrar la reserva', 500);
                            }

                            const idReserva = resultadoReserva.insertId;
                            const fechaPago = new Date().toISOString().split('T')[0];
                            const sqlPago = "INSERT INTO pago (fecha, monto, metodo, estado, idReserva, idInscripcion) VALUES (?, ?, 'Tarjeta', 'Pagado', ?, NULL)";

                            db.query(sqlPago, [fechaPago, sena, idReserva], (errorPago) => {
                                if (errorPago) return abortar(errorPago, 'Error al registrar el pago', 500);

                                db.query('UPDATE usuario SET puntosfid = ? WHERE IdUsuario = ?', [nuevoCiclo, idUsuario], (errorPuntos) => {
                                    if (errorPuntos) return abortar(errorPuntos, 'Error interno del servidor', 500);

                                    db.commit((errorCommit) => {
                                        if (errorCommit) return abortar(errorCommit, 'Error interno del servidor', 500);

                                        res.json({
                                            success: true,
                                            mensaje: 'Reserva confirmada y pago procesado con éxito.',
                                            idReserva,
                                            codigo,
                                            idKartAsignado,
                                            total,
                                            sena,
                                            descuentoAplicado
                                        });
                                    });
                                });
                            });
                        });
                    });
                });
            };

            if (esKartPropio) {
                return continuarConKart(null);
            }

            // RN-RD-09/RF-14: solo se ofrecen kartings "Disponible", y RN-RD-06:
            // nunca uno ya asignado a otra reserva Confirmada en ese mismo turno.
            const sqlKart = `
                SELECT id_kart FROM karting
                WHERE estado = 'Disponible'
                AND id_kart NOT IN (
                    SELECT id_kart FROM reserva
                    WHERE fecha = ? AND hora = ? AND estado = 'Confirmada' AND id_kart IS NOT NULL
                )
                LIMIT 1
            `;
            db.query(sqlKart, [fecha, hora], (errorKart, filasKart) => {
                if (errorKart) return abortar(errorKart, 'Error interno del servidor', 500);

                if (filasKart.length === 0) {
                    return abortar(null, 'No hay kartings disponibles para ese horario. Probá con otro turno o con tu propio karting.', 409);
                }

                continuarConKart(filasKart[0].id_kart);
            });
        });
    });
});

// LISTAR MIS RESERVAS (RF-09, CU11)

router.get('/reservas', verifyToken, requireRole('cliente'), (req, res) => {
    const idUsuario = req.usuario.id;

    const sqlReservas = `
        SELECT idReserva, codigo, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, hora, estado, kartpropio, instructor
        FROM reserva WHERE idUsuario = ? ORDER BY fecha DESC, hora DESC
    `;
    db.query(sqlReservas, [idUsuario], (errorReservas, reservas) => {
        if (errorReservas) {
            console.error('Error al listar reservas:', errorReservas);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        db.query('SELECT puntosfid FROM usuario WHERE IdUsuario = ?', [idUsuario], (errorUsuario, filasUsuario) => {
            if (errorUsuario) {
                console.error('Error al leer fidelización:', errorUsuario);
                return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
            }

            const cicloActual = (filasUsuario[0] && filasUsuario[0].puntosfid) || 0;

            res.json({
                success: true,
                reservas,
                fidelizacion: {
                    cicloActual,
                    faltanParaDescuento: Math.max(0, CICLO_FIDELIZACION - cicloActual)
                }
            });
        });
    });
});

// CANCELAR RESERVA (RF-08, CU9)

router.put('/reservas/:id/cancelar', verifyToken, requireRole('cliente'), (req, res) => {
    const idReserva = req.params.id;
    const idUsuario = req.usuario.id;

    const sqlBuscar = "SELECT idUsuario, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, hora, estado FROM reserva WHERE idReserva = ?";
    db.query(sqlBuscar, [idReserva], (errorBuscar, filas) => {
        if (errorBuscar) {
            console.error('Error al buscar la reserva:', errorBuscar);
            return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
        }

        if (filas.length === 0) {
            return res.status(404).json({ success: false, mensaje: 'Reserva no encontrada' });
        }

        const reserva = filas[0];

        if (reserva.idUsuario !== idUsuario) {
            return res.status(403).json({ success: false, mensaje: 'No tenés permisos para cancelar esta reserva' });
        }

        if (reserva.estado === 'Cancelada') {
            return res.status(409).json({ success: false, mensaje: 'Esa reserva ya está cancelada' });
        }

        const turno = new Date(`${reserva.fecha}T${reserva.hora}`);
        const diffHoras = (turno.getTime() - Date.now()) / (1000 * 60 * 60);
        if (diffHoras < ANTICIPACION_MIN_HORAS) {
            return res.status(409).json({ success: false, mensaje: 'Ya no se puede cancelar: faltan menos de 2 horas para el turno.' });
        }

        db.query("UPDATE reserva SET estado = 'Cancelada' WHERE idReserva = ?", [idReserva], (errorUpdate) => {
            if (errorUpdate) {
                console.error('Error al cancelar la reserva:', errorUpdate);
                return res.status(500).json({ success: false, mensaje: 'Error interno del servidor' });
            }
            res.json({ success: true, mensaje: 'Reserva cancelada correctamente.' });
        });
    });
});

module.exports = router;
