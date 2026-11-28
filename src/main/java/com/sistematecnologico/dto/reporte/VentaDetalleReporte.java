package com.sistematecnologico.dto.reporte;

import java.math.BigDecimal;

public record VentaDetalleReporte(
        Long pedidoId,
        Long productoId,
        String productoNombre,
        String categoriaNombre,
        Integer cantidad,
        BigDecimal subtotal,
        BigDecimal descuento
) {
}
