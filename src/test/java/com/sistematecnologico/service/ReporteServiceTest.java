package com.sistematecnologico.service;

import com.sistematecnologico.dto.reporte.VentaDetalleReporte;
import com.sistematecnologico.repository.DetallePedidoRepository;
import com.sistematecnologico.repository.PedidoRepository;
import com.sistematecnologico.repository.ProductoRepository;
import com.sistematecnologico.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReporteServiceTest {

    @Mock private PedidoRepository pedidoRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private ProductoRepository productoRepository;
    @Mock private DetallePedidoRepository detallePedidoRepository;

    @InjectMocks private ReporteService reporteService;

    @Test
    void reportesProrrateanElDescuentoDelPedido() {
        when(detallePedidoRepository.detallesParaReportes()).thenReturn(List.of(
                new VentaDetalleReporte(1L, 10L, "Laptop", "Tecnologia", 3,
                        new BigDecimal("300.00"), new BigDecimal("80.00")),
                new VentaDetalleReporte(1L, 11L, "Mouse", "Accesorios", 1,
                        new BigDecimal("100.00"), new BigDecimal("80.00"))));

        var productos = reporteService.topProductos(5);
        var categorias = reporteService.ventasPorCategoria();
        BigDecimal totalProductos = productos.stream()
                .map(p -> p.totalVendido())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCategorias = categorias.stream()
                .map(c -> c.totalVendido())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(new BigDecimal("240.00"), productos.get(0).totalVendido());
        assertEquals(new BigDecimal("80.00"), productos.get(1).totalVendido());
        assertEquals(new BigDecimal("320.00"), totalProductos);
        assertEquals(new BigDecimal("320.00"), totalCategorias);
    }
}
