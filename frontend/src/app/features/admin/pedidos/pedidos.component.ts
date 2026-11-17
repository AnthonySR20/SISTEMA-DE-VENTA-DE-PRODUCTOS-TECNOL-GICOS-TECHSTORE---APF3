import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { EstadoPago, EstadoPedido, PageResponse, PedidoResponse, ResumenReporte } from '../../../core/models/models';
import { metodoPagoTexto } from '../../../core/utils/pago';

@Component({
  selector: 'app-pedidos',
  imports: [ReactiveFormsModule, DecimalPipe, DatePipe],
  template: `
    <h1 class="titulo-pagina">Gestion de pedidos</h1>
    <p class="subtitulo-pagina">Pedidos pagados en linea: prepara, marca listo para recoger y entrega. La boleta se genera automaticamente al pagar.</p>

    @if (error()) { <div class="mensaje-error">{{ error() }}</div> }
    @if (exito()) { <div class="mensaje-exito">{{ exito() }}</div> }

    <form class="filtros tarjeta" [formGroup]="form" (ngSubmit)="buscar()">
      <div class="form-grupo"><label>Estado del pedido</label>
        <select formControlName="estado"><option value="">Todos</option>@for (e of estados; track e){<option [value]="e">{{ etiquetaEstado(e) }}</option>}</select>
      </div>
      <div class="form-grupo"><label>ID de usuario</label><input type="number" min="1" formControlName="usuarioId" placeholder="Ej: 2" /></div>
      <div class="form-grupo"><label>Desde</label><input type="date" formControlName="desde" /></div>
      <div class="form-grupo"><label>Hasta</label><input type="date" formControlName="hasta" /></div>
      <div class="filtros__acciones"><button class="boton boton-primario" type="submit">Filtrar</button><button class="boton boton-ghost" type="button" (click)="limpiar()">Limpiar</button></div>
    </form>

    @if (resumen(); as r) {
      <div class="tarjeta pedidos__resumen">
        <span class="pedidos__resumen-titulo">Resumen</span>
        <span class="pedidos__resumen-item">Total <b>{{ r.totalPedidos }}</b></span>
        <span class="pedidos__resumen-item pedidos__resumen-item--pendiente">En gestion <b>{{ r.pedidosPendientes }}</b></span>
        <span class="pedidos__resumen-item pedidos__resumen-item--pagado">Pagados <b>{{ r.pedidosPagados }}</b></span>
        <span class="pedidos__resumen-item pedidos__resumen-item--cancelado">Cancelados <b>{{ r.pedidosCancelados }}</b></span>
      </div>
    }

    @if (cargando()) {
      <div class="cargando"><div class="spinner"></div>Cargando...</div>
    } @else {
      <div class="tabla-contenedor">
        <table class="tabla">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Pago</th><th>Estado pedido</th><th>Acciones</th><th>Boleta</th></tr></thead>
          <tbody>
            @for (pedido of pedidos(); track pedido.id) {
              <tr>
                <td>#{{ pedido.id }}</td>
                <td>{{ pedido.cliente }}</td>
                <td>{{ pedido.fecha | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td><ul class="pedidos__items">@for (d of pedido.detalles; track d.productoId){<li>{{ d.cantidad }} x {{ d.productoNombre }}</li>}</ul></td>
                <td>S/ {{ pedido.total | number: '1.2-2' }}</td>
                <td><span class="badge" [class]="claseEstadoPago(pedido.estadoPago)">{{ pedido.estadoPago }}</span><div class="pedidos__metodo">{{ metodoPagoTexto(pedido.metodoPago) }}</div></td>
                <td><span class="badge" [class]="claseEstadoPedido(pedido.estado)">{{ etiquetaEstado(pedido.estado) }}</span></td>
                <td>
                  <div class="pedidos__acciones">
                    @if (siguienteEstado(pedido); as sig) { <button class="boton boton-primario boton-sm" (click)="cambiarEstado(pedido, sig)" [disabled]="ocupado(pedido.id)">{{ accionEstado(sig) }}</button> }
                    @if (pedido.estado === 'LISTO_PARA_RECOGER' && pedido.estadoPago === 'PAGADO') { <button class="boton boton-exito boton-sm" (click)="marcarEntregado(pedido)" [disabled]="ocupado(pedido.id)">Marcar entregado</button> }
                    @if (puedeCancelar(pedido)) { <button class="boton boton-peligro boton-sm" (click)="cancelar(pedido)" [disabled]="ocupado(pedido.id)">Cancelar</button> }
                    @if (!siguienteEstado(pedido) && !(pedido.estado === 'LISTO_PARA_RECOGER' && pedido.estadoPago === 'PAGADO') && !puedeCancelar(pedido)) { <span class="pedidos__sin-accion">-</span> }
                  </div>
                </td>
                <td>
                  @if (pedido.numeroBoleta) { <button class="boton boton-ghost boton-sm" (click)="descargar(pedido)" [disabled]="descargando() === pedido.id">{{ descargando() === pedido.id ? '...' : 'Descargar PDF' }}</button> }
                  @else { <span class="pedidos__sin-boleta">-</span> }
                </td>
              </tr>
            } @empty { <tr><td colspan="9" class="vacio">No hay pedidos con esos filtros.</td></tr> }
          </tbody>
        </table>
      </div>
    }
  `,
  styleUrl: './pedidos.component.scss'
})
export class PedidosComponent implements OnInit {
  private adminService = inject(AdminService);
  private fb = inject(FormBuilder);
  readonly metodoPagoTexto = metodoPagoTexto;
  readonly estados: EstadoPedido[] = ['PENDIENTE','ACEPTADO','EN_PREPARACION','LISTO_PARA_RECOGER','ENTREGADO','CANCELADO'];
  readonly pedidos: WritableSignal<PedidoResponse[]> = signal([]);
  readonly pagina: WritableSignal<PageResponse<PedidoResponse> | null> = signal(null);
  readonly actual = signal(0); readonly cargando = signal(true); readonly error = signal(''); readonly exito = signal('');
  readonly cambiando = signal<number | null>(null); readonly descargando = signal<number | null>(null);
  readonly resumen: WritableSignal<ResumenReporte | null> = signal(null);
  form = this.fb.nonNullable.group({ estado: [''], usuarioId: [null as number | null], desde: [''], hasta: [''] });

  ngOnInit(): void { this.cargarResumen(); this.cargar(); }
  private cargarResumen(): void { this.adminService.resumen().subscribe({ next: r => this.resumen.set(r), error: () => this.resumen.set(null) }); }
  cargar(): void {
    this.cargando.set(true); this.error.set('');
    const f = this.form.getRawValue();
    this.adminService.listarPedidos({ pagina: this.actual(), tamanio: 100, estado: (f.estado || undefined) as EstadoPedido | undefined, usuarioId: f.usuarioId ?? undefined, desde: f.desde || undefined, hasta: f.hasta || undefined })
      .subscribe({ next: res => { this.pedidos.set(res.contenido); this.pagina.set(res); this.cargando.set(false); }, error: err => { this.pedidos.set([]); this.pagina.set(null); this.error.set(err.error?.mensaje ?? 'No se pudieron cargar los pedidos. Verifica que el backend este activo.'); this.cargando.set(false); } });
  }
  buscar(): void { this.actual.set(0); this.cargar(); }
  limpiar(): void { this.form.reset(); this.buscar(); }
  ocupado(id: number): boolean { return this.cambiando() === id; }
  siguienteEstado(p: PedidoResponse): EstadoPedido | null { const flujo: EstadoPedido[] = ['PENDIENTE','ACEPTADO','EN_PREPARACION','LISTO_PARA_RECOGER']; const i = flujo.indexOf(p.estado); return (i >= 0 && i < flujo.length - 1) ? flujo[i+1] : null; }
  puedeCancelar(p: PedidoResponse): boolean { return p.estado !== 'CANCELADO' && p.estado !== 'ENTREGADO'; }
  accionEstado(estado: EstadoPedido): string { return ({ ACEPTADO: 'Aceptar', EN_PREPARACION: 'En preparacion', LISTO_PARA_RECOGER: 'Listo para recoger' } as any)[estado] ?? 'Actualizar'; }
  cambiarEstado(pedido: PedidoResponse, estado: EstadoPedido): void { this.ejecutar(pedido.id, () => this.adminService.cambiarEstado(pedido.id, estado), 'Estado del pedido actualizado.'); }
  marcarEntregado(pedido: PedidoResponse): void { if (!confirm(`Marcar el pedido #${pedido.id} como entregado?`)) return; this.ejecutar(pedido.id, () => this.adminService.marcarEntregado(pedido.id), 'Pedido marcado como entregado.'); }
  cancelar(pedido: PedidoResponse): void { if (!confirm(`Cancelar el pedido #${pedido.id}? Si esta pagado, el pago se anulara y se restaurara el stock.`)) return; this.ejecutar(pedido.id, () => this.adminService.cambiarEstado(pedido.id, 'CANCELADO'), 'Pedido cancelado.'); }
  private ejecutar(id: number, req: () => import('rxjs').Observable<PedidoResponse>, ok: string): void {
    this.error.set(''); this.exito.set(''); this.cambiando.set(id);
    req().subscribe({ next: act => { this.pedidos.set(this.pedidos().map(p => p.id === act.id ? act : p)); this.cambiando.set(null); this.exito.set(ok); this.cargarResumen(); }, error: err => { this.cambiando.set(null); this.error.set(err.error?.mensaje ?? 'No se pudo completar la accion.'); this.cargar(); } });
  }
  descargar(pedido: PedidoResponse): void {
    this.error.set(''); this.descargando.set(pedido.id);
    this.adminService.descargarBoleta(pedido.id).subscribe({ next: blob => { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `boleta-${pedido.numeroBoleta ?? pedido.id}.pdf`; a.click(); URL.revokeObjectURL(url); this.descargando.set(null); }, error: err => { this.error.set(err.error?.mensaje ?? 'No se pudo descargar la boleta.'); this.descargando.set(null); } });
  }
  claseEstadoPedido(estado: EstadoPedido): string { switch (estado) { case 'PENDIENTE': return 'badge-pendiente'; case 'ACEPTADO': case 'EN_PREPARACION': return 'badge-preparacion'; case 'LISTO_PARA_RECOGER': return 'badge-listo'; case 'ENTREGADO': return 'badge-entregado'; case 'CANCELADO': return 'badge-cancelado'; } }
  claseEstadoPago(estado: EstadoPago): string { return estado === 'PAGADO' ? 'badge-pagado' : estado === 'ANULADO' ? 'badge-cancelado' : 'badge-pago-pendiente'; }
  etiquetaEstado(estado: EstadoPedido): string { return ({ PENDIENTE:'Pendiente', ACEPTADO:'Aceptado', EN_PREPARACION:'En preparacion', LISTO_PARA_RECOGER:'Listo para recoger', ENTREGADO:'Entregado', CANCELADO:'Cancelado' } as any)[estado] ?? estado; }
}