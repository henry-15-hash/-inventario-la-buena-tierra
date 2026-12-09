package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.math.BigDecimal;
import java.util.Map;

@Path("/api/productos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class ProductoResource {

    // LISTAR PRODUCTOS
    @GET
    public Response listar() {
        return Response.ok(
                Producto.list("activo = true ORDER BY nombre")
        ).build();
    }

    // BUSCAR PRODUCTO POR ID
    @GET
    @Path("/{id}")
    public Response buscar(@PathParam("id") Long id) {

        Producto producto = Producto.findById(id);

        if (producto == null || !producto.activo) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Producto no encontrado"
                    )).build();
        }

        return Response.ok(producto).build();
    }

    // REGISTRAR PRODUCTO
    @POST
    @Transactional
    public Response registrar(Producto datos) {

        if (!datosValidos(datos)) {
            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Datos del producto incorrectos"
                    )).build();
        }

        Producto producto = new Producto();

        producto.nombre = datos.nombre.trim();
        producto.categoria = datos.categoria;
        producto.presentacion = datos.presentacion;
        producto.descripcion = datos.descripcion;
        producto.unidadMedida = datos.unidadMedida;
        producto.precio = datos.precio;
        producto.stockMinimo = datos.stockMinimo;
        producto.stock = 0;
        producto.activo = true;

        producto.persist();

        return Response.status(201)
                .entity(producto).build();
    }

    // ACTUALIZAR PRODUCTO
    @PUT
    @Path("/{id}")
    @Transactional
    public Response actualizar(
            @PathParam("id") Long id,
            Producto datos) {

        Producto producto = Producto.findById(
                id, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE
        );

        if (producto == null || !producto.activo) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Producto no encontrado"
                    )).build();
        }

        if (!datosValidos(datos)) {
            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Datos del producto incorrectos"
                    )).build();
        }

        producto.nombre = datos.nombre.trim();
        producto.categoria = datos.categoria;
        producto.presentacion = datos.presentacion;
        producto.descripcion = datos.descripcion;
        producto.unidadMedida = datos.unidadMedida;
        producto.precio = datos.precio;
        producto.stockMinimo = datos.stockMinimo;

        return Response.ok(producto).build();
    }

    // DESACTIVAR PRODUCTO
    @DELETE
    @Path("/{id}")
    @Transactional
    public Response eliminar(@PathParam("id") Long id) {

        Producto producto = Producto.findById(
                id, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE
        );

        if (producto == null || !producto.activo) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Producto no encontrado"
                    )).build();
        }

        if (producto.stock > 0) {
            return Response.status(409)
                    .entity(Map.of(
                            "mensaje", "El producto todavía tiene stock"
                    )).build();
        }

        producto.activo = false;

        return Response.ok(Map.of(
                "mensaje", "Producto desactivado correctamente"
        )).build();
    }

    // VALIDAR DATOS
    private boolean datosValidos(Producto datos) {

        return datos != null
                && datos.nombre != null
                && !datos.nombre.isBlank()
                && datos.nombre.trim().length() <= 200
                && longitudValida(datos.categoria, 150)
                && longitudValida(datos.presentacion, 150)
                && longitudValida(datos.unidadMedida, 100)
                && datos.precio != null
                && datos.precio.compareTo(BigDecimal.ZERO) >= 0
                && datos.precio.compareTo(
                new BigDecimal("9999999999.99")) <= 0
                && datos.precio.stripTrailingZeros().scale() <= 2
                && datos.stockMinimo != null
                && datos.stockMinimo >= 0;
    }

    private boolean longitudValida(String valor, int maximo) {
        return valor == null || valor.length() <= maximo;
    }
}
