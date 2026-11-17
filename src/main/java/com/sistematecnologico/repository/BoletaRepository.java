package com.sistematecnologico.repository;

import com.sistematecnologico.entity.Boleta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BoletaRepository extends JpaRepository<Boleta, Long> {
    Optional<Boleta> findByPedidoId(Long pedidoId);
    boolean existsByPedidoId(Long pedidoId);
    Optional<Boleta> findByNumeroBoleta(String numeroBoleta);
}
