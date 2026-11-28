package com.sistematecnologico.service;

import com.sistematecnologico.dto.common.PageResponse;
import com.sistematecnologico.dto.pedido.DetallePedidoResponse;
import com.sistematecnologico.dto.pedido.PedidoItemRequest;
import com.sistematecnologico.dto.pedido.PedidoRequest;
import com.sistematecnologico.dto.pedido.PedidoResponse;
import com.sistematecnologico.entity.*;
import com.sistematecnologico.exception.RecursoNoEncontradoException;
import com.sistematecnologico.exception.ReglaNegocioException;
import com.sistematecnologico.repository.PedidoRepository;
import com.sistematecnologico.repository.ProductoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class PedidoService {

    private static final List<EstadoPedido> FLUJO = List.of(
            EstadoPedido.PENDIENTE,
            EstadoPedido.ACEPTADO,
            EstadoPedido.EN_PREPARACION,
            EstadoPedido.LISTO_PARA_RECOGER
    );

    private static final Set<MetodoPago> METODOS_PERMITIDOS = EnumSet.of(
            MetodoPago.YAPE, MetodoPago.PLIN, MetodoPago.TARJETA, MetodoPago.TRANSFERENCIA
    );

    private final PedidoRepository pedidoRepository;
    private final ProductoRepository productoRepository;
    private final UsuarioService usuarioService;
    private final InventarioService inventarioService;
    private final BoletaService boletaService;
    private final BigDecimal porcentajePromocion;

    public PedidoService(PedidoRepository pedidoRepository,
                         ProductoRepository productoRepository,
                         UsuarioService usuarioService,
                         InventarioService inventarioService,
                         BoletaService boletaService,
                         @Value("${app.promocion.porcentaje:20}") BigDecimal porcentajePromocion) {
        this.pedidoRepository = pedidoRepository;
        this.productoRepository = productoRepository;
        this.usuarioService = usuarioService;
        this.inventarioService = inventarioService;
        this.boletaService = boletaService;
        this.porcentajePromocion = porcentajePromocion != null
                ? porcentajePromocion
                : BigDecimal.valueOf(20);
    }

    @Transactional
    public PedidoResponse crear(String email, PedidoRequest request) {
        Usuario usuario = usuarioService.porEmail(email);
        if (request.metodoPago() == null || !METODOS_PERMITIDOS.contains(request.metodoPago())) {
            throw new ReglaNegocioException("Selecciona un metodo de pago valido");
        }

        Map<Long, Integer> cantidades = new LinkedHashMap<>();
        for (PedidoItemRequest item : request.items()) {
            cantidades.merge(item.productoId(), item.cantidad(), Integer::sum);
        }

        Pedido pedido = Pedido.builder()
                .usuario(usuario)
                .fecha(LocalDateTime.now())
                .estado(EstadoPedido.PENDIENTE)
                .estadoPago(EstadoPago.PAGADO)
                .metodoPago(request.metodoPago())
                .fechaPago(LocalDateTime.now())
                .total(BigDecimal.ZERO)
                .descuento(BigDecimal.ZERO)
                .build();

        BigDecimal total = BigDecimal.ZERO;
        List<MovimientoPendiente> pendientes = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : cantidades.entrySet()) {
            Producto producto = productoRepository.findById(entry.getKey())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado con id " + entry.getKey()));

            if (!Boolean.TRUE.equals(producto.getActivo())) {
                throw new ReglaNegocioException("El producto '" + producto.getNombre() + "' no esta disponible");
            }
            int cantidad = entry.getValue();
            if (producto.getStock() < cantidad) {
                throw new ReglaNegocioException("Stock insuficiente para '" + producto.getNombre()
                        + "'. Disponible: " + producto.getStock());
            }

            int stockAnterior = producto.getStock();
            int stockNuevo = stockAnterior - cantidad;
            producto.setStock(stockNuevo);
            productoRepository.save(producto);
            pendientes.add(new MovimientoPendiente(producto, cantidad, stockAnterior, stockNuevo));

            BigDecimal precio = producto.getPrecio();
            BigDecimal subtotal = precio.multiply(BigDecimal.valueOf(cantidad));

            DetallePedido detalle = DetallePedido.builder()
                    .producto(producto)
                    .cantidad(cantidad)
                    .precioUnitario(precio)
                    .subtotal(subtotal)
                    .build();
            pedido.addDetalle(detalle);
            total = total.add(subtotal);
        }

        BigDecimal descuento = BigDecimal.ZERO;
        if (usuario.getRol() == Rol.CLIENTE && Boolean.TRUE.equals(usuario.getPromocionDisponible())) {
            BigDecimal porcentaje = porcentajePromocion.max(BigDecimal.ZERO).min(BigDecimal.valueOf(100));
            descuento = total.multiply(porcentaje)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            pedido.setDescuento(descuento);
        }
        pedido.setTotal(total.subtract(descuento));
        Pedido guardado = pedidoRepository.save(pedido);
        for (MovimientoPendiente p : pendientes) {
            inventarioService.registrarAutomatico(p.producto(), TipoMovimiento.SALIDA, p.cantidad(),
                    p.stockAnterior(), p.stockNuevo(), "Venta - Pedido #" + guardado.getId(), guardado.getId());
        }

        Boleta boleta = boletaService.generarParaPedido(guardado);
        guardado.setBoleta(boleta);
        if (descuento.compareTo(BigDecimal.ZERO) > 0) {
            usuarioService.marcarPromocionUsada(usuario);
        }
        return toResponse(guardado);
    }

    @Transactional(readOnly = true)
    public List<PedidoResponse> misPedidos(String email) {
        Usuario usuario = usuarioService.porEmail(email);
        return pedidoRepository.historialPorUsuario(usuario.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PedidoResponse obtener(Long id, String email, boolean esAdmin) {
        Pedido pedido = obtenerEntidad(id);
        if (!esAdmin && !pedido.getUsuario().getEmail().equals(email)) {
            throw new AccessDeniedException("No puede acceder a un pedido de otro usuario");
        }
        return toResponse(pedido);
    }

    @Transactional
    public PedidoResponse cancelar(Long id, String email, boolean esAdmin) {
        Pedido pedido = obtenerEntidad(id);
        if (!esAdmin && !pedido.getUsuario().getEmail().equals(email)) {
            throw new AccessDeniedException("No puede cancelar un pedido de otro usuario");
        }
        if (pedido.getEstado() == EstadoPedido.CANCELADO) {
            return toResponse(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.ENTREGADO) {
            throw new ReglaNegocioException("No se puede cancelar un pedido que ya fue entregado");
        }
        restaurarStock(pedido);
        pedido.setEstado(EstadoPedido.CANCELADO);
        if (pedido.getEstadoPago() == EstadoPago.PAGADO) {
            pedido.setEstadoPago(EstadoPago.ANULADO);
        }
        Pedido guardado = pedidoRepository.save(pedido);
        restaurarPromocionSiAplica(guardado);
        return toResponse(guardado);
    }

    @Transactional(readOnly = true)
    public PageResponse<PedidoResponse> adminListar(EstadoPedido estado, Long usuarioId,
                                                    LocalDateTime desde, LocalDateTime hasta,
                                                    Pageable pageable) {
        Page<Pedido> page = pedidoRepository.buscarAdmin(estado, usuarioId, desde, hasta, pageable);
        return PageResponse.from(page, this::toResponse);
    }

    @Transactional
    public PedidoResponse adminCambiarEstado(Long id, EstadoPedido nuevoEstado) {
        Pedido pedido = obtenerEntidad(id);
        if (pedido.getEstado() == nuevoEstado) {
            return toResponse(pedido);
        }
        if (pedido.getEstado() == EstadoPedido.CANCELADO || pedido.getEstado() == EstadoPedido.ENTREGADO) {
            throw new ReglaNegocioException("No se puede cambiar el estado de un pedido " + pedido.getEstado().name().toLowerCase());
        }
        if (nuevoEstado == EstadoPedido.ENTREGADO) {
            throw new ReglaNegocioException("Use la accion de marcar como entregado");
        }
        if (nuevoEstado == EstadoPedido.CANCELADO) {
            restaurarStock(pedido);
            pedido.setEstado(EstadoPedido.CANCELADO);
            if (pedido.getEstadoPago() == EstadoPago.PAGADO) {
                pedido.setEstadoPago(EstadoPago.ANULADO);
            }
            Pedido guardado = pedidoRepository.save(pedido);
            restaurarPromocionSiAplica(guardado);
            return toResponse(guardado);
        }

        int idxActual = FLUJO.indexOf(pedido.getEstado());
        int idxNuevo = FLUJO.indexOf(nuevoEstado);
        if (idxActual == -1 || idxNuevo == -1 || idxNuevo != idxActual + 1) {
            throw new ReglaNegocioException("Transicion de estado no permitida");
        }
        pedido.setEstado(nuevoEstado);
        return toResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    public PedidoResponse marcarEntregado(Long id) {
        Pedido pedido = obtenerEntidad(id);
        if (pedido.getEstadoPago() != EstadoPago.PAGADO) {
            throw new ReglaNegocioException("No se puede entregar un pedido que no esta pagado");
        }
        if (pedido.getEstado() == EstadoPedido.ENTREGADO) {
            return toResponse(pedido);
        }
        if (pedido.getEstado() != EstadoPedido.LISTO_PARA_RECOGER) {
            throw new ReglaNegocioException("El pedido debe estar LISTO_PARA_RECOGER para marcarse como entregado");
        }
        pedido.setEstado(EstadoPedido.ENTREGADO);
        pedido.setFechaEntrega(LocalDateTime.now());
        return toResponse(pedidoRepository.save(pedido));
    }

    @Transactional(readOnly = true)
    public Boleta obtenerBoleta(Long pedidoId, String email, boolean esAdmin) {
        Pedido pedido = obtenerEntidad(pedidoId);
        if (!esAdmin && !pedido.getUsuario().getEmail().equals(email)) {
            throw new AccessDeniedException("No puede acceder a la boleta de otro usuario");
        }
        if (pedido.getEstadoPago() != EstadoPago.PAGADO && pedido.getEstadoPago() != EstadoPago.ANULADO) {
            throw new ReglaNegocioException("La boleta solo esta disponible para pedidos pagados");
        }
        return boletaService.obtenerPorPedido(pedidoId);
    }

    public Pedido obtenerEntidad(Long id) {
        return pedidoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Pedido no encontrado con id " + id));
    }

    private void restaurarPromocionSiAplica(Pedido pedido) {
        BigDecimal descuento = pedido.getDescuento() != null ? pedido.getDescuento() : BigDecimal.ZERO;
        if (descuento.compareTo(BigDecimal.ZERO) > 0
                && pedido.getUsuario() != null
                && pedido.getUsuario().getRol() == Rol.CLIENTE) {
            usuarioService.restaurarPromocion(pedido.getUsuario());
        }
    }

    private void restaurarStock(Pedido pedido) {
        for (DetallePedido detalle : pedido.getDetalles()) {
            Producto producto = detalle.getProducto();
            int stockAnterior = producto.getStock();
            int stockNuevo = stockAnterior + detalle.getCantidad();
            producto.setStock(stockNuevo);
            productoRepository.save(producto);
            inventarioService.registrarAutomatico(producto, TipoMovimiento.ENTRADA, detalle.getCantidad(),
                    stockAnterior, stockNuevo, "Cancelacion - Pedido #" + pedido.getId(), pedido.getId());
        }
    }

    public PedidoResponse toResponse(Pedido pedido) {
        List<DetallePedidoResponse> detalles = pedido.getDetalles().stream()
                .map(d -> new DetallePedidoResponse(
                        d.getProducto().getId(),
                        d.getProducto().getNombre(),
                        d.getCantidad(),
                        d.getPrecioUnitario(),
                        d.getSubtotal()))
                .toList();

        BigDecimal subtotal = detalles.stream()
                .map(DetallePedidoResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal descuento = pedido.getDescuento() != null ? pedido.getDescuento() : BigDecimal.ZERO;
        String cliente = pedido.getUsuario().getNombre() + " " + pedido.getUsuario().getApellido();
        String numeroBoleta = null;
        try {
            if (pedido.getBoleta() != null) {
                numeroBoleta = pedido.getBoleta().getNumeroBoleta();
            }
        } catch (Exception ignored) {
        }
        return new PedidoResponse(
                pedido.getId(),
                pedido.getUsuario().getId(),
                cliente,
                pedido.getUsuario().getEmail(),
                pedido.getFecha(),
                pedido.getEstado(),
                pedido.getEstadoPago(),
                pedido.getMetodoPago(),
                pedido.getFechaPago(),
                pedido.getFechaEntrega(),
                numeroBoleta,
                subtotal,
                descuento,
                pedido.getTotal(),
                detalles);
    }

    private record MovimientoPendiente(Producto producto, int cantidad, int stockAnterior, int stockNuevo) {}
}