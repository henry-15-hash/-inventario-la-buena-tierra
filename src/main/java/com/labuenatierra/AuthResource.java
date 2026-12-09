package com.labuenatierra;

import io.smallrye.jwt.build.Jwt;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Path("/api/auth")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {

    @Inject
    EntityManager em;

    public record LoginRequest(
            String correo,
            String password
    ) {}

    @POST
    @Path("/login")
    public Response login(LoginRequest datos) {

        if (datos == null ||
                datos.correo() == null ||
                datos.password() == null ||
                datos.correo().isBlank() ||
                datos.password().isBlank()) {

            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Complete todos los campos"
                    )).build();
        }

        List<Object[]> resultados = em.createNativeQuery("""
                SELECT id, nombres, correo, rol
                FROM usuarios
                WHERE LOWER(correo) = LOWER(:correo)
                AND password_hash = crypt(:password, password_hash)
                AND activo = TRUE
                AND rol = 'ADMINISTRADOR'
                """, Object[].class)
                .setParameter("correo", datos.correo().trim())
                .setParameter("password", datos.password())
                .getResultList();

        if (resultados.size() != 1) {
            return Response.status(401)
                    .entity(Map.of(
                            "mensaje", "Credenciales incorrectas"
                    )).build();
        }

        Object[] usuario = resultados.getFirst();

        String token = Jwt.issuer("inventario-la-buena-tierra")
                .subject(usuario[0].toString())
                .upn(usuario[2].toString())
                .groups(Set.of(usuario[3].toString()))
                .expiresIn(28800)
                .sign();

        return Response.ok(Map.of(
                "mensaje", "Inicio de sesión exitoso",
                "token", token,
                "usuario", Map.of(
                        "id", usuario[0],
                        "nombres", usuario[1],
                        "correo", usuario[2],
                        "rol", usuario[3]
                )
        )).build();
    }
}