package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "productos")
public class Producto extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 200)
    public String nombre;

    @Column(length = 150)
    public String categoria;

    @Column(length = 150)
    public String presentacion;

    @Column(columnDefinition = "TEXT")
    public String descripcion;

    @Column(name = "unidad_medida", length = 100)
    public String unidadMedida;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal precio = BigDecimal.ZERO;

    @Column(nullable = false)
    public Integer stock = 0;

    @Column(name = "stock_minimo", nullable = false)
    public Integer stockMinimo = 5;

    @Column(nullable = false)
    public Boolean activo = true;

    @Column(name = "fecha_registro")
    public OffsetDateTime fechaRegistro = OffsetDateTime.now();
}