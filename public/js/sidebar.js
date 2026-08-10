// ========================================================
// SIDEBAR.JS - MENÚ LATERAL DEL PANEL ADMINISTRATIVO
// ========================================================

document.addEventListener("DOMContentLoaded", () => {

    const contenedor = document.getElementById("sidebar-dinamico");

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="sidebar">

            <div class="sidebar-header">
                <h2>Senna Project</h2>
                <small>Panel de administración</small>
            </div>

            <nav class="sidebar-menu">

                <a href="dashboard-admin.html">
                    <i class="fa-solid fa-house"></i>
                    <span>Inicio</span>
                </a>

                <a href="torneos-admin.html">
                    <i class="fa-solid fa-trophy"></i>
                    <span>Torneos</span>
                </a>

                <a href="kartings.html">
                    <i class="fa-solid fa-car-side"></i>
                    <span>Flota y Karts</span>
                </a>

                <a href="reportes.html">
                    <i class="fa-solid fa-chart-line"></i>
                    <span>Reportes</span>
                </a>

                <a href="gestion-usuarios.html">
                    <i class="fa-solid fa-users"></i>
                    <span>Usuarios</span>
                </a>

                <a href="info-publica.html">
                    <i class="fa-solid fa-bullhorn"></i>
                    <span>Info Pública</span>
                </a>

            </nav>

            <div class="sidebar-footer">

                <a href="/views/index.html">
                    <i class="fa-solid fa-globe"></i>
                    <span>Ver sitio público</span>
                </a>

                <a href="#" id="btn-cerrar-sesion">
                    <i class="fa-solid fa-right-from-bracket"></i>
                    <span>Cerrar sesión</span>
                </a>

            </div>

        </div>
    `;

    // Marcar automáticamente la página actual
    const paginaActual = window.location.pathname.split("/").pop();

    const enlaces = contenedor.querySelectorAll(".sidebar-menu a");

    enlaces.forEach(enlace => {

        const destino = enlace.getAttribute("href");

        if (destino === paginaActual) {
            enlace.classList.add("active");
        }

    });

    // Cerrar sesión
    const botonCerrarSesion = document.getElementById("btn-cerrar-sesion");

    if (botonCerrarSesion) {

        botonCerrarSesion.addEventListener("click", (e) => {

            e.preventDefault();

            cerrarSesion();

        });

    }

});

