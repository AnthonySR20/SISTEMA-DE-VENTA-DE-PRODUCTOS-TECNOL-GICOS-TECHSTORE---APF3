import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { PromoModalComponent } from './shared/components/promo-modal/promo-modal.component';
import { PromoService } from './core/services/promo.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent, PromoModalComponent],
  template: `
    <app-navbar />
    <main [class.contenedor]="!esAdmin()">
      <router-outlet />
    </main>
    <app-footer />
    <app-promo-modal />
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
      }
      main {
        flex: 1;
        width: 100%;
        padding-top: 28px;
        padding-bottom: 60px;
      }
    `,
  ],
})
export class App {
  private router = inject(Router);
  private promo = inject(PromoService);

  constructor() {
    this.promo.inicializar();
  }

  readonly esAdmin = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.startsWith('/admin')),
    ),
    { initialValue: this.router.url.startsWith('/admin') },
  );
}
