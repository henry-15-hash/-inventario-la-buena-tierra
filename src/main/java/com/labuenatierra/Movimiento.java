package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "movimientos")
public class Movimiento extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    public Producto producto;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    public Usuario usuario;

    @Column(nullable = false, length = 10)
    public String tipo;

    @Column(nullable = false)
    public Integer cantidad;

    @Column(name = "stock_anterior", nullable = false)
    public Integer stockAnterior;

    @Column(name = "stock_actual", nullable = false)
    public Integer stockActual;

    @Column(nullable = false, columnDefinition = "TEXT")
    public String motivo;

    @Column(nullable = false)
    public OffsetDateTime fecha = OffsetDateTime.now();
}