import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ConfiguracionService } from './configuracion.service';

@Injectable({ providedIn: 'root' })
export class PromoService implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly configuracion = inject(ConfiguracionService);
  private readonly intervaloPromoMs = 3 * 60 * 1000;
  private readonly claveLegacy = 'techstore_promo_invitado_visto';
  private readonly claveSnooze = 'techstore_promo_snooze_hasta';
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  readonly modal = signal<'invitado' | 'bienvenida' | null>(null);
  readonly porcentaje = signal(20);

  constructor() {
    this.configuracion.obtener().subscribe({
      next: (config) => {
        if (Number.isFinite(config.promocionPorcentaje)) {
          this.porcentaje.set(config.promocionPorcentaje);
        }
      },
      error: () => {},
    });
  }

  inicializar(): void {
    localStorage.removeItem(this.claveLegacy);
    this.cancelarTemporizador();

    if (this.auth.isLogueado()) {
      this.limpiarSnooze();
      return;
    }

    const snoozeGuardado = localStorage.getItem(this.claveSnooze);
    const hasta = Number(snoozeGuardado ?? 0);
    const restante = hasta - Date.now();

    if (!hasta || restante <= 0) {
      this.limpiarSnooze();
      this.modal.set('invitado');
      return;
    }

    this.programarReaparicion(restante, snoozeGuardado!);
  }

  registrarAhora(): void {
    this.limpiarSnooze();
    this.cancelarTemporizador();
    this.cerrar();
    this.router.navigate(['/registro']);
  }

  masTarde(): void {
    const hasta = String(Date.now() + this.intervaloPromoMs);
    localStorage.setItem(this.claveSnooze, hasta);
    this.programarReaparicion(this.intervaloPromoMs, hasta);
    this.cerrar();
  }

  mostrarBienvenida(): void {
    this.limpiarSnooze();
    this.cancelarTemporizador();
    this.modal.set('bienvenida');
  }

  conocerDescuento(): void {
    this.cerrar();
    this.router.navigate(['/catalogo']);
  }

  cerrarConEquis(): void {
    this.limpiarSnooze();
    this.cancelarTemporizador();
    this.cerrar();
  }

  cerrar(): void {
    this.modal.set(null);
  }

  ngOnDestroy(): void {
    this.cancelarTemporizador();
  }

  private programarReaparicion(milisegundos: number, hasta: string): void {
    this.cancelarTemporizador();
    this.temporizador = setTimeout(() => {
      this.temporizador = null;
      const actual = localStorage.getItem(this.claveSnooze);
      if (actual !== hasta) {
        if (actual !== null) {
          this.inicializar();
        }
        return;
      }
      localStorage.removeItem(this.claveSnooze);
      if (!this.auth.isLogueado()) {
        this.modal.set('invitado');
      }
    }, milisegundos);
  }

  private cancelarTemporizador(): void {
    if (this.temporizador !== null) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
  }

  private limpiarSnooze(): void {
    localStorage.removeItem(this.claveSnooze);
    localStorage.removeItem(this.claveLegacy);
  }
}
