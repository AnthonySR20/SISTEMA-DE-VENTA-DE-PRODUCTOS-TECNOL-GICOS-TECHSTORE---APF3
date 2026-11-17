package com.sistematecnologico.repository;

import com.sistematecnologico.entity.EstadoPago;
import com.sistematecnologico.entity.EstadoPedido;
import com.sistematecnologico.entity.Pedido;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    List<Pedido> findByUsuarioIdOrderByFechaDesc(Long usuarioId);

    long countByEstado(EstadoPedido estado);

    long countByEstadoPago(EstadoPago estadoPago);

    @Query("SELECT p FROM Pedido p WHERE p.usuario.id = :usuarioId ORDER BY p.fecha DESC")
    List<Pedido> historialPorUsuario(@Param("usuarioId") Long usuarioId);

    @Query("SELECT p FROM Pedido p WHERE p.estado = :estado "
            + "AND p.fecha BETWEEN :desde AND :hasta ORDER BY p.fecha DESC")
    List<Pedido> porEstadoYRangoFechas(@Param("estado") EstadoPedido estado,
                                       @Param("desde") LocalDateTime desde,
                                       @Param("hasta") LocalDateTime hasta);

    @Query("""
            SELECT p FROM Pedido p
            WHERE (:estado IS NULL OR p.estado = :estado)
              AND (:usuarioId IS NULL OR p.usuario.id = :usuarioId)
              AND p.fecha >= COALESCE(:desde, p.fecha)
              AND p.fecha <= COALESCE(:hasta, p.fecha)
            ORDER BY p.fecha DESC
            """)
    Page<Pedido> buscarAdmin(@Param("estado") EstadoPedido estado,
                             @Param("usuarioId") Long usuarioId,
                             @Param("desde") LocalDateTime desde,
                             @Param("hasta") LocalDateTime hasta,
                             Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.total), 0) FROM Pedido p WHERE p.estadoPago = com.sistematecnologico.entity.EstadoPago.PAGADO")
    BigDecimal totalVentas();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Pedido p WHERE p.id = :id")
    Optional<Pedido> findByIdForUpdate(@Param("id") Long id);
}
