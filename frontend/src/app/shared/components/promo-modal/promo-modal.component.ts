import { Component, inject } from '@angular/core';
import { PromoService } from '../../../core/services/promo.service';

@Component({
  selector: 'app-promo-modal',
  imports: [],
  template: `
    @if (promo.modal()) {
      <div class="promo-overlay">
        <section
          class="promo-tarjeta"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="
            promo.modal() === 'invitado' ? 'Promocion de registro' : 'Descuento de bienvenida'
          "
        >
          <button
            type="button"
            class="promo-cerrar"
            aria-label="Cerrar promoción"
            (click)="promo.cerrarConEquis()"
          >
            ×
          </button>
          <img
            class="promo-imagen"
            [src]="
              promo.modal() === 'invitado'
                ? '/promos/promo-registro.png'
                : '/promos/promo-bienvenida.png'
            "
            [alt]="
              promo.modal() === 'invitado'
                ? 'Promoción para registrarse en TechStore'
                : 'Descuento de bienvenida de TechStore'
            "
          />
          @if (promo.modal() === 'invitado') {
            <span class="promo-insignia promo-insignia--grande">{{ promo.porcentaje() }}%</span>
            <h2>
              ¡Sí te registras obtienes una promoción del {{ promo.porcentaje() }}% de descuento!
            </h2>
            <p>Crea tu cuenta en TechStore y aprovecha este increíble beneficio.</p>
            <div class="promo-acciones">
              <button type="button" class="promo-boton" (click)="promo.registrarAhora()">
                Registrarme ahora
              </button>
              <button type="button" class="promo-enlace" (click)="promo.masTarde()">
                Más tarde
              </button>
            </div>
          } @else {
            <span class="promo-insignia">DESCUENTO</span>
            <h2>¡Obtienes {{ promo.porcentaje() }}% de descuento de bienvenida a TechStore!</h2>
            <p>Gracias por registrarte. Disfruta de tu descuento en todas tus compras.</p>
            <button type="button" class="promo-boton" (click)="promo.conocerDescuento()">
              ¡Conocer mi descuento!
            </button>
          }
        </section>
      </div>
    }
  `,
  styleUrl: './promo-modal.component.scss',
})
export class PromoModalComponent {
  readonly promo = inject(PromoService);
}
