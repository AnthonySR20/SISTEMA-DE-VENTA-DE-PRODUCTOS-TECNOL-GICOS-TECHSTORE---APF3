import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { TemaService } from '../../../core/services/tema.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="admin-shell" [class.admin-shell--cerrado]="!abierto()">
      <aside class="admin-side" [class.admin-side--drawer-abierto]="drawerAbierto()">
        <div class="admin-side__marca">
          <button
            class="admin-side__hamburguesa"
            (click)="toggle()"
            [attr.title]="abierto() ? 'Ocultar menú' : 'Mostrar menú'"
            [attr.aria-label]="abierto() ? 'Ocultar menú' : 'Mostrar menú'"
          >
            @if (mostrarEtiquetas()) {
              <span class="admin-side__hamburguesa-ico">&#10005;</span>
            } @else {
              <span class="admin-side__hamburguesa-ico">&#9776;</span>
            }
          </button>
          <div
            class="admin-side__marca-txt"
            [class.admin-side__marca-txt--oculto]="!mostrarEtiquetas()"
          >
            <span class="admin-side__logo">Tech<span>Store</span></span>
            <span class="admin-side__rol">Panel ADMIN</span>
          </div>
        </div>
        <nav class="admin-side__menu">
          <a
            routerLink="/admin"
            routerLinkActive="activo"
            [routerLinkActiveOptions]="{ exact: true }"
            title="Dashboard"
          >
            <span class="admin-side__ico">&#128202;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Dashboard</span
            >
          </a>
          <a routerLink="/admin/productos" routerLinkActive="activo" title="Productos">
            <span class="admin-side__ico">&#128230;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Productos</span
            >
          </a>
          <a routerLink="/admin/categorias" routerLinkActive="activo" title="Categorías">
            <span class="admin-side__ico">&#128193;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Categorías</span
            >
          </a>
          <a routerLink="/admin/inventario" routerLinkActive="activo" title="Inventario">
            <span class="admin-side__ico">&#128230;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Inventario</span
            >
          </a>
          <a routerLink="/admin/banners" routerLinkActive="activo" title="Banners">
            <span class="admin-side__ico">&#127912;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Banners</span
            >
          </a>
          <a routerLink="/admin/configuracion" routerLinkActive="activo" title="Configuración">
            <span class="admin-side__ico">&#9881;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Configuración</span
            >
          </a>
          <a routerLink="/admin/pedidos" routerLinkActive="activo" title="Pedidos">
            <span class="admin-side__ico">&#128203;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Pedidos</span
            >
          </a>
          <a routerLink="/admin/usuarios" routerLinkActive="activo" title="Usuarios">
            <span class="admin-side__ico">&#128101;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Usuarios</span
            >
          </a>
          <a routerLink="/admin/reportes" routerLinkActive="activo" title="Reportes">
            <span class="admin-side__ico">&#128200;</span>
            <span
              class="admin-side__etiqueta"
              [class.admin-side__etiqueta--oculta]="!mostrarEtiquetas()"
              >Reportes</span
            >
          </a>
        </nav>
        <div class="admin-side__pie">
          <span
            class="admin-side__usuario"
            [class.admin-side__usuario--oculto]="!mostrarEtiquetas()"
            >{{ usuario()?.nombre }}</span
          >
          <button
            class="btn-tema"
            (click)="tema.alternar()"
            [attr.title]="tema.esOscuro() ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'"
          >
            {{ tema.esOscuro() ? '☀' : '☽' }}
          </button>
          <button class="admin-side__salir" (click)="salir()" title="Cerrar sesión">
            <span class="admin-side__salir-ico">&#9211;</span>
            <span
              class="admin-side__salir-txt"
              [class.admin-side__salir-txt--oculta]="!mostrarEtiquetas()"
              >Cerrar sesión</span
            >
          </button>
        </div>
      </aside>

      @if (drawerAbierto()) {
        <div class="admin-overlay" (click)="cerrarDrawer()"></div>
      }

      <section class="admin-content">
        <div class="admin-content__barra">
          <button class="admin-content__burger" (click)="toggle()" title="Menú">
            <span class="admin-content__burger-ico">&#9776;</span>
          </button>
        </div>
        <router-outlet />
      </section>
    </div>
  `,
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly tema = inject(TemaService);
  readonly usuario = this.auth.user;

  readonly abierto = signal(window.innerWidth > 900);
  readonly drawerAbierto = signal(false);
  readonly mostrarEtiquetas = computed(() => this.abierto() || this.drawerAbierto());

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.cerrarDrawer());
  }

  private esMovil(): boolean {
    return window.innerWidth <= 900;
  }

  toggle(): void {
    if (this.esMovil()) {
      this.drawerAbierto.update((v) => !v);
      this.bloquearScroll(this.drawerAbierto());
    } else {
      this.abierto.update((a) => !a);
    }
  }

  cerrarDrawer(): void {
    if (!this.drawerAbierto()) return;
    this.drawerAbierto.set(false);
    this.bloquearScroll(false);
  }

  private bloquearScroll(bloquear: boolean): void {
    document.body.style.overflow = bloquear ? 'hidden' : '';
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.esMovil()) this.cerrarDrawer();
  }

  salir(): void {
    this.auth.logout();
  }
}
