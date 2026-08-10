document.addEventListener("DOMContentLoaded", () => {
    // 1. Rescatamos el ticket de la guantera
    const ticketGuardado = localStorage.getItem('reservaPendiente');

    if (!ticketGuardado) {
        alert('No hay ninguna reserva pendiente de pago.');
        window.location.href = 'reservas.html';
        return;
    }

    const reserva = JSON.parse(ticketGuardado);

    // 2. Calculamos la seña y la mostramos en el HTML
    const montoSena = reserva.total / 2;
    document.getElementById('monto-total').textContent = `$${reserva.total}`;
    document.getElementById('monto-sena').textContent = `$${montoSena}`;

    // 3. Capturamos el evento de enviar el formulario de pago
    const formPago = document.getElementById('form-simulador-pago');
    const btnPagar = document.getElementById('btn-pagar');

    // --- MÁSCARAS PARA EL FORMULARIO DE TARJETA ---

    // 1. Número de Tarjeta (Solo números y agrega un espacio cada 4 dígitos)
    const inputTarjeta = document.getElementById('input-tarjeta');
    inputTarjeta.addEventListener('input', function (e) {
        let valor = e.target.value.replace(/\D/g, ''); // Borra cualquier cosa que no sea número
        valor = valor.replace(/(\d{4})/g, '$1 ').trim(); // Agrega el espacio
        e.target.value = valor;
    });

    // 2. Vencimiento (Solo números y agrega la "/" en el medio)
    const inputVencimiento = document.getElementById('input-vencimiento');
    inputVencimiento.addEventListener('input', function (e) {
        let valor = e.target.value.replace(/\D/g, '');
        if (valor.length > 2) {
            valor = valor.substring(0, 2) + '/' + valor.substring(2, 4);
        }
        e.target.value = valor;
    });

    // 3. CVV (Solo números)
    const inputCvv = document.getElementById('input-cvv');
    inputCvv.addEventListener('input', function (e) {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // ----------------------------------------------

    formPago.addEventListener('submit', (e) => {
        e.preventDefault(); // Evita que la página se recargue al darle al botón

        // Efecto visual de que está procesando
        btnPagar.disabled = true;
        btnPagar.innerHTML = `
            <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
            Procesando pago...
        `;

        // Simulamos la demora de 2.5 segundos de la tarjeta de crédito
        setTimeout(async () => {
            try {
                // El servidor recalcula el precio y aplica el descuento de
                // fidelidad si corresponde: no le mandamos el monto, es el
                // que decide cuánto se cobra.
                const paqueteAlBackend = {
                    fecha: reserva.fecha,
                    hora: reserva.hora,
                    kartpropio: reserva.kartpropio,
                    instructor: reserva.instructor
                };

                // Mandamos a guardar todo al backend
                const respuesta = await fetch('http://localhost:3000/api/reservas', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', ...authHeader() },
                    body: JSON.stringify(paqueteAlBackend)
                });

                if (respuesta.status === 401) {
                    sesionExpirada();
                    return;
                }

                const data = await respuesta.json();

                if (data.success) {
                    // Limpiamos la guantera porque ya se pagó y guardó
                    localStorage.removeItem('reservaPendiente');

                    // Dejamos los datos reales para que reserva-confirmada.html los muestre
                    localStorage.setItem('reservaConfirmada', JSON.stringify({
                        codigo: data.codigo,
                        fecha: reserva.fecha,
                        hora: reserva.hora,
                        total: data.total,
                        sena: data.sena,
                        descuentoAplicado: data.descuentoAplicado
                    }));

                    // Redirigimos al éxito
                    window.location.href = 'reserva-confirmada.html';
                } else {
                    alert('Error: ' + data.mensaje);
                    restaurarBoton();
                }

            } catch (error) {
                console.error('Error de conexión:', error);
                alert('Hubo un error de conexión con el servidor.');
                restaurarBoton();
            }
        }, 2500); // 2500 milisegundos = 2.5 segundos
    });

    function restaurarBoton() {
        btnPagar.disabled = false;
        btnPagar.textContent = 'Pagar y Confirmar Reserva';
    }
});