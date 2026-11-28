package com.sistematecnologico.service;

import com.sistematecnologico.dto.reporte.ProductoStockBajo;
import com.sistematecnologico.dto.reporte.ResumenReporte;
import com.sistematecnologico.dto.reporte.TopProducto;
import com.sistematecnologico.dto.reporte.VentaDetalleReporte;
import com.sistematecnologico.dto.reporte.VentasPorCategoria;
import com.sistematecnologico.entity.EstadoPago;
import com.sistematecnologico.entity.EstadoPedido;
import com.sistematecnologico.repository.DetallePedidoRepository;
import com.sistematecnologico.repository.PedidoRepository;
import com.sistematecnologico.repository.ProductoRepository;
import com.sistematecnologico.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReporteService {

    private final PedidoRepository pedidoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final DetallePedidoRepository detallePedidoRepository;

    public ReporteService(PedidoRepository pedidoRepository,
                          UsuarioRepository usuarioRepository,
                          ProductoRepository productoRepository,
                          DetallePedidoRepository detallePedidoRepository) {
        this.pedidoRepository = pedidoRepository;
        this.usuarioRepository = usuarioRepository;
        this.productoRepository = productoRepository;
        this.detallePedidoRepository = detallePedidoRepository;
    }

    @Transactional(readOnly = true)
    public ResumenReporte resumen() {
        BigDecimal totalVentas = pedidoRepository.totalVentas();
        if (totalVentas == null) {
            totalVentas = BigDecimal.ZERO;
        }
        return new ResumenReporte(
                totalVentas,
                pedidoRepository.count(),
                pedidoRepository.countByEstado(EstadoPedido.PENDIENTE),
                pedidoRepository.countByEstadoPago(EstadoPago.PAGADO),
                pedidoRepository.countByEstado(EstadoPedido.CANCELADO),
                usuarioRepository.count(),
                productoRepository.count());
    }

    @Transactional(readOnly = true)
    public List<TopProducto> topProductos(int limite) {
        int size = limite <= 0 ? 5 : Math.min(limite, 50);
        return agrupar().productos().stream()
                .sorted(Comparator.comparing(Acumulado::total).reversed()
                        .thenComparing(Acumulado::nombre))
                .limit(size)
                .map(a -> new TopProducto(a.id(), a.nombre(), a.cantidad(), a.total()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VentasPorCategoria> ventasPorCategoria() {
        return agrupar().categorias().stream()
                .sorted(Comparator.comparing(Acumulado::total).reversed()
                        .thenComparing(Acumulado::nombre))
                .map(a -> new VentasPorCategoria(a.nombre(), a.cantidad(), a.total()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductoStockBajo> stockBajo(int umbral) {
        return productoRepository.productosStockBajo(umbral).stream()
                .map(p -> new ProductoStockBajo(p.getId(), p.getNombre(), p.getStock()))
                .toList();
    }

    private Agrupado agrupar() {
        List<VentaDetalleReporte> filas = detallePedidoRepository.detallesParaReportes();
        Map<Long, BigDecimal> brutosPorPedido = new HashMap<>();
        for (VentaDetalleReporte fila : filas) {
            brutosPorPedido.merge(fila.pedidoId(), nuloACero(fila.subtotal()), BigDecimal::add);
        }

        Map<Long, Acumulado> productos = new HashMap<>();
        Map<String, Acumulado> categorias = new HashMap<>();
        for (VentaDetalleReporte fila : filas) {
            BigDecimal brutoPedido = brutosPorPedido.getOrDefault(fila.pedidoId(), BigDecimal.ZERO);
            BigDecimal neto = totalNeto(fila, brutoPedido);
            long cantidad = fila.cantidad() != null ? fila.cantidad() : 0L;

            productos.merge(fila.productoId(),
                    new Acumulado(fila.productoId(), fila.productoNombre(), cantidad, neto),
                    (a, b) -> sumar(a, b));
            categorias.merge(fila.categoriaNombre(),
                    new Acumulado(null, fila.categoriaNombre(), cantidad, neto),
                    (a, b) -> sumar(a, b));
        }
        return new Agrupado(new ArrayList<>(productos.values()), new ArrayList<>(categorias.values()));
    }

    private BigDecimal totalNeto(VentaDetalleReporte fila, BigDecimal brutoPedido) {
        BigDecimal subtotal = nuloACero(fila.subtotal());
        BigDecimal descuento = nuloACero(fila.descuento());
        if (descuento.signum() == 0 || brutoPedido.signum() == 0) {
            return subtotal;
        }
        return subtotal.subtract(
                descuento.multiply(subtotal).divide(brutoPedido, 2, RoundingMode.HALF_UP));
    }

    private BigDecimal nuloACero(BigDecimal valor) {
        return valor != null ? valor : BigDecimal.ZERO;
    }

    private Acumulado sumar(Acumulado a, Acumulado b) {
        return new Acumulado(a.id(), a.nombre(), a.cantidad() + b.cantidad(), a.total().add(b.total()));
    }

    private record Agrupado(List<Acumulado> productos, List<Acumulado> categorias) {}

    private record Acumulado(Long id, String nombre, long cantidad, BigDecimal total) {}
}
