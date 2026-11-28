package com.sistematecnologico.service;

import com.sistematecnologico.dto.pedido.PedidoItemRequest;
import com.sistematecnologico.dto.pedido.PedidoRequest;
import com.sistematecnologico.dto.pedido.PedidoResponse;
import com.sistematecnologico.entity.*;
import com.sistematecnologico.exception.ReglaNegocioException;
import com.sistematecnologico.repository.PedidoRepository;
import com.sistematecnologico.repository.ProductoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {

    @Mock private PedidoRepository pedidoRepository;
    @Mock private ProductoRepository productoRepository;
    @Mock private UsuarioService usuarioService;
    @Mock private InventarioService inventarioService;
    @Mock private BoletaService boletaService;

    @InjectMocks private PedidoService pedidoService;

    private Usuario cliente;
    private Producto producto;

    @BeforeEach
    void setUp() {
        cliente = Usuario.builder().id(1L).nombre("Cliente").apellido("Test")
                .email("cliente@test.com").rol(Rol.CLIENTE).activo(true).build();
        producto = Producto.builder().id(10L).nombre("Laptop").precio(new BigDecimal("100.00"))
                .stock(10).activo(true).build();
    }

    @Test
    @DisplayName("crear(): paga, descuenta stock y genera boleta automaticamente")
    void crearPagaYGeneraBoleta() {
        when(usuarioService.porEmail("cliente@test.com")).thenReturn(cliente);
        when(productoRepository.findById(10L)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));
        Boleta boleta = Boleta.builder().id(1L).numeroBoleta("B001-00000200").build();
        when(boletaService.generarParaPedido(any(Pedido.class))).thenReturn(boleta);

        PedidoRequest request = new PedidoRequest(List.of(new PedidoItemRequest(10L, 3)), MetodoPago.TARJETA);
        PedidoResponse response = pedidoService.crear("cliente@test.com", request);

        assertEquals(new BigDecimal("300.00"), response.total());
        assertEquals(7, producto.getStock());
        assertEquals(EstadoPedido.PENDIENTE, response.estado());
        assertEquals(EstadoPago.PAGADO, response.estadoPago());
        assertEquals(MetodoPago.TARJETA, response.metodoPago());
        assertEquals("B001-00000200", response.numeroBoleta());

        ArgumentCaptor<Pedido> captor = ArgumentCaptor.forClass(Pedido.class);
        verify(pedidoRepository).save(captor.capture());
        assertEquals(EstadoPago.PAGADO, captor.getValue().getEstadoPago());
        assertNotNull(captor.getValue().getFechaPago());
        verify(boletaService).generarParaPedido(captor.getValue());
    }

    @Test
    @DisplayName("crear(): aplica el 20% de bienvenida y marca la promocion como usada")
    void crearAplicaDescuentoDeBienvenida() {
        cliente.setPromocionDisponible(true);
        when(usuarioService.porEmail("cliente@test.com")).thenReturn(cliente);
        when(productoRepository.findById(10L)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));
        when(boletaService.generarParaPedido(any(Pedido.class)))
                .thenReturn(Boleta.builder().id(1L).numeroBoleta("B001-00000200").build());

        PedidoRequest request = new PedidoRequest(List.of(new PedidoItemRequest(10L, 3)), MetodoPago.TARJETA);
        PedidoResponse response = pedidoService.crear("cliente@test.com", request);

        assertEquals(new BigDecimal("60.00"), response.descuento());
        assertEquals(new BigDecimal("240.00"), response.total());
        verify(usuarioService).marcarPromocionUsada(cliente);
    }

    @Test
    @DisplayName("crear(): no aplica descuento a un cliente sin promocion disponible")
    void crearSinPromocionNoAplicaDescuento() {
        when(usuarioService.porEmail("cliente@test.com")).thenReturn(cliente);
        when(productoRepository.findById(10L)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));
        when(boletaService.generarParaPedido(any(Pedido.class)))
                .thenReturn(Boleta.builder().id(1L).numeroBoleta("B001-00000200").build());

        PedidoRequest request = new PedidoRequest(List.of(new PedidoItemRequest(10L, 3)), MetodoPago.TARJETA);
        PedidoResponse response = pedidoService.crear("cliente@test.com", request);

        assertEquals(BigDecimal.ZERO, response.descuento());
        assertEquals(new BigDecimal("300.00"), response.total());
        verify(usuarioService, never()).marcarPromocionUsada(any());
    }

    @Test
    @DisplayName("crear(): lanza excepcion si el stock es insuficiente")
    void crearConStockInsuficienteLanzaExcepcion() {
        producto.setStock(2);
        when(usuarioService.porEmail("cliente@test.com")).thenReturn(cliente);
        when(productoRepository.findById(10L)).thenReturn(Optional.of(producto));

        PedidoRequest request = new PedidoRequest(List.of(new PedidoItemRequest(10L, 5)), MetodoPago.YAPE);
        assertThrows(ReglaNegocioException.class, () -> pedidoService.crear("cliente@test.com", request));
        verify(pedidoRepository, never()).save(any());
        verify(boletaService, never()).generarParaPedido(any());
    }

    @Test
    @DisplayName("cancelar(): cliente puede cancelar pedido pagado y se anula el pago")
    void cancelarPedidoPagadoRestauraStockYAnula() {
        Pedido pedido = pedidoPagado(EstadoPedido.PENDIENTE);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse response = pedidoService.cancelar(200L, "cliente@test.com", false);

        assertEquals(EstadoPedido.CANCELADO, response.estado());
        assertEquals(EstadoPago.ANULADO, response.estadoPago());
        assertEquals(13, producto.getStock());
        verify(usuarioService, never()).restaurarPromocion(any());
    }

    @Test
    @DisplayName("cancelar(): restaura la promocion si el pedido la utilizo")
    void cancelarPedidoConDescuentoRestauraPromocion() {
        Pedido pedido = pedidoPagado(EstadoPedido.PENDIENTE);
        pedido.setDescuento(new BigDecimal("60.00"));
        pedido.setTotal(new BigDecimal("240.00"));
        cliente.setPromocionDisponible(false);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse response = pedidoService.cancelar(200L, "cliente@test.com", false);

        assertEquals(new BigDecimal("60.00"), response.descuento());
        assertEquals(13, producto.getStock());
        verify(usuarioService).restaurarPromocion(cliente);
    }

    @Test
    @DisplayName("cancelar(): no permite cancelar pedido entregado")
    void cancelarEntregadoLanzaExcepcion() {
        Pedido pedido = pedidoPagado(EstadoPedido.ENTREGADO);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        assertThrows(ReglaNegocioException.class, () -> pedidoService.cancelar(200L, "cliente@test.com", false));
    }

    @Test
    @DisplayName("adminCambiarEstado(): respeta flujo y no altera pago")
    void adminCambiarEstadoFlujo() {
        Pedido pedido = pedidoPagado(EstadoPedido.PENDIENTE);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse response = pedidoService.adminCambiarEstado(200L, EstadoPedido.ACEPTADO);
        assertEquals(EstadoPedido.ACEPTADO, response.estado());
        assertEquals(EstadoPago.PAGADO, response.estadoPago());
    }

    @Test
    @DisplayName("adminCambiarEstado(): cancelar restaura la promocion usada")
    void adminCancelaRestauraPromocion() {
        Pedido pedido = pedidoPagado(EstadoPedido.PENDIENTE);
        pedido.setDescuento(new BigDecimal("60.00"));
        pedido.setTotal(new BigDecimal("240.00"));
        cliente.setPromocionDisponible(false);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse response = pedidoService.adminCambiarEstado(200L, EstadoPedido.CANCELADO);

        assertEquals(EstadoPedido.CANCELADO, response.estado());
        assertEquals(EstadoPago.ANULADO, response.estadoPago());
        assertEquals(13, producto.getStock());
        verify(usuarioService).restaurarPromocion(cliente);
    }

    @Test
    @DisplayName("marcarEntregado(): solo listo para recoger y pagado")
    void marcarEntregadoOk() {
        Pedido pedido = pedidoPagado(EstadoPedido.LISTO_PARA_RECOGER);
        when(pedidoRepository.findById(200L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse response = pedidoService.marcarEntregado(200L);
        assertEquals(EstadoPedido.ENTREGADO, response.estado());
        assertNotNull(pedido.getFechaEntrega());
    }

    private Pedido pedidoPagado(EstadoPedido estado) {
        producto.setStock(10);
        Pedido pedido = Pedido.builder()
                .id(200L).usuario(cliente).fecha(java.time.LocalDateTime.now())
                .estado(estado).estadoPago(EstadoPago.PAGADO).metodoPago(MetodoPago.TARJETA)
                .fechaPago(java.time.LocalDateTime.now())
                .descuento(BigDecimal.ZERO).total(new BigDecimal("300.00")).build();
        DetallePedido detalle = DetallePedido.builder().producto(producto).cantidad(3)
                .precioUnitario(new BigDecimal("100.00")).subtotal(new BigDecimal("300.00")).build();
        pedido.addDetalle(detalle);
        return pedido;
    }
}