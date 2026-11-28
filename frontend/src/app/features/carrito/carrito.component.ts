import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CarritoService } from '../../core/services/carrito.service';
import { PedidoService } from '../../core/services/pedido.service';
import { AuthService } from '../../core/services/auth.service';
import { PromoService } from '../../core/services/promo.service';
import { MetodoPago, PedidoResponse } from '../../core/models/models';
import { METODOS_PAGO, metodoPagoTexto } from '../../core/utils/pago';

@Component({
  selector: 'app-carrito',
  imports: [RouterLink, DecimalPipe, ReactiveFormsModule],
  template: `
    <h1 class="titulo-pagina">Tu carrito</h1>
    <p class="subtitulo-pagina">
      {{
        carrito.total() > 0
          ? 'Elige tu metodo de pago y completa la compra.'
          : 'Tu carrito esta vacio.'
      }}
    </p>

    @if (error()) {
      <div class="mensaje-error">{{ error() }}</div>
    }
    @if (exito()) {
      <div class="mensaje-exito">
        <strong>Pago exitoso.</strong> Pedido #{{ exito()!.id }} pagado con
        {{ metodoPagoTexto(exito()!.metodoPago) }}. Tu boleta {{ exito()!.numeroBoleta }} fue
        generada automaticamente.
        @if (exito()!.descuento && exito()!.descuento! > 0) {
          <div>
            Descuento de bienvenida aplicado: S/ {{ exito()!.descuento! | number: '1.2-2' }}. Total
            pagado: S/ {{ exito()!.total | number: '1.2-2' }}.
          </div>
        }
        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button class="boton boton-primario boton-sm" (click)="descargar(exito()!)">
            Descargar boleta PDF
          </button>
          <a routerLink="/mis-pedidos" class="boton boton-ghost boton-sm">Ver mis pedidos</a>
        </div>
      </div>
    }

    @if (carrito.items().length === 0 && !exito()) {
      <div class="vacio">
        <p>No tienes productos agregados.</p>
        <a routerLink="/catalogo" class="boton boton-primario" style="margin-top: 14px"
          >Ir al catalogo</a
        >
      </div>
    } @else if (carrito.items().length > 0) {
      <div class="carrito">
        <div class="carrito__lista">
          @for (item of carrito.items(); track item.producto.id) {
            <article class="tarjeta carrito__item">
              <a
                class="carrito__media"
                [routerLink]="['/catalogo', item.producto.id]"
                [attr.aria-label]="item.producto.nombre"
              >
                <span class="carrito__fallback">&#128717;&#65039;</span>
                @if (item.producto.imagenUrl) {
                  <img
                    class="carrito__img"
                    [src]="item.producto.imagenUrl"
                    [alt]="item.producto.nombre"
                    loading="lazy"
                    (error)="ocultarImagen($event)"
                  />
                }
              </a>
              <div class="carrito__info">
                <a [routerLink]="['/catalogo', item.producto.id]" class="carrito__nombre">{{
                  item.producto.nombre
                }}</a>
                <div class="carrito__precio">S/ {{ item.producto.precio | number: '1.2-2' }}</div>
                <div class="carrito__stock">Stock: {{ item.producto.stock }}</div>
              </div>
              <div class="carrito__cantidad">
                <button class="boton boton-ghost boton-sm" (click)="restar(item.producto.id)">
                  -
                </button>
                <span class="carrito__num">{{ item.cantidad }}</span>
                <button
                  class="boton boton-ghost boton-sm"
                  [disabled]="item.cantidad >= item.producto.stock"
                  (click)="sumar(item.producto.id)"
                >
                  +
                </button>
              </div>
              <div class="carrito__subtotal">
                S/ {{ item.cantidad * item.producto.precio | number: '1.2-2' }}
              </div>
              <button
                class="boton boton-peligro boton-sm"
                (click)="carrito.quitar(item.producto.id)"
              >
                Quitar
              </button>
            </article>
          }
        </div>

        <aside class="tarjeta carrito__resumen">
          <h3>Pago y resumen</h3>
          <div class="carrito__resumen-fila">
            <span>Productos</span><span>{{ carrito.cantidadTotal() }}</span>
          </div>
          <div class="carrito__resumen-fila carrito__resumen-total">
            <span>Total</span><span>S/ {{ carrito.total() | number: '1.2-2' }}</span>
          </div>
          @if (auth.user()?.promocionDisponible) {
            <p class="pago-hint pago-hint--box">
              ¡Tienes {{ porcentajePromo() }}% de descuento de bienvenida! Se aplicará en tu primer
              pedido.
            </p>
          }

          <form [formGroup]="form" (ngSubmit)="pagar()" class="pago-form">
            <div class="form-grupo">
              <label for="metodo">Metodo de pago</label>
              <select id="metodo" formControlName="metodoPago">
                @for (m of metodos; track m.valor) {
                  <option [value]="m.valor">{{ m.etiqueta }}</option>
                }
              </select>
            </div>

            @if (form.value.metodoPago === 'YAPE' || form.value.metodoPago === 'PLIN') {
              <div class="pago-qr">
                <div class="pago-qr__box">
                  <div class="pago-qr__grid" aria-hidden="true">
                    @for (i of qrCeldas; track i) {
                      <span [class.on]="qrOn(i)"></span>
                    }
                  </div>
                  <div class="pago-qr__monto">S/ {{ carrito.total() | number: '1.2-2' }}</div>
                  <div class="pago-qr__label">Escanea con {{ form.value.metodoPago }}</div>
                </div>
                <p class="pago-hint">
                  Escanea el QR con tu app {{ form.value.metodoPago }} y confirma el pago para
                  continuar (simulacion segura).
                </p>
              </div>
            }

            @if (form.value.metodoPago === 'TARJETA') {
              <div class="pago-tarjeta">
                <div class="form-grupo">
                  <label>Numero de tarjeta</label>
                  <input
                    formControlName="numeroTarjeta"
                    placeholder="4111 1111 1111 1111"
                    maxlength="19"
                    (input)="formatTarjeta()"
                  />
                </div>
                <div class="form-grupo">
                  <label>Nombre en la tarjeta</label>
                  <input formControlName="nombreTarjeta" placeholder="Como figura en la tarjeta" />
                </div>
                <div class="pago-tarjeta__fila">
                  <div class="form-grupo">
                    <label>Vencimiento</label>
                    <input formControlName="vencimiento" placeholder="MM/AA" maxlength="5" />
                  </div>
                  <div class="form-grupo">
                    <label>CVV</label>
                    <input formControlName="cvv" placeholder="123" maxlength="4" type="password" />
                  </div>
                </div>
              </div>
            }

            @if (form.value.metodoPago === 'TRANSFERENCIA') {
              <div class="pago-hint pago-hint--box">
                <strong>Transferencia bancaria</strong><br />
                Cuenta: 001-12345678-0-99 (TechStore - BCP)<br />
                CCI: 00200100123456789911<br />
                Al confirmar se validara tu transferencia de forma simulada.
              </div>
            }

            @if (procesando()) {
              <div class="pago-procesando">
                <div class="spinner"></div>
                <span>Verificando credenciales y procesando pago...</span>
              </div>
            }

            <button type="submit" class="boton boton-exito" [disabled]="procesando()">
              {{ procesando() ? 'Procesando pago...' : 'Pagar ahora' }}
            </button>
          </form>
          <a routerLink="/catalogo" class="boton boton-ghost">Seguir comprando</a>
        </aside>
      </div>
    }
  `,
  styleUrl: './carrito.component.scss',
})
export class CarritoComponent {
  readonly carrito = inject(CarritoService);
  private pedidoService = inject(PedidoService);
  readonly auth = inject(AuthService);
  private readonly promo = inject(PromoService);
  readonly porcentajePromo = this.promo.porcentaje;
  private router = inject(Router);
  private fb = inject(FormBuilder);

  readonly metodos = METODOS_PAGO;
  readonly metodoPagoTexto = metodoPagoTexto;
  readonly procesando = signal(false);
  readonly error = signal('');
  readonly exito = signal<PedidoResponse | null>(null);
  readonly qrCeldas = Array.from({ length: 64 }, (_, i) => i);

  readonly form = this.fb.nonNullable.group({
    metodoPago: ['YAPE' as MetodoPago, Validators.required],
    numeroTarjeta: [''],
    nombreTarjeta: [''],
    vencimiento: [''],
    cvv: [''],
  });

  qrOn(i: number): boolean {
    return (i * 7 + 13) % 5 !== 0 && (i * 3 + 5) % 7 !== 1;
  }

  ocultarImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }

  sumar(id: number): void {
    const it = this.carrito.items().find((i) => i.producto.id === id);
    if (it) this.carrito.cambiarCantidad(id, it.cantidad + 1);
  }
  restar(id: number): void {
    const it = this.carrito.items().find((i) => i.producto.id === id);
    if (it) this.carrito.cambiarCantidad(id, it.cantidad - 1);
  }

  formatTarjeta(): void {
    const v = (this.form.controls.numeroTarjeta.value || '').replace(/\D/g, '').slice(0, 16);
    this.form.controls.numeroTarjeta.setValue(v.replace(/(.{4})/g, '$1 ').trim(), {
      emitEvent: false,
    });
  }

  private validarPago(): string | null {
    const m = this.form.controls.metodoPago.value;
    if (m === 'TARJETA') {
      const num = (this.form.controls.numeroTarjeta.value || '').replace(/\s/g, '');
      const nom = (this.form.controls.nombreTarjeta.value || '').trim();
      const ven = (this.form.controls.vencimiento.value || '').trim();
      const cvv = (this.form.controls.cvv.value || '').trim();
      if (num.length < 13) return 'Ingresa un numero de tarjeta valido.';
      if (nom.length < 3) return 'Ingresa el nombre del titular.';
      if (!/^\d{2}\/\d{2}$/.test(ven)) return 'Ingresa un vencimiento valido (MM/AA).';
      if (!/^\d{3,4}$/.test(cvv)) return 'Ingresa un CVV valido.';
    }
    return null;
  }

  pagar(): void {
    if (!this.auth.isLogueado()) {
      this.router.navigate(['/login'], { queryParams: { redirect: '/carrito' } });
      return;
    }
    if (this.carrito.items().length === 0) {
      this.error.set('Tu carrito esta vacio.');
      return;
    }
    const errVal = this.validarPago();
    if (errVal) {
      this.error.set(errVal);
      return;
    }

    this.error.set('');
    this.procesando.set(true);
    const metodo = this.form.controls.metodoPago.value;
    const espera = metodo === 'TARJETA' ? 3000 : 1500;
    const items = this.carrito
      .items()
      .map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad }));

    setTimeout(() => {
      this.pedidoService
        .crear(items, metodo)
        .pipe(finalize(() => this.procesando.set(false)))
        .subscribe({
          next: (pedido) => {
            this.carrito.vaciar();
            this.exito.set(pedido);
            this.auth.actualizarPerfil().subscribe();
          },
          error: (err) => {
            this.error.set(
              err?.error?.mensaje ?? 'No se pudo procesar el pago. Intenta nuevamente.',
            );
          },
        });
    }, espera);
  }

  descargar(pedido: PedidoResponse): void {
    this.pedidoService.descargarBoleta(pedido.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `boleta-${pedido.numeroBoleta ?? pedido.id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.error.set('No se pudo descargar la boleta.'),
    });
  }
}
