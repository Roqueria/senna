// ========================================================
// AUTH.JS - GUARDIA DE SEGURIDAD DEL SISTEMA
// ========================================================

// 1. LECTURA DE SESIÓN: Busca la llave correcta del login real
function obtenerUsuario() {
    const usuarioGuardado = localStorage.getItem("usuarioSenna");
    if (usuarioGuardado) {
        return JSON.parse(usuarioGuardado);
    }
    return null;
}

// 2. CERRAR SESIÓN: Borra la llave y patea al usuario al inicio
function cerrarSesion() {
    localStorage.removeItem("usuarioSenna");
    localStorage.removeItem("sennaToken");
    window.location.href = "/views/index.html";
}

// 3. TOKEN: Para llamadas autenticadas a la API
function obtenerToken() {
    return localStorage.getItem("sennaToken");
}

// Header listo para pasarle a fetch: { ...authHeader() }
function authHeader() {
    const token = obtenerToken();
    return token ? { "Authorization": `Bearer ${token}` } : {};
}

// 4. Llamar cuando una llamada protegida devuelve 401 (token vencido o inválido)
function sesionExpirada() {
    localStorage.removeItem("usuarioSenna");
    localStorage.removeItem("sennaToken");
    alert("Tu sesión expiró. Iniciá sesión de nuevo para continuar.");
    window.location.href = "/views/login.html";
}

// ========================================================
// GUARDIAS DE RUTAS (Llamá a estas funciones en tus HTML)
// ========================================================

// Guardia Nivel 1: Para páginas donde hay que estar logueado (Cualquier rol)
// Ideal para: reservas.html, historial.html, perfil.html
function verificarSesion() {
    const usuarioActual = obtenerUsuario();
    if (!usuarioActual) {
        alert("Debe iniciar sesión para acceder a esta página.");
        window.location.href = "/views/login.html";
    }
}

// Guardia Nivel 2: Exclusivo para el Administrador
// Ideal para: dashboard-admin.html, gestion-usuarios.html, reportes.html
function verificarAdmin() {
    const usuarioActual = obtenerUsuario();
    if (!usuarioActual) {
        alert("Debe iniciar sesión.");
        window.location.href = "/views/login.html";
    } else if (usuarioActual.rol !== "admin") {
        alert("Acceso denegado. Esta página es exclusiva para el Administrador.");
        window.location.href = "/views/index.html";
    }
}

// Guardia Nivel 3: Exclusivo para Empleados (El admin también puede pasar)
// Ideal para: dashboard-empleado.html, operacion-pista.html, kartings.html
function verificarEmpleado() {
    const usuarioActual = obtenerUsuario();
    if (!usuarioActual) {
        alert("Debe iniciar sesión.");
        window.location.href = "/views/login.html";
    } else if (usuarioActual.rol !== "empleado" && usuarioActual.rol !== "admin") {
        alert("Acceso denegado. Esta página es exclusiva para el Staff de Pista.");
        window.location.href = "/views/index.html";
    }
}