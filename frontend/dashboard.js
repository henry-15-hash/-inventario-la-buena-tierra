
// SISTEMA DE CONTROL DE INVENTARIO
// DASHBOARD - LA BUENA TIERRA

const API = "https://backend-inventario-la-buena-tierra.onrender.com/api";

const token = sessionStorage.getItem("tokenInventario");

let usuario = null;
let productos = [];
let movimientos = [];
let temporizadorMensaje;

try {
    usuario = JSON.parse(
        sessionStorage.getItem("usuarioInventario") || "null"
    );
} catch {
    usuario = null;
}

const $ = id => document.getElementById(id);

// CERRAR SESIÓN

function cerrarSesion() {
    sessionStorage.removeItem("tokenInventario");
    sessionStorage.removeItem("usuarioInventario");
    window.location.replace("index.html");
}

// CONEXIÓN CON EL BACKEND

async function solicitar(ruta, opciones = {}) {

    const respuesta = await fetch(`${API}${ruta}`, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            ...opciones.headers
        }
    });

    if (respuesta.status === 401) {
        cerrarSesion();
        throw new Error("La sesión ha expirado.");
    }

    if (respuesta.status === 403) {
        throw new Error("No tienes permisos para esta operación.");
    }

    const texto = await respuesta.text();

    let datos = null;

    if (texto) {
        try {
            datos = JSON.parse(texto);
        } catch {
            datos = null;
        }
    }

    if (!respuesta.ok) {
        throw new Error(
            datos?.mensaje ||
            datos?.message ||
            `Error del servidor (${respuesta.status}).`
        );
    }

    return datos;
}

// MENSAJES DEL SISTEMA

function mostrarMensaje(texto, tipo = "exito") {

    const mensaje = $("mensajeGlobal");

    clearTimeout(temporizadorMensaje);

    mensaje.textContent = texto;

    mensaje.className = tipo === "error"
        ? "mensaje-error"
        : "mensaje-exito";

    mensaje.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    temporizadorMensaje = setTimeout(() => {
        mensaje.hidden = true;
    }, 6500);
}

// NAVEGACIÓN DEL MENÚ

function mostrarSeccion(id) {

    document.querySelectorAll(".seccion").forEach(seccion => {
        seccion.classList.remove("activa");
    });

    document.querySelectorAll(".menu-btn").forEach(boton => {
        boton.classList.toggle(
            "activo",
            boton.dataset.seccion === id
        );
    });

    $(id).classList.add("activa");

    $("sidebar").classList.remove("abierta");

    window.scrollTo(0, 0);

    if (id === "historial") {
        cargarHistorial().catch(error => {
            mostrarMensaje(error.message, "error");
        });
    }
}

// FUNCIONES PARA TABLAS

function agregarCelda(fila, valor) {

    const celda = document.createElement("td");

    if (valor instanceof Node) {
        celda.appendChild(valor);
    } else {
        celda.textContent = valor ?? "—";
    }

    fila.appendChild(celda);
}

function agregarFila(tabla, valores) {

    const fila = document.createElement("tr");

    valores.forEach(valor => {
        agregarCelda(fila, valor);
    });

    tabla.appendChild(fila);
}

function tablaVacia(tabla, columnas, mensaje) {

    const fila = document.createElement("tr");
    const celda = document.createElement("td");

    celda.colSpan = columnas;
    celda.className = "sin-datos";
    celda.textContent = mensaje;

    fila.appendChild(celda);
    tabla.appendChild(fila);
}

// ESTADO DEL STOCK

function obtenerEstado(producto) {

    const stock = Number(producto.stock);
    const minimo = Number(producto.stockMinimo ?? 5);

    if (stock === 0) return "agotado";
    if (stock <= minimo) return "bajo";

    return "disponible";
}

function crearEstado(producto) {

    const estado = obtenerEstado(producto);
    const elemento = document.createElement("span");

    elemento.className = `estado estado-${estado}`;

    const nombres = {
        disponible: "Disponible",
        bajo: "Stock bajo",
        agotado: "Agotado"
    };

    elemento.textContent = nombres[estado];

    return elemento;
}

function formatoPrecio(valor) {

    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency: "PEN"
    }).format(Number(valor || 0));
}

function coincideBusqueda(producto, texto) {

    return [
        producto.id,
        producto.nombre,
        producto.categoria,
        producto.presentacion
    ].some(valor =>
        String(valor ?? "").toLowerCase().includes(texto)
    );
}

// RESUMEN GENERAL

async function cargarResumen() {

    const datos = await solicitar("/inventario/resumen");

    $("totalProductos").textContent = datos.totalProductos ?? 0;
    $("stockTotal").textContent = datos.stockTotal ?? 0;
    $("totalEntradas").textContent = datos.totalEntradas ?? 0;
    $("totalSalidas").textContent = datos.totalSalidas ?? 0;
    $("stockBajo").textContent = datos.stockBajo ?? 0;
    $("sinStock").textContent = datos.sinStock ?? 0;
}

// CARGAR PRODUCTOS DESDE NEON

async function cargarProductos() {

    const datos = await solicitar("/productos");

    if (!Array.isArray(datos)) {
        throw new Error("No se recibió una lista válida de productos.");
    }

    productos = datos.filter(producto =>
        producto.activo !== false
    );

    renderizarInicio();
    renderizarProductos();
    renderizarInventario();
    cargarSelectProductos();
}

// TABLA DE INICIO

function renderizarInicio() {

    const tabla = $("tablaInicio");

    tabla.replaceChildren();

    const lista = productos.slice(0, 10);

    if (!lista.length) {
        tablaVacia(tabla, 5, "No hay productos registrados.");
        return;
    }

    lista.forEach(producto => {

        agregarFila(tabla, [
            producto.nombre,
            producto.categoria,
            producto.stock,
            producto.unidadMedida,
            crearEstado(producto)
        ]);

    });
}

// GESTIÓN DE PRODUCTOS

function renderizarProductos() {

    const tabla = $("tablaProductos");

    const busqueda = $("buscarProducto")
        .value.toLowerCase().trim();

    tabla.replaceChildren();

    const lista = productos.filter(producto =>
        coincideBusqueda(producto, busqueda)
    );

    if (!lista.length) {
        tablaVacia(tabla, 7, "No se encontraron productos.");
        return;
    }

    lista.forEach(producto => {

        const acciones = document.createElement("div");

        acciones.className = "acciones";

        const editar = document.createElement("button");

        editar.className = "btn-editar";
        editar.textContent = "Editar";

        editar.addEventListener("click", () => {
            abrirModal(producto);
        });

        const eliminar = document.createElement("button");

        eliminar.className = "btn-eliminar";
        eliminar.textContent = "Eliminar";

        eliminar.addEventListener("click", () => {
            eliminarProducto(producto, eliminar);
        });

        acciones.append(editar, eliminar);

        agregarFila(tabla, [
            producto.id,
            producto.nombre,
            producto.categoria,
            producto.presentacion,
            formatoPrecio(producto.precio),
            producto.stock,
            acciones
        ]);

    });
}

// MODAL DE PRODUCTOS

function abrirModal(producto = null) {

    $("formProducto").reset();

    $("tituloModal").textContent = producto
        ? "Editar producto"
        : "Nuevo producto";

    $("productoId").value = producto?.id ?? "";
    $("nombreProducto").value = producto?.nombre ?? "";
    $("categoriaProducto").value = producto?.categoria ?? "";
    $("presentacionProducto").value = producto?.presentacion ?? "";
    $("unidadProducto").value = producto?.unidadMedida ?? "";
    $("precioProducto").value = producto?.precio ?? 0;
    $("minimoProducto").value = producto?.stockMinimo ?? 5;
    $("descripcionProducto").value = producto?.descripcion ?? "";

    $("modalProducto").hidden = false;

    $("nombreProducto").focus();
}

function cerrarModal() {
    $("modalProducto").hidden = true;
}

// REGISTRAR O EDITAR PRODUCTOS

async function guardarProducto(evento) {

    evento.preventDefault();

    const boton = evento.submitter;

    if (boton?.disabled) return;

    const id = $("productoId").value;

    const datos = {
        nombre: $("nombreProducto").value.trim(),
        categoria: $("categoriaProducto").value.trim(),
        presentacion: $("presentacionProducto").value.trim(),
        unidadMedida: $("unidadProducto").value.trim(),
        precio: Number($("precioProducto").value),
        stockMinimo: Number($("minimoProducto").value),
        descripcion: $("descripcionProducto").value.trim()
    };

    if (!datos.nombre || !datos.categoria || !datos.unidadMedida) {
        alert("Completa los campos obligatorios.");
        return;
    }

    if (!Number.isFinite(datos.precio) || datos.precio < 0 ||
        !Number.isInteger(datos.stockMinimo) || datos.stockMinimo < 0) {

        alert("Verifica el precio y el stock mínimo.");
        return;
    }

    if (boton) boton.disabled = true;

    try {

        await solicitar(
            id ? `/productos/${id}` : "/productos",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(datos)
            }
        );

        cerrarModal();

        mostrarMensaje(
            id
                ? "Producto actualizado correctamente."
                : "Producto registrado correctamente."
        );

        await actualizarDespuesDeGuardar();

    } catch (error) {

        alert(error.message);

    } finally {

        if (boton) boton.disabled = false;

    }
}

// ELIMINAR PRODUCTOS

async function eliminarProducto(producto, boton) {

    if (Number(producto.stock) > 0) {

        mostrarMensaje(
            "No puedes eliminar un producto que todavía tiene stock.",
            "error"
        );

        return;
    }

    if (!confirm(`¿Deseas eliminar "${producto.nombre}"?`)) {
        return;
    }

    boton.disabled = true;

    try {

        await solicitar(`/productos/${producto.id}`, {
            method: "DELETE"
        });

        mostrarMensaje("Producto eliminado correctamente.");

        await actualizarDespuesDeGuardar();

    } catch (error) {

        mostrarMensaje(error.message, "error");

    } finally {

        boton.disabled = false;

    }
}

// SELECTORES DE PRODUCTOS

function cargarSelectProductos() {

    ["productoEntrada", "productoSalida"].forEach(id => {

        const select = $(id);
        const anterior = select.value;

        select.replaceChildren();

        const opcionInicial = document.createElement("option");

        opcionInicial.value = "";
        opcionInicial.textContent = "Selecciona un producto";

        select.appendChild(opcionInicial);

        productos.forEach(producto => {

            const opcion = document.createElement("option");

            opcion.value = producto.id;

            opcion.textContent =
                `${producto.nombre} - ${producto.categoria || ""} ` +
                `(Stock: ${producto.stock})`;

            select.appendChild(opcion);

        });

        if (productos.some(p => String(p.id) === anterior)) {
            select.value = anterior;
        }

    });

    actualizarStockSeleccionado("Entrada");
    actualizarStockSeleccionado("Salida");
}

function actualizarStockSeleccionado(tipo) {

    const id = $("producto" + tipo).value;

    const producto = productos.find(
        p => String(p.id) === id
    );

    $("stock" + tipo).textContent = producto
        ? `Stock actual: ${producto.stock} ${producto.unidadMedida || ""}`
        : "Selecciona un producto.";

    if (tipo === "Salida") {

        $("cantidadSalida").max = producto
            ? producto.stock
            : 2147483647;

    }
}

// REGISTRAR ENTRADAS Y SALIDAS

async function registrarMovimiento(evento, tipo) {

    evento.preventDefault();

    const boton = evento.submitter;

    if (boton?.disabled) return;

    const sufijo = tipo === "ENTRADA"
        ? "Entrada"
        : "Salida";

    const productoId = Number(
        $("producto" + sufijo).value
    );

    const cantidad = Number(
        $("cantidad" + sufijo).value
    );

    const motivo = $("motivo" + sufijo).value.trim();

    const producto = productos.find(
        p => Number(p.id) === productoId
    );

    if (!producto ||
        !Number.isInteger(cantidad) ||
        cantidad <= 0 ||
        cantidad > 2147483647 ||
        !motivo) {

        mostrarMensaje(
            "Completa correctamente todos los campos.",
            "error"
        );

        return;
    }

    if (tipo === "SALIDA" &&
        cantidad > Number(producto.stock)) {

        mostrarMensaje(
            "Stock insuficiente para realizar esta salida.",
            "error"
        );

        return;
    }

    if (boton) boton.disabled = true;

    try {

        await solicitar("/movimientos", {

            method: "POST",

            body: JSON.stringify({
                productoId,
                tipo,
                cantidad,
                motivo
            })

        });

        evento.target.reset();

        mostrarMensaje(
            tipo === "ENTRADA"
                ? "Entrada registrada correctamente."
                : "Salida registrada correctamente."
        );

        await actualizarDespuesDeGuardar();

    } catch (error) {

        mostrarMensaje(error.message, "error");

    } finally {

        if (boton) boton.disabled = false;

    }
}

// INVENTARIO GENERAL

function renderizarInventario() {

    const tabla = $("tablaInventario");

    const busqueda = $("buscarInventario")
        .value.toLowerCase().trim();

    const filtro = $("filtroInventario").value;

    tabla.replaceChildren();

    const lista = productos.filter(producto => {

        const coincide = coincideBusqueda(producto, busqueda);

        const estadoCorrecto =
            filtro === "todos" ||
            obtenerEstado(producto) === filtro;

        return coincide && estadoCorrecto;

    });

    if (!lista.length) {

        tablaVacia(
            tabla,
            7,
            "No se encontraron productos."
        );

        return;
    }

    lista.forEach(producto => {

        agregarFila(tabla, [
            producto.id,
            producto.nombre,
            producto.categoria,
            producto.stock,
            producto.stockMinimo ?? 5,
            producto.unidadMedida,
            crearEstado(producto)
        ]);

    });
}

// HISTORIAL DE MOVIMIENTOS

async function cargarHistorial() {

    const datos = await solicitar("/movimientos");

    if (!Array.isArray(datos)) {
        throw new Error("No se recibió un historial válido.");
    }

    movimientos = datos;

    renderizarHistorial();
}

function formatoFecha(valor) {

    if (!valor) return "—";

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
        return String(valor);
    }

    return fecha.toLocaleString("es-PE", {
        timeZone: "America/Lima",
        dateStyle: "short",
        timeStyle: "short"
    });
}

function renderizarHistorial() {

    const tabla = $("tablaHistorial");

    const busqueda = $("buscarHistorial")
        .value.toLowerCase().trim();

    const filtro = $("filtroHistorial").value;

    tabla.replaceChildren();

    const lista = movimientos.filter(movimiento => {

        const texto = [
            movimiento.producto,
            movimiento.motivo,
            movimiento.usuario,
            movimiento.tipo
        ].join(" ").toLowerCase();

        return texto.includes(busqueda) &&
            (filtro === "todos" ||
             movimiento.tipo === filtro);

    });

    if (!lista.length) {

        tablaVacia(
            tabla,
            8,
            "No hay movimientos registrados."
        );

        return;
    }

    lista.forEach(movimiento => {

        const tipo = document.createElement("span");

        tipo.className = movimiento.tipo === "ENTRADA"
            ? "estado estado-disponible"
            : "estado estado-agotado";

        tipo.textContent = movimiento.tipo;

        agregarFila(tabla, [
            formatoFecha(movimiento.fecha),
            movimiento.producto,
            tipo,
            movimiento.cantidad,
            movimiento.stockAnterior,
            movimiento.stockActual,
            movimiento.motivo,
            movimiento.usuario
        ]);

    });
}

// ACTUALIZAR TODOS LOS DATOS

async function actualizarDashboard() {

    const resultados = await Promise.allSettled([
        cargarProductos(),
        cargarResumen(),
        cargarHistorial()
    ]);

    const errores = resultados.filter(
        resultado => resultado.status === "rejected"
    );

    if (errores.length) {

        throw new Error(
            errores.map(error =>
                error.reason?.message || "Error desconocido"
            ).join(" | ")
        );

    }
}

async function actualizarDespuesDeGuardar() {

    try {

        await actualizarDashboard();

    } catch (error) {

        mostrarMensaje(
            "Operación registrada, pero no se pudo actualizar la vista. " +
            "Recarga la página. " + error.message,
            "error"
        );

    }
}

// CONFIGURAR EVENTOS DEL DASHBOARD

function configurarEventos() {

    document.querySelectorAll(".menu-btn").forEach(boton => {

        boton.addEventListener("click", () => {
            mostrarSeccion(boton.dataset.seccion);
        });

    });

    document.querySelectorAll("[data-ir]").forEach(boton => {

        boton.addEventListener("click", () => {
            mostrarSeccion(boton.dataset.ir);
        });

    });

    $("abrirMenu").addEventListener("click", () => {
        $("sidebar").classList.toggle("abierta");
    });

    $("cerrarSesion").addEventListener("click", () => {

        if (confirm("¿Deseas cerrar sesión?")) {
            cerrarSesion();
        }

    });

    $("buscarProducto").addEventListener(
        "input",
        renderizarProductos
    );

    $("nuevoProducto").addEventListener("click", () => {
        abrirModal();
    });

    $("cerrarModal").addEventListener("click", cerrarModal);

    $("cancelarProducto").addEventListener("click", cerrarModal);

    $("modalProducto").addEventListener("click", evento => {

        if (evento.target === $("modalProducto")) {
            cerrarModal();
        }

    });

    $("formProducto").addEventListener(
        "submit",
        guardarProducto
    );

    $("productoEntrada").addEventListener("change", () => {
        actualizarStockSeleccionado("Entrada");
    });

    $("productoSalida").addEventListener("change", () => {
        actualizarStockSeleccionado("Salida");
    });

    $("formEntrada").addEventListener("submit", evento => {
        registrarMovimiento(evento, "ENTRADA");
    });

    $("formSalida").addEventListener("submit", evento => {
        registrarMovimiento(evento, "SALIDA");
    });

    $("buscarInventario").addEventListener(
        "input",
        renderizarInventario
    );

    $("filtroInventario").addEventListener(
        "change",
        renderizarInventario
    );

    $("buscarHistorial").addEventListener(
        "input",
        renderizarHistorial
    );

    $("filtroHistorial").addEventListener(
        "change",
        renderizarHistorial
    );

    document.addEventListener("keydown", evento => {

        if (evento.key === "Escape") {

            cerrarModal();

            $("sidebar").classList.remove("abierta");

        }

    });
}

// INICIAR DASHBOARD

async function iniciarDashboard() {

    if (!token ||
        !usuario ||
        usuario.rol !== "ADMINISTRADOR") {

        cerrarSesion();
        return;

    }

    $("nombreUsuario").textContent =
        usuario.nombres || "Administrador";

    try {

        configurarEventos();

        await actualizarDashboard();

    } catch (error) {

        console.error("Error del dashboard:", error);

        mostrarMensaje(
            "No se pudieron cargar los datos: " + error.message,
            "error"
        );

    }
}

// ESPERAR A QUE CARGUE EL HTML

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        iniciarDashboard
    );

} else {

    iniciarDashboard();

}
