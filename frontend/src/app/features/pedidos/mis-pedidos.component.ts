import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { EstadoPago, EstadoPedido, PedidoResponse } from '../../core/models/models';
import { PedidoService } from '../../core/services/pedido.service';
import { metodoPagoTexto } from '../../core/utils/pago';

@Component({
  selector: 'app-mis-pedidos',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <h1 class="titulo-pagina">Mis pedidos</h1>
    <p class="subtitulo-pagina">Consulta el estado de tus pedidos, la recogida y descarga tu boleta.</p>

    @if (cargando()) {
      <div class="cargando"><div class="spinner"></div> Cargando pedidos...</div>
    } @else if (pedidos().length === 0) {
      <div class="vacio">
        <p>Aun no has realizado pedidos.</p>
        <a routerLink="/catalogo" class="boton boton-primario" style="margin-top: 14px">Ir al catalogo</a>
      </div>
    } @else {
      @if (error()) { <div class="mensaje-error">{{ error() }}</div> }
      <div class="pedidos">
        @for (pedido of pedidos(); track pedido.id) {
          <article class="tarjeta pedido">
            <header class="pedido__cabecera">
              <div>
                <strong>Pedido #{{ pedido.id }}</strong>
                <span class="pedido__fecha">{{ pedido.fecha | date: 'dd/MM/yyyy HH:mm' }}</span>
                <span class="pedido__pago">Pago: {{ metodoPagoTexto(pedido.metodoPago) }}</span>
              </div>
              <div class="pedido__badges">
                <span class="badge" [class]="claseEstadoPedido(pedido.estado)">{{ etiquetaEstadoPedido(pedido.estado) }}</span>
                <span class="badge" [class]="claseEstadoPago(pedido.estadoPago)">Pago {{ pedido.estadoPago }}</span>
              </div>
            </header>

            @if (pedido.estado === 'LISTO_PARA_RECOGER' && pedido.estadoPago === 'PAGADO') {
              <div class="pedido__aviso pedido__aviso--listo">Tu pedido esta listo. Puedes acercarte al establecimiento para recogerlo.</div>
            } @else if (pedido.estadoPago === 'PAGADO' && pedido.estado !== 'CANCELADO' && pedido.estado !== 'ENTREGADO') {
              <div class="pedido__aviso pedido__aviso--ok">Pago confirmado. Estamos preparando tu pedido para la recogida en tienda.</div>
            } @else if (pedido.estadoPago === 'ANULADO') {
              <div class="pedido__aviso">Pedido cancelado y pago anulado.</div>
            }

            <table class="tabla pedido__tabla">
              <thead><tr><th>Producto</th><th>Cant.</th><th>Subtotal</th></tr></thead>
              <tbody>
                @for (d of pedido.detalles; track d.productoId) {
                  <tr><td>{{ d.productoNombre }}</td><td>{{ d.cantidad }}</td><td>S/ {{ d.subtotal | number: '1.2-2' }}</td></tr>
                }
              </tbody>
            </table>
            <footer class="pedido__pie">
              <strong>Total: S/ {{ pedido.total | number: '1.2-2' }}</strong>
              <div class="pedido__acciones">
                @if (puedeCancelar(pedido)) {
                  <button class="boton boton-peligro boton-sm" (click)="cancelar(pedido.id)" [disabled]="cancelando() === pedido.id">
                    {{ cancelando() === pedido.id ? 'Cancelando...' : 'Cancelar pedido' }}
                  </button>
                }
                @if (pedido.numeroBoleta) {
                  <button class="boton boton-primario boton-sm" (click)="descargar(pedido)" [disabled]="descargando() === pedido.id">
                    {{ descargando() === pedido.id ? 'Descargando...' : 'Descargar boleta PDF' }}
                  </button>
                }
              </div>
            </footer>
          </article>
        }
      </div>
    }
  `,
  styleUrl: './mis-pedidos.component.scss'
})
export class MisPedidosComponent {
  private pedidoService = inject(PedidoService);
  private destroyRef = inject(DestroyRef);

  readonly pedidos = signal<PedidoResponse[]>([]);
  readonly cargando = signal(true);
  readonly cancelando = signal<number | null>(null);
  readonly descargando = signal<number | null>(null);
  readonly error = signal('');
  readonly metodoPagoTexto = metodoPagoTexto;

  constructor() {
    this.cargar();
    interval(15000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (document.visibilityState === 'visible') this.cargar(false);
    });
  }

  cargar(mostrarCarga = true): void {
    if (mostrarCarga) this.cargando.set(true);
    this.pedidoService.misPedidos().subscribe({
      next: (data) => { this.pedidos.set(data); this.cargando.set(false); },
      error: () => this.cargando.set(false)
    });
  }

  puedeCancelar(p: PedidoResponse): boolean { return p.estado !== 'CANCELADO' && p.estado !== 'ENTREGADO'; }

  cancelar(id: number): void {
    if (!confirm('Deseas cancelar este pedido? Si ya fue pagado, el pago se anulara de forma simulada.')) return;
    this.error.set(''); this.cancelando.set(id);
    this.pedidoService.cancelar(id).subscribe({
      next: (actualizado) => { this.pedidos.update(lista => lista.map(p => p.id === id ? actualizado : p)); this.cancelando.set(null); },
      error: (err) => { this.error.set(err.error?.mensaje ?? 'No se pudo cancelar el pedido.'); this.cancelando.set(null); }
    });
  }

  descargar(pedido: PedidoResponse): void {
    this.error.set(''); this.descargando.set(pedido.id);
    this.pedidoService.descargarBoleta(pedido.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = `boleta-${pedido.numeroBoleta ?? pedido.id}.pdf`; a.click(); URL.revokeObjectURL(url);
        this.descargando.set(null);
      },
      error: (err) => { this.error.set(err.error?.mensaje ?? 'No se pudo descargar la boleta.'); this.descargando.set(null); }
    });
  }

  claseEstadoPedido(estado: EstadoPedido): string {
    switch (estado) {
      case 'PENDIENTE': return 'badge-pendiente';
      case 'ACEPTADO': case 'EN_PREPARACION': return 'badge-preparacion';
      case 'LISTO_PARA_RECOGER': return 'badge-listo';
      case 'ENTREGADO': return 'badge-entregado';
      case 'CANCELADO': return 'badge-cancelado';
    }
  }
  claseEstadoPago(estado: EstadoPago): string {
    return estado === 'PAGADO' ? 'badge-pagado' : estado === 'ANULADO' ? 'badge-cancelado' : 'badge-pago-pendiente';
  }
  etiquetaEstadoPedido(estado: EstadoPedido): string {
    const map: Record<EstadoPedido, string> = { PENDIENTE: 'Pendiente', ACEPTADO: 'Aceptado', EN_PREPARACION: 'En preparacion', LISTO_PARA_RECOGER: 'Listo para recoger', ENTREGADO: 'Entregado', CANCELADO: 'Cancelado' };
    return map[estado] ?? estado;
  }
}