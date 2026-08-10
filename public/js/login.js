document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("form-login");

    if (!form) return;

    form.addEventListener("submit", async (e) => {


        e.preventDefault();

        const email = document.getElementById("email").value;

        const password = document.getElementById("password").value;

        const respuesta = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const datos = await respuesta.json();

        if (datos.success) {
            localStorage.setItem(
                "usuario",
                JSON.stringify(datos.usuario)
            );

            if (datos.usuario.rol === "admin") {
                window.location.href = "/views/dashboard-admin.html";
            } else if (datos.usuario.rol === "empleado") {
                window.location.href = "/views/dashboard-empleado.html";
            } else {
                window.location.href = "/views/perfil.html";
            }
        } else {
            alert(datos.mensaje);
        }
    });


});
/*document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("form-login");

    if (!form) return;

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        login(email, password);
    });

});*/