import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfiguracionRequest, ConfiguracionResponse } from '../../../core/models/models';
import { AdminService } from '../../../core/services/admin.service';
import { ConfiguracionService } from '../../../core/services/configuracion.service';

@Component({
  selector: 'app-configuracion',
  imports: [ReactiveFormsModule],
  template: `
    <h1 class="titulo-pagina">Configuración de la tienda</h1>
    <p class="subtitulo-pagina">Datos de contacto y redes sociales mostrados en el sitio.</p>

    @if (error()) {
      <div class="mensaje-error">{{ error() }}</div>
    }
    @if (guardado()) {
      <div class="mensaje-exito">Configuración actualizada correctamente.</div>
    }

    <section class="tarjeta admin__form">
      <form [formGroup]="form" (ngSubmit)="guardar()">
        <div class="admin__dos">
          <div class="form-grupo">
            <label>Nombre de la tienda</label>
            <input formControlName="nombreTienda" />
          </div>
          <div class="form-grupo">
            <label>Email de contacto</label>
            <input type="email" formControlName="emailContacto" />
            @if (form.controls['emailContacto'].invalid && form.controls['emailContacto'].touched) {
              <div class="form-error">Email no válido.</div>
            }
          </div>
        </div>
        <div class="form-grupo">
          <label>Descripción</label>
          <textarea formControlName="descripcion"></textarea>
        </div>
        <div class="admin__dos">
          <div class="form-grupo">
            <label>Teléfono</label>
            <input formControlName="telefono" />
          </div>
          <div class="form-grupo">
            <label>WhatsApp</label>
            <input formControlName="whatsapp" />
          </div>
        </div>
        <div class="form-grupo">
          <label>Dirección</label>
          <input formControlName="direccion" />
        </div>
        <div class="admin__dos">
          <div class="form-grupo">
            <label>Facebook</label>
            <input formControlName="facebookUrl" />
          </div>
          <div class="form-grupo">
            <label>Instagram</label>
            <input formControlName="instagramUrl" />
          </div>
        </div>
        <div class="form-grupo">
          <label>Twitter / X</label>
          <input formControlName="twitterUrl" />
        </div>
        <button class="boton boton-primario" type="submit" [disabled]="form.invalid || guardando()">
          {{ guardando() ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </form>
    </section>
  `,
  styleUrl: '../categorias/categorias.component.scss',
})
export class ConfiguracionComponent implements OnInit {
  private configuracionService = inject(ConfiguracionService);
  private admin = inject(AdminService);
  private fb = inject(FormBuilder);

  readonly guardando = signal(false);
  readonly guardado = signal(false);
  readonly error = signal('');

  form = this.fb.group({
    nombreTienda: ['', Validators.required],
    descripcion: [''],
    emailContacto: ['', [Validators.email]],
    telefono: [''],
    whatsapp: [''],
    direccion: [''],
    facebookUrl: [''],
    instagramUrl: [''],
    twitterUrl: [''],
  });

  ngOnInit(): void {
    this.configuracionService.obtener().subscribe({
      next: (config) => this.form.patchValue(config),
      error: (err) => this.error.set(err.error?.mensaje ?? 'No se pudo cargar la configuración.'),
    });
  }

  guardar(): void {
    if (this.form.invalid) return;
    this.guardando.set(true);
    this.guardado.set(false);
    this.error.set('');
    const request: ConfiguracionRequest = this.form.getRawValue();
    this.admin.actualizarConfiguracion(request).subscribe({
      next: (res: ConfiguracionResponse) => {
        this.guardando.set(false);
        this.guardado.set(true);
        this.form.patchValue(res);
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err.error?.mensaje ?? 'No se pudo guardar la configuración.');
      },
    });
  }
}
