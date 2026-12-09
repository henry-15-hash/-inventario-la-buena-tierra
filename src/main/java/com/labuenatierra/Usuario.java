package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.OffsetDateTime;

@Entity
@Table(name = "usuarios")
public class Usuario extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 150)
    public String nombres;

    @Column(nullable = false, unique = true, length = 150)
    public String correo;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false)
    public String passwordHash;

    @Column(nullable = false, length = 30)
    public String rol;

    @Column(nullable = false)
    public Boolean activo;

    @Column(name = "fecha_registro")
    public OffsetDateTime fechaRegistro;
}