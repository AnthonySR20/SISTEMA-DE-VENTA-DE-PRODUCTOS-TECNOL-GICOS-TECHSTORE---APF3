import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MovimientoResponse,
  PageResponse,
  ProductoResponse,
  TipoMovimiento,
} from '../../../core/models/models';
import { AdminService } from '../../../core/services/admin.service';
import { ProductoService } from '../../../core/services/producto.service';

@Component({
  selector: 'app-inventario',
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h1 class="titulo-pagina">Inventario</h1>
    <p class="subtitulo-pagina">
      Consulta movimientos y registra entradas, salidas o ajustes de stock.
    </p>

    @if (error()) {
      <div class="mensaje-error">{{ error() }}</div>
    }

    <div class="admin">
      <section>
        <div class="tabla-contenedor">
          <table class="tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th>Cant.</th>
                <th>Stock</th>
                <th>Motivo</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              @for (m of movimientos(); track m.id) {
                <tr>
                  <td>{{ m.id }}</td>
                  <td>{{ m.productoNombre }}</td>
                  <td>
                    <span
                      [class]="
                        'badge ' + (m.tipo === 'ENTRADA' ? 'badge-activo' : 'badge-inactivo')
                      "
                    >
                      {{ tipoTexto(m.tipo) }}
                    </span>
                  </td>
                  <td>{{ m.cantidad }}</td>
                  <td>{{ m.stockAnterior }} → {{ m.stockNuevo }}</td>
                  <td>{{ m.motivo || '—' }}</td>
                  <td>{{ m.fecha | date: 'dd/MM HH:mm' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="vacio">No hay movimientos registrados.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (pagina() && pagina()!.totalPaginas > 1) {
          <div class="paginacion">
            <button
              class="boton boton-ghost boton-sm"
              [disabled]="actual() === 0"
              (click)="cambiarPagina(actual() - 1)"
            >
              ‹ Anterior
            </button>
            <span class="pag-info">Página {{ actual() + 1 }} de {{ pagina()!.totalPaginas }}</span>
            <button
              class="boton boton-ghost boton-sm"
              [disabled]="pagina()!.ultima"
              (click)="cambiarPagina(actual() + 1)"
            >
              Siguiente ›
            </button>
          </div>
        }
      </section>

      <aside class="tarjeta admin__form">
        <h3>Registrar movimiento</h3>
        <form [formGroup]="form" (ngSubmit)="registrar()">
          <div class="form-grupo">
            <label>Producto</label>
            <select formControlName="productoId">
              <option [ngValue]="null" disabled>Selecciona…</option>
              @for (p of productos(); track p.id) {
                <option [ngValue]="p.id">{{ p.nombre }} (stock: {{ p.stock }})</option>
              }
            </select>
          </div>
          <div class="admin__dos">
            <div class="form-grupo">
              <label>Tipo</label>
              <select formControlName="tipo">
                @for (t of tipos; track t) {
                  <option [ngValue]="t">{{ tipoTexto(t) }}</option>
                }
              </select>
            </div>
            <div class="form-grupo">
              <label>Cantidad</label>
              <input type="number" min="1" formControlName="cantidad" />
            </div>
          </div>
          <div class="form-grupo">
            <label>Motivo</label>
            <input formControlName="motivo" placeholder="Ej. Reposición de almacén" />
          </div>
          <div class="admin__dos">
            <button
              class="boton boton-primario"
              type="submit"
              [disabled]="form.invalid || guardando()"
            >
              {{ guardando() ? 'Guardando…' : 'Registrar' }}
            </button>
            <button class="boton boton-ghost" type="button" (click)="verPorProducto()">
              Ver por producto
            </button>
          </div>
        </form>

        @if (porProducto().length) {
          <h4 style="margin-top:18px">Movimientos del producto</h4>
          <ul class="lista-simple">
            @for (m of porProducto(); track m.id) {
              <li>
                {{ m.fecha | date: 'dd/MM HH:mm' }} · {{ tipoTexto(m.tipo) }} {{ m.cantidad }} ·
                {{ m.stockNuevo }} und.
              </li>
            }
          </ul>
        }
      </aside>
    </div>
  `,
  styleUrl: '../categorias/categorias.component.scss',
})
export class InventarioComponent implements OnInit {
  private admin = inject(AdminService);
  private productoService = inject(ProductoService);
  private fb = inject(FormBuilder);

  readonly movimientos = signal<MovimientoResponse[]>([]);
  readonly pagina = signal<PageResponse<MovimientoResponse> | null>(null);
  readonly productos = signal<ProductoResponse[]>([]);
  readonly porProducto = signal<MovimientoResponse[]>([]);
  readonly actual = signal(0);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly tipos: TipoMovimiento[] = ['ENTRADA', 'SALIDA', 'AJUSTE'];

  form = this.fb.nonNullable.group({
    productoId: [null as number | null, Validators.required],
    tipo: ['ENTRADA' as TipoMovimiento, Validators.required],
    cantidad: [1, [Validators.required, Validators.min(1)]],
    motivo: [''],
  });

  ngOnInit(): void {
    this.productoService
      .listar({ pagina: 0, tamanio: 200, soloActivos: false })
      .subscribe((res) => this.productos.set(res.contenido));
    this.cargar();
  }

  cargar(): void {
    this.admin.movimientos({ pagina: this.actual(), tamanio: 15 }).subscribe({
      next: (res) => {
        this.movimientos.set(res.contenido);
        this.pagina.set(res);
      },
      error: (err) =>
        this.error.set(err.error?.mensaje ?? 'No se pudieron cargar los movimientos.'),
    });
  }

  cambiarPagina(p: number): void {
    this.actual.set(p);
    this.cargar();
  }

  verPorProducto(): void {
    const productoId = this.form.controls.productoId.value;
    if (!productoId) return;
    this.admin.movimientosPorProducto(productoId).subscribe({
      next: (res) => this.porProducto.set(res),
      error: (err) =>
        this.error.set(err.error?.mensaje ?? 'No se pudieron cargar los movimientos del producto.'),
    });
  }

  registrar(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.guardando.set(true);
    this.error.set('');
    this.admin
      .registrarMovimiento({
        productoId: value.productoId!,
        tipo: value.tipo,
        cantidad: value.cantidad,
        motivo: value.motivo || null,
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.cargar();
          this.verPorProducto();
        },
        error: (err) => {
          this.guardando.set(false);
          this.error.set(err.error?.mensaje ?? 'No se pudo registrar el movimiento.');
        },
      });
  }

  tipoTexto(tipo: TipoMovimiento): string {
    return tipo === 'ENTRADA' ? 'Entrada' : tipo === 'SALIDA' ? 'Salida' : 'Ajuste';
  }
}
