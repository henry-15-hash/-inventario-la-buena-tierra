
const API = "https://backend-inventario-la-buena-tierra.onrender.com/api";

const formLogin = document.getElementById("formLogin");
const correo = document.getElementById("correo");
const password = document.getElementById("password");
const btnLogin = document.getElementById("btnLogin");
const mensaje = document.getElementById("mensaje");
const verPassword = document.getElementById("verPassword");

// MOSTRAR U OCULTAR CONTRASEÑA

verPassword.addEventListener("click", () => {

    const visible = password.type === "password";

    password.type = visible ? "text" : "password";

    verPassword.setAttribute(
        "aria-label",
        visible ? "Ocultar contraseña" : "Mostrar contraseña"
    );

    verPassword.innerHTML = visible
        ? `
            <svg viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" stroke-width="1.7">
                <path d="M3 3l18 18"/>
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                <path d="M9.5 5.3A11 11 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8"/>
                <path d="M6.2 6.2C3.5 8.2 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.2-.9"/>
            </svg>
        `
        : `
            <svg viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" stroke-width="1.7">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
                <circle cx="12" cy="12" r="3"/>
            </svg>
        `;

});

// MENSAJES DEL SISTEMA

function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;
    mensaje.className = tipo;

}

// INICIO DE SESION

formLogin.addEventListener("submit", async (event) => {

    event.preventDefault();

    sessionStorage.removeItem("tokenInventario");
    sessionStorage.removeItem("usuarioInventario");

    btnLogin.disabled = true;
    btnLogin.textContent = "Iniciando sesión...";

    mostrarMensaje(
        "Verificando credenciales...",
        "informativo"
    );

    try {

        const respuesta = await fetch(`${API}/auth/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                correo: correo.value.trim(),
                password: password.value
            })

        });

        const datos = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {

            throw new Error(
                datos.mensaje ||
                datos.message ||
                "Correo o contraseña incorrectos."
            );

        }

        const usuario = datos.usuario || datos.cliente || datos;

        const rol = String(
            usuario.rol || datos.rol || ""
        ).toUpperCase();

        // ACCESO EXCLUSIVO PARA ADMINISTRADORES

        if (rol !== "ADMINISTRADOR") {

            throw new Error(
                "No tienes permisos para acceder al sistema de inventario."
            );

        }

        const token = datos.token || datos.accessToken;

        if (!token) {

            throw new Error(
                "No se recibió el token de acceso."
            );

        }

        // GUARDAR SESION

        sessionStorage.setItem("tokenInventario", token);

        sessionStorage.setItem(
            "usuarioInventario",
            JSON.stringify({
                id: usuario.id,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos,
                correo: usuario.correo,
                rol: rol
            })
        );

        mostrarMensaje(
            "Inicio de sesión correcto.",
            "exito"
        );

        // REDIRECCION AL PANEL DE CONTROL

        window.location.href = "dashboard.html";

    } catch (error) {

        sessionStorage.removeItem("tokenInventario");
        sessionStorage.removeItem("usuarioInventario");

        mostrarMensaje(
            error instanceof TypeError
                ? "No se pudo conectar con el servidor."
                : error.message,
            "error"
        );

    } finally {

        btnLogin.disabled = false;
        btnLogin.textContent = "Iniciar sesión";

    }

});
