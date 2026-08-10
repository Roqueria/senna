document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("form-reserva");
    if (!form) return;

    // Actualiza el "Resumen de Reserva" en vivo a medida que el usuario elige
    function actualizarResumen() {
        const tipoKart = document.querySelector("[name='tipoKart']:checked")?.value;
        const fecha = document.querySelector("[name='fechaReserva']").value;
        const hora = document.querySelector("[name='horarioReserva']:checked")?.value;
        const pideInstructor = document.getElementById("instructor")?.checked;

        const resumenModalidad = document.getElementById("resumen-modalidad");
        const resumenFecha = document.getElementById("resumen-fecha");
        const resumenHorario = document.getElementById("resumen-horario");
        const resumenInstructor = document.getElementById("resumen-instructor");
        const resumenTotal = document.getElementById("resumen-total");

        if (resumenModalidad) {
            resumenModalidad.textContent = tipoKart === 'propio' ? 'Kart propio' : 'Kart alquilado';
        }
        if (resumenFecha) {
            resumenFecha.textContent = fecha ? fecha.split('-').reverse().join('/') : '--/--/----';
        }
        if (resumenHorario) {
            resumenHorario.textContent = hora || '--:--';
        }
        if (resumenInstructor) {
            resumenInstructor.textContent = pideInstructor ? 'Sí' : 'No';
        }
        if (resumenTotal) {
            const total = 60000 + (pideInstructor ? 20000 : 0);
            resumenTotal.textContent = `$${total.toLocaleString('es-AR')}`;
        }
    }

    form.addEventListener("change", actualizarResumen);
    actualizarResumen();

    form.addEventListener("submit", (e) => {
        e.preventDefault(); // Frena la recarga de la página

        // 1. Buscamos al usuario usando la llave CORRECTA
        const usuarioGuardado = localStorage.getItem("usuarioSenna");
        if (!usuarioGuardado) {
            alert('Debes iniciar sesión para realizar una reserva.');
            window.location.href = 'login.html';
            return;
        }
        const usuario = JSON.parse(usuarioGuardado);

        // 2. Recolectamos los datos que eligió el cliente
        const fechaReserva = document.querySelector("[name='fechaReserva']").value;
        const horarioReserva = document.querySelector("[name='horarioReserva']:checked")?.value;
        const tipoKart = document.querySelector("[name='tipoKart']:checked")?.value;
        const pideInstructor = document.getElementById("instructor")?.checked;

        // 3. Calculamos el total a cobrar (Base $60.000 + $20.000 de instructor)
        let totalCosto = 60000;
        if (pideInstructor) {
            totalCosto += 20000;
        }

        // 4. Armamos el "Ticket Temporal" (Aún no va a la Base de Datos)
        const reservaPendiente = {
            idUsuario: usuario.id,
            fecha: fechaReserva,
            hora: horarioReserva,
            kartpropio: tipoKart === 'propio',
            instructor: pideInstructor,
            total: totalCosto
        };

        // 5. Guardamos el ticket en la guantera (memoria del navegador)
        localStorage.setItem('reservaPendiente', JSON.stringify(reservaPendiente));

        // 6. ¡A la boletería! Lo mandamos a pagar
        window.location.href = "pago.html";
    });
});