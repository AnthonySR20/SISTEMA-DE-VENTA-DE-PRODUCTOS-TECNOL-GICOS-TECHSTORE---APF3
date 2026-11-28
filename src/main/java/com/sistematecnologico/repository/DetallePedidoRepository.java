package com.sistematecnologico.repository;

import com.sistematecnologico.dto.reporte.VentaDetalleReporte;
import com.sistematecnologico.entity.DetallePedido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DetallePedidoRepository extends JpaRepository<DetallePedido, Long> {

    @Query("""
            SELECT new com.sistematecnologico.dto.reporte.VentaDetalleReporte(
                       dp.pedido.id, pr.id, pr.nombre, c.nombre,
                       dp.cantidad, dp.subtotal, dp.pedido.descuento)
            FROM DetallePedido dp
            JOIN dp.pedido pe
            JOIN dp.producto pr
            JOIN pr.categoria c
            WHERE pe.estadoPago = com.sistematecnologico.entity.EstadoPago.PAGADO
            """)
    List<VentaDetalleReporte> detallesParaReportes();

    boolean existsByProductoId(Long productoId);
}
