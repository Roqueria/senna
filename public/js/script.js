// Esperamos a que todo el HTML cargue antes de ejecutar acciones
document.addEventListener('DOMContentLoaded', () => {

    // Buscamos el botón por su ID
    const botonAccion = document.getElementById('btn-accion');

    // Le agregamos un evento para cuando le hagan clic
    botonAccion.addEventListener('click', () => {
        // Aquí podés cambiar el comportamiento. 
        // Por ahora lanzamos una alerta simulando que el sistema procesa algo.
        alert('¡Proceso ejecutado con éxito en el Sistema Kartn!');

        // También podemos cambiar el texto del botón al hacer clic
        botonAccion.textContent = "Acción Completada";
        botonAccion.classList.replace('btn-primary', 'btn-success');
    });

    const formRegister = document.getElementById('form-register');

    if (formRegister) {
        formRegister.addEventListener('submit', (evento) => {
            evento.preventDefault();

            const password = document.getElementById('passwordReg').value;
            const passwordConf = document.getElementById('passwordConf').value;

            // Validación simple para la maqueta: que las contraseñas coincidan
            if (password !== passwordConf) {
                alert('Las contraseñas no coinciden. Por favor, verifica los datos.');
                return; // Cortamos la ejecución aquí si hay error
            }

            // Si todo está bien, simulamos el éxito
            alert('¡Registro completado con éxito en Senna Project! Redirigiendo al inicio de sesión...');

            // Redirigimos automáticamente a la pantalla de login
            window.location.href = 'login.html';
        });
    }
});