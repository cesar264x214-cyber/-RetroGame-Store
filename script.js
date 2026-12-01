const supabaseUrl = "https://tayredbzecrpkofierkg.supabase.co";
const supabaseKey = "sb_publishable_kc0CGgH3n9bGwqzXPFMuqA_u0NgGjhO";

const cliente = supabase.createClient(supabaseUrl, supabaseKey);

let productos = [];
let ventas = [];
let detalles = [];

document.getElementById("formLogin").addEventListener("submit", async function(e) {
    e.preventDefault();

    let correo = document.getElementById("correo").value;
    let contrasena = document.getElementById("contrasena").value;

    const { error } = await cliente.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        document.getElementById("mensajeLogin").textContent = error.message;
        return;
    }

    this.reset();
    document.getElementById("mensajeLogin").textContent = "";
    iniciarSistema();
});

async function revisarSesion() {
    const { data } = await cliente.auth.getSession();

    if (data.session) {
        iniciarSistema();
    }
}

async function iniciarSistema() {
    document.getElementById("login").hidden = true;
    document.getElementById("sistema").hidden = false;

    mostrarSeccion("inicio");

    await cargarProductos();
    await cargarVentas();
}

async function cerrarSesion() {
    const { error } = await cliente.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    productos = [];
    ventas = [];
    detalles = [];

    document.getElementById("sistema").hidden = true;
    document.getElementById("login").hidden = false;
    document.getElementById("formProducto").reset();
    document.getElementById("productoId").value = "";
    document.getElementById("botonGuardar").textContent = "Agregar videojuego";
}

function mostrarSeccion(nombre) {
    let secciones = document.querySelectorAll(".seccion");

    secciones.forEach(function(seccion) {
        seccion.classList.remove("activa");
    });

    document.getElementById(nombre).classList.add("activa");
}

async function cargarProductos() {
    const { data, error } = await cliente
        .from("Videojuegos")
        .select("*")
        .order("id");

    if (error) {
        alert("Error al cargar videojuegos: " + error.message);
        return;
    }

    productos = data;
    mostrarProductos();
}

function agregarCelda(fila, contenido) {
    let celda = document.createElement("td");
    celda.textContent = contenido;
    fila.appendChild(celda);
}

function mostrarProductos(lista = productos) {
    let tabla = document.getElementById("tablaProductos");

    tabla.innerHTML = "";

    lista.forEach(function(producto) {
        let fila = document.createElement("tr");

        agregarCelda(fila, producto.nombre);
        agregarCelda(fila, producto.plataforma);
        agregarCelda(fila, "$" + Number(producto.precio).toFixed(2));
        agregarCelda(fila, producto.stock);

        let celda = document.createElement("td");
        let acciones = document.createElement("div");

        acciones.className = "acciones";

        let editar = document.createElement("button");
        editar.className = "btn-editar";
        editar.textContent = "Editar";
        editar.onclick = function() {
            editarProducto(producto.id);
        };

        let eliminar = document.createElement("button");
        eliminar.className = "btn-eliminar";
        eliminar.textContent = "Eliminar";
        eliminar.onclick = function() {
            eliminarProducto(producto.id);
        };

        acciones.appendChild(editar);
        acciones.appendChild(eliminar);
        celda.appendChild(acciones);
        fila.appendChild(celda);
        tabla.appendChild(fila);
    });

    actualizarEstadisticas();
    mostrarOpcionesVenta();
}

document.getElementById("formProducto").addEventListener("submit", async function(e) {
    e.preventDefault();

    let id = document.getElementById("productoId").value;
    let nombre = document.getElementById("nombre").value.trim();
    let plataforma = document.getElementById("plataforma").value;
    let categoria = document.getElementById("categoria").value;
    let precio = Number(document.getElementById("precio").value);
    let stock = Number(document.getElementById("stock").value);
    let descripcion = document.getElementById("descripcion").value.trim();

    if (nombre === "" || plataforma === "" || categoria === "" ||
        !Number.isFinite(precio) || precio <= 0 ||
        stock < 0 || !Number.isInteger(stock)) {
        alert("Revisa los datos del videojuego.");
        return;
    }

    let producto = {
        nombre: nombre,
        plataforma: plataforma,
        categoria: categoria,
        precio: precio,
        stock: stock,
        descripcion: descripcion
    };

    let resultado;
    let boton = document.getElementById("botonGuardar");

    boton.disabled = true;

    try {
        if (id === "") {
            resultado = await cliente
                .from("Videojuegos")
                .insert(producto);
        } else {
            resultado = await cliente
                .from("Videojuegos")
                .update(producto)
                .eq("id", id);
        }

        if (resultado.error) {
            alert(resultado.error.message);
            return;
        }

        alert(id === "" ?
            "Videojuego agregado correctamente." :
            "Videojuego actualizado correctamente.");

        this.reset();

        document.getElementById("productoId").value = "";
        boton.textContent = "Agregar videojuego";

        await cargarProductos();
    } finally {
        boton.disabled = false;
    }
});

function editarProducto(id) {
    let producto = productos.find(function(p) {
        return p.id === id;
    });

    if (!producto) {
        return;
    }

    document.getElementById("productoId").value = producto.id;
    document.getElementById("nombre").value = producto.nombre;
    document.getElementById("plataforma").value = producto.plataforma;
    document.getElementById("categoria").value = producto.categoria;
    document.getElementById("precio").value = producto.precio;
    document.getElementById("stock").value = producto.stock;
    document.getElementById("descripcion").value = producto.descripcion || "";

    document.getElementById("botonGuardar").textContent = "Guardar cambios";

    window.scrollTo(0, 0);
}

async function eliminarProducto(id) {
    let confirmar = confirm("¿Seguro que quieres eliminar este videojuego?");

    if (!confirmar) {
        return;
    }

    const { error } = await cliente
        .from("Videojuegos")
        .delete()
        .eq("id", id);

    if (error) {
        if (error.code === "23503") {
            alert("No puedes eliminar un videojuego que tiene ventas registradas.");
        } else {
            alert(error.message);
        }

        return;
    }

    await cargarProductos();

    alert("Videojuego eliminado correctamente.");
}

document.getElementById("buscar").addEventListener("input", function() {
    let texto = this.value.toLowerCase();

    let resultado = productos.filter(function(producto) {
        return producto.nombre.toLowerCase().includes(texto) ||
               producto.plataforma.toLowerCase().includes(texto);
    });

    mostrarProductos(resultado);
});

function mostrarOpcionesVenta() {
    let select = document.getElementById("videojuegoVenta");

    select.innerHTML = '<option value="">Selecciona un videojuego</option>';

    productos.forEach(function(producto) {
        if (producto.stock > 0) {
            let opcion = document.createElement("option");

            opcion.value = producto.id;
            opcion.textContent = producto.nombre + " - Stock: " + producto.stock;

            select.appendChild(opcion);
        }
    });
}

document.getElementById("formVenta").addEventListener("submit", async function(e) {
    e.preventDefault();

    let id = Number(document.getElementById("videojuegoVenta").value);
    let cantidad = Number(document.getElementById("cantidadVenta").value);

    let producto = productos.find(function(p) {
        return p.id === id;
    });

    if (!producto || cantidad <= 0 || !Number.isInteger(cantidad)) {
        alert("Selecciona un videojuego y una cantidad válida.");
        return;
    }

    if (cantidad > producto.stock) {
        alert("No hay suficientes videojuegos en existencia.");
        return;
    }

    let boton = this.querySelector("button");
    boton.disabled = true;

    try {
        const { error } = await cliente.rpc("registrar_venta", {
            p_videojuego_id: id,
            p_cantidad: cantidad
        });

        if (error) {
            alert("Error al registrar venta: " + error.message);
            return;
        }

        this.reset();

        await cargarProductos();
        await cargarVentas();

        alert("Venta registrada correctamente.");
    } finally {
        boton.disabled = false;
    }
});

async function cargarVentas() {
    const resultadoVentas = await cliente
        .from("ventas")
        .select("*")
        .order("id", { ascending: false });

    const resultadoDetalles = await cliente
        .from("detalle_ventas")
        .select("*")
        .order("id", { ascending: false });

    if (resultadoVentas.error || resultadoDetalles.error) {
        alert("Error al cargar el historial de ventas.");
        return;
    }

    ventas = resultadoVentas.data;
    detalles = resultadoDetalles.data;

    mostrarHistorial();
}

function mostrarHistorial() {
    let tabla = document.getElementById("tablaVentas");

    tabla.innerHTML = "";

    detalles.forEach(function(detalle) {
        let producto = productos.find(function(p) {
            return p.id === detalle.videojuego_id;
        });

        let venta = ventas.find(function(v) {
            return v.id === detalle.venta_id;
        });

        let fila = document.createElement("tr");

        agregarCelda(fila, producto ? producto.nombre : "Videojuego no disponible");
        agregarCelda(fila, detalle.cantidad);
        agregarCelda(fila, "$" + Number(detalle.subtotal).toFixed(2));
        agregarCelda(fila, venta ? new Date(venta.fecha).toLocaleString() : "");

        tabla.appendChild(fila);
    });

    actualizarEstadisticas();
}

function actualizarEstadisticas() {
    let totalStock = 0;
    let dinero = 0;

    productos.forEach(function(producto) {
        totalStock += Number(producto.stock);
    });

    ventas.forEach(function(venta) {
        dinero += Number(venta.total);
    });

    document.getElementById("totalProductos").textContent = productos.length;
    document.getElementById("totalStock").textContent = totalStock;
    document.getElementById("totalVentas").textContent = ventas.length;
    document.getElementById("dineroVendido").textContent = "$" + dinero.toFixed(2);
}

revisarSesion();