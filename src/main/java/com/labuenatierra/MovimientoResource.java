package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.util.Map;
import java.util.Locale;

@Path("/api/movimientos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class MovimientoResource {

    @Inject
    JsonWebToken jwt;

    public record MovimientoRequest(
            Long productoId,
            String tipo,
            Integer cantidad,
            String motivo
    ) {}

    // REGISTRAR ENTRADA O SALIDA
    @POST
    @Transactional
    public Response registrar(MovimientoRequest datos) {

        if (datos == null
                || datos.productoId() == null
                || datos.tipo() == null
                || datos.cantidad() == null
                || datos.cantidad() <= 0
                || datos.motivo() == null
                || datos.motivo().isBlank()) {

            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Complete correctamente los campos"
                    )).build();
        }

        String tipo = datos.tipo().trim()
                .toUpperCase(Locale.ROOT);

        if (!tipo.equals("ENTRADA") && !tipo.equals("SALIDA")) {
            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Tipo de movimiento incorrecto"
                    )).build();
        }

        Long usuarioId;

        try {
            usuarioId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            return Response.status(401)
                    .entity(Map.of(
                            "mensaje", "Sesion invalida"
                    )).build();
        }

        Usuario usuario = Usuario.findById(usuarioId);

        if (usuario == null
                || !Boolean.TRUE.equals(usuario.activo)
                || !"ADMINISTRADOR".equals(usuario.rol)) {

            return Response.status(403)
                    .entity(Map.of(
                            "mensaje", "Usuario no autorizado"
                    )).build();
        }

        Producto producto = Producto.findById(
                datos.productoId(),
                LockModeType.PESSIMISTIC_WRITE
        );

        if (producto == null || !producto.activo) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Producto no encontrado"
                    )).build();
        }

        int stockAnterior = producto.stock;
        long nuevoStock;

        if (tipo.equals("ENTRADA")) {
            nuevoStock = (long) stockAnterior + datos.cantidad();
        } else {
            nuevoStock = (long) stockAnterior - datos.cantidad();
        }

        if (nuevoStock < 0) {
            return Response.status(409)
                    .entity(Map.of(
                            "mensaje", "Stock insuficiente",
                            "stockDisponible", stockAnterior
                    )).build();
        }

        if (nuevoStock > Integer.MAX_VALUE) {
            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Cantidad superior al limite permitido"
                    )).build();
        }

        int stockActual = (int) nuevoStock;

        producto.stock = stockActual;

        Movimiento movimiento = new Movimiento();

        movimiento.producto = producto;
        movimiento.usuario = usuario;
        movimiento.tipo = tipo;
        movimiento.cantidad = datos.cantidad();
        movimiento.stockAnterior = stockAnterior;
        movimiento.stockActual = stockActual;
        movimiento.motivo = datos.motivo().trim();

        movimiento.persistAndFlush();

        return Response.status(201)
                .entity(Map.of(
                        "mensaje", "Movimiento registrado correctamente",
                        "id", movimiento.id,
                        "producto", producto.nombre,
                        "tipo", tipo,
                        "cantidad", datos.cantidad(),
                        "stockAnterior", stockAnterior,
                        "stockActual", stockActual
                )).build();
    }

    // CONSULTAR HISTORIAL
    @GET
    @Transactional
    public Response historial() {

        var movimientos = Movimiento
                .<Movimiento>list("ORDER BY fecha DESC, id DESC")
                .stream()
                .map(m -> Map.of(
                        "id", m.id,
                        "productoId", m.producto.id,
                        "producto", m.producto.nombre,
                        "usuario", m.usuario.nombres,
                        "tipo", m.tipo,
                        "cantidad", m.cantidad,
                        "stockAnterior", m.stockAnterior,
                        "stockActual", m.stockActual,
                        "motivo", m.motivo,
                        "fecha", m.fecha
                ))
                .toList();

        return Response.ok(movimientos).build();
    }
}