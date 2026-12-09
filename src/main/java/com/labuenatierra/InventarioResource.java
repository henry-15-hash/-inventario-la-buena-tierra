package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;

@Path("/api/inventario")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class InventarioResource {

    @Inject
    EntityManager em;

    // RESUMEN DEL DASHBOARD
    @GET
    @Path("/resumen")
    @Transactional
    public Response resumen() {

        long totalProductos = Producto.count("activo = true");

        Long stockTotal = em.createQuery("""
                SELECT COALESCE(SUM(p.stock), 0)
                FROM Producto p
                WHERE p.activo = true
                """, Long.class)
                .getSingleResult();

        long totalEntradas = Movimiento.count(
                "tipo", "ENTRADA"
        );

        long totalSalidas = Movimiento.count(
                "tipo", "SALIDA"
        );

        long stockBajo = Producto.count(
                "activo = true AND stock <= stockMinimo"
        );

        long sinStock = Producto.count(
                "activo = true AND stock = 0"
        );

        return Response.ok(Map.of(
                "totalProductos", totalProductos,
                "stockTotal", stockTotal,
                "totalEntradas", totalEntradas,
                "totalSalidas", totalSalidas,
                "stockBajo", stockBajo,
                "sinStock", sinStock
        )).build();
    }

    // CONSULTAR INVENTARIO GENERAL
    @GET
    public Response inventario() {

        return Response.ok(
                Producto.list("activo = true ORDER BY nombre")
        ).build();
    }

    // PRODUCTOS CON STOCK BAJO
    @GET
    @Path("/stock-bajo")
    public Response stockBajo() {

        return Response.ok(
                Producto.list("""
                        activo = true
                        AND stock <= stockMinimo
                        ORDER BY stock ASC, nombre ASC
                        """)
        ).build();
    }

    // PRODUCTOS AGOTADOS
    @GET
    @Path("/agotados")
    public Response agotados() {

        return Response.ok(
                Producto.list("""
                        activo = true
                        AND stock = 0
                        ORDER BY nombre
                        """)
        ).build();
    }
}