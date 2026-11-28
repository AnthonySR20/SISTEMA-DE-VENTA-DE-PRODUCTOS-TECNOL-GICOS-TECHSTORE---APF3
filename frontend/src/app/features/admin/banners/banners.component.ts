import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BannerRequest, BannerResponse } from '../../../core/models/models';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-banners',
  imports: [ReactiveFormsModule],
  template: `
    <h1 class="titulo-pagina">Banners</h1>
    <p class="subtitulo-pagina">Administra las promociones mostradas en el inicio.</p>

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
                <th>Título</th>
                <th>Orden</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (b of banners(); track b.id) {
                <tr>
                  <td>{{ b.id }}</td>
                  <td>{{ b.titulo }}</td>
                  <td>{{ b.orden }}</td>
                  <td>
                    <span [class]="'badge ' + (b.activo ? 'badge-activo' : 'badge-inactivo')">
                      {{ b.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td>
                    <button class="boton boton-ghost boton-sm" (click)="editar(b)">Editar</button>
                    <button class="boton boton-peligro boton-sm" (click)="eliminar(b)">
                      Eliminar
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="vacio">No hay banners registrados.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <aside class="tarjeta admin__form">
        <h3>{{ form.controls['id'].value ? 'Editar banner' : 'Nuevo banner' }}</h3>
        <form [formGroup]="form" (ngSubmit)="guardar()">
          <div class="form-grupo">
            <label>Título</label>
            <input formControlName="titulo" />
            @if (form.controls['titulo'].invalid && form.controls['titulo'].touched) {
              <div class="form-error">Obligatorio.</div>
            }
          </div>
          <div class="form-grupo">
            <label>Subtítulo</label>
            <textarea formControlName="subtitulo"></textarea>
          </div>
          <div class="form-grupo">
            <label>URL de imagen</label>
            <input formControlName="imagenUrl" />
          </div>
          <div class="form-grupo">
            <label>URL de enlace</label>
            <input formControlName="enlaceUrl" />
          </div>
          <div class="admin__dos">
            <div class="form-grupo">
              <label>Texto del botón</label>
              <input formControlName="textoBoton" />
            </div>
            <div class="form-grupo">
              <label>Orden</label>
              <input type="number" min="0" formControlName="orden" />
            </div>
          </div>
          <div class="form-grupo">
            <label>
              <input type="checkbox" formControlName="activo" style="width:auto" />
              Banner activo
            </label>
          </div>
          <div style="display:flex;gap:8px">
            <button
              class="boton boton-primario"
              type="submit"
              [disabled]="form.invalid || guardando()"
            >
              {{ guardando() ? 'Guardando…' : 'Guardar' }}
            </button>
            @if (form.controls['id'].value) {
              <button class="boton boton-ghost" type="button" (click)="nuevo()">Cancelar</button>
            }
          </div>
        </form>
      </aside>
    </div>
  `,
  styleUrl: '../categorias/categorias.component.scss',
})
export class BannersComponent implements OnInit {
  private admin = inject(AdminService);
  private fb = inject(FormBuilder);

  readonly banners = signal<BannerResponse[]>([]);
  readonly guardando = signal(false);
  readonly error = signal('');

  form = this.fb.nonNullable.group({
    id: [null as number | null],
    titulo: ['', Validators.required],
    subtitulo: [''],
    imagenUrl: [''],
    enlaceUrl: [''],
    textoBoton: [''],
    orden: [0],
    activo: [true],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.admin.listarBanners().subscribe({
      next: (res) => this.banners.set(res),
      error: (err) => this.error.set(err.error?.mensaje ?? 'No se pudieron cargar los banners.'),
    });
  }

  nuevo(): void {
    this.form.reset({
      id: null,
      titulo: '',
      subtitulo: '',
      imagenUrl: '',
      enlaceUrl: '',
      textoBoton: '',
      orden: 0,
      activo: true,
    });
  }

  editar(b: BannerResponse): void {
    this.form.setValue({
      id: b.id,
      titulo: b.titulo,
      subtitulo: b.subtitulo ?? '',
      imagenUrl: b.imagenUrl ?? '',
      enlaceUrl: b.enlaceUrl ?? '',
      textoBoton: b.textoBoton ?? '',
      orden: b.orden,
      activo: b.activo,
    });
  }

  guardar(): void {
    if (this.form.invalid) return;
    const { id, ...resto } = this.form.getRawValue();
    const request: BannerRequest = {
      titulo: resto.titulo,
      subtitulo: resto.subtitulo || null,
      imagenUrl: resto.imagenUrl || null,
      enlaceUrl: resto.enlaceUrl || null,
      textoBoton: resto.textoBoton || null,
      orden: resto.orden,
      activo: resto.activo,
    };
    this.guardando.set(true);
    this.error.set('');
    const operacion = id
      ? this.admin.actualizarBanner(id, request)
      : this.admin.crearBanner(request);
    operacion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.nuevo();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err.error?.mensaje ?? 'No se pudo guardar el banner.');
      },
    });
  }

  eliminar(b: BannerResponse): void {
    if (!confirm(`¿Eliminar el banner "${b.titulo}"?`)) return;
    this.admin.eliminarBanner(b.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.error.set(err.error?.mensaje ?? 'No se pudo eliminar el banner.'),
    });
  }
}
