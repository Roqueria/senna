document.addEventListener("DOMContentLoaded", () => {
    // 1. Buscamos al usuario usando la misma clave exacta que en login.js
    const usuarioGuardado = localStorage.getItem("usuarioSenna");
    const usuario = usuarioGuardado ? JSON.parse(usuarioGuardado) : null;

    let authHTML = "";
    let menuHTML = "";

    // =========================
    // NO LOGUEADO (Visitante)
    // =========================
    if (!usuario) {
        authHTML = `
            <a href="/views/login.html" class="btn btn-outline-light fw-bold">Log In</a>
            <a href="/views/register.html" class="btn btn-danger fw-bold">Register</a>
        `;
        menuHTML = `
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/reservas.html">Alquiler de Karting</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/torneo.html">Torneos</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/reglas.html">Reglas</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/index.html#footer-nosotros">Nosotros</a></li>
        `;
    }

    // =========================
    // CLIENTE
    // =========================
    else if (usuario.rol === "cliente") {
        authHTML = `
            <span class="text-white me-3 align-self-center fw-bold">Hola, ${usuario.nombre}</span>
            <a href="/views/perfil.html" class="btn btn-outline-light fw-bold">Mi Perfil</a>
            <button onclick="cerrarSesion()" class="btn btn-danger fw-bold">Salir</button>
        `;
        menuHTML = `
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/reservas.html">Reservar</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/torneo.html">Torneos</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/historial.html">Historial</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/reglas.html">Reglas</a></li>
        `;
    }

    // =========================
    // EMPLEADO
    // =========================
    else if (usuario.rol === "empleado") {
        authHTML = `
            <span class="text-white me-3 align-self-center fw-bold">Staff: ${usuario.nombre}</span>
            <button onclick="cerrarSesion()" class="btn btn-danger fw-bold">Salir</button>
        `;
        menuHTML = `
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/dashboard-empleado.html">Dashboard</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/operacion-pista.html">Pista</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/kartings.html">Flota</a></li>
        `;
    }

    // =========================
    // ADMIN
    // =========================
    else if (usuario.rol === "admin") {
        authHTML = `
            <span class="text-white me-3 align-self-center fw-bold">Admin: ${usuario.nombre}</span>
            <button onclick="cerrarSesion()" class="btn btn-danger fw-bold">Salir</button>
        `;
        menuHTML = `
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/dashboard-admin.html">Dashboard</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/gestion-usuarios.html">Usuarios</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/torneos-admin.html">Torneos</a></li>
            <li class="nav-item"><a class="nav-link text-white px-3" href="/views/reportes.html">Reportes</a></li>
        `;
    }

    // =========================
    // NAVBAR COMPLETA (ESTRUCTURA FIJA)
    // =========================
    const navbar = `
    <!-- Barra Superior Oscura (Logo y Auth) -->
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
        <div class="container">
            <a href="/views/index.html" class="navbar-brand">
                <img src="../img/1.png" alt="Senna Project" style="height: 60px; width: auto; object-fit: contain;">
            </a>

            <!-- Botón Hamburguesa enlazado al menú rojo de abajo -->
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navSecundaria">
                <span class="navbar-toggler-icon"></span>
            </button>

            <!-- Botones de Auth (Se ocultan en celu, se ven en PC) -->
            <div class="d-none d-lg-flex gap-2 ms-auto align-items-center">
                ${authHTML}
            </div>
        </div>
    </nav>

    <!-- Barra Inferior Roja (Menú de navegación) -->
    <nav class="navbar navbar-expand-lg navbar-dark bg-danger shadow-sm">
        <div class="container">
            <div class="collapse navbar-collapse" id="navSecundaria">
                <ul class="navbar-nav mx-auto text-uppercase fw-bold fs-6 text-center">
                    ${menuHTML}
                </ul>
                
                <!-- Botones de Auth solo para celulares -->
                <div class="d-flex d-lg-none flex-column gap-2 mt-3 pb-3 px-3 text-center border-top border-light pt-3">
                    ${authHTML}
                </div>
            </div>
        </div>
    </nav>
    `;

    // Inyectamos todo en el contenedor
    const container = document.getElementById("navbar-dinamica") || document.getElementById("contenedor-navbar");
    if (container) {
        container.innerHTML = navbar;
    }
});

// =========================
// FUNCIÓN PARA CERRAR SESIÓN
// =========================
window.cerrarSesion = function () {
    localStorage.removeItem("usuarioSenna");
    window.location.href = "/views/index.html"; // Te devuelve a la página de inicio
};