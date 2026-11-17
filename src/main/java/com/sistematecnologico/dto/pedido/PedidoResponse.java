package com.sistematecnologico.dto.pedido;

import com.sistematecnologico.entity.EstadoPago;
import com.sistematecnologico.entity.EstadoPedido;
import com.sistematecnologico.entity.MetodoPago;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PedidoResponse(
        Long id,
        Long usuarioId,
        String cliente,
        String clienteEmail,
        LocalDateTime fecha,
        EstadoPedido estado,
        EstadoPago estadoPago,
        MetodoPago metodoPago,
        LocalDateTime fechaPago,
        LocalDateTime fechaEntrega,
        String numeroBoleta,
        BigDecimal subtotal,
        BigDecimal descuento,
        BigDecimal total,
        List<DetallePedidoResponse> detalles
) {
}
