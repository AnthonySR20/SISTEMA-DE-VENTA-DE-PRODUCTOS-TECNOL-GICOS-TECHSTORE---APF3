import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ConfiguracionService } from './configuracion.service';
import { PromoService } from './promo.service';

describe('PromoService', () => {
  let service: PromoService;
  let router: Router;
  let logueado: boolean;
  const inicio = new Date('2026-01-01T00:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(inicio);
    localStorage.clear();
    logueado = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        PromoService,
        { provide: AuthService, useValue: { isLogueado: () => logueado } },
        {
          provide: ConfiguracionService,
          useValue: { obtener: () => of({ promocionPorcentaje: 20 }) },
        },
      ],
    });
    service = TestBed.inject(PromoService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    service.ngOnDestroy();
    vi.useRealTimers();
  });

  it('muestra el popup de invitado en una carga nueva', () => {
    service.inicializar();

    expect(service.modal()).toBe('invitado');
    expect(localStorage.getItem('techstore_promo_snooze_hasta')).toBeNull();
  });

  it('pospone el popup 3 minutos con Mas tarde y lo muestra al expirar', () => {
    service.inicializar();
    service.masTarde();

    expect(service.modal()).toBeNull();
    expect(localStorage.getItem('techstore_promo_snooze_hasta')).toBe(
      String(inicio.getTime() + 3 * 60 * 1000),
    );

    service.inicializar();
    expect(service.modal()).toBeNull();

    vi.advanceTimersByTime(3 * 60 * 1000);
    expect(service.modal()).toBe('invitado');
    expect(localStorage.getItem('techstore_promo_snooze_hasta')).toBeNull();
  });

  it('la equis no reprograma el popup pero aparece al recargar', () => {
    service.inicializar();
    service.cerrarConEquis();

    expect(service.modal()).toBeNull();
    expect(localStorage.getItem('techstore_promo_snooze_hasta')).toBeNull();

    vi.advanceTimersByTime(3 * 60 * 1000);
    expect(service.modal()).toBeNull();

    service.inicializar();
    expect(service.modal()).toBe('invitado');
  });

  it('no reaparece si otra pestaña cerró con la equis', () => {
    service.inicializar();
    service.masTarde();
    localStorage.removeItem('techstore_promo_snooze_hasta');

    vi.advanceTimersByTime(3 * 60 * 1000);
    expect(service.modal()).toBeNull();
  });

  it('respeta un nuevo Mas tarde hecho desde otra pestaña', () => {
    service.inicializar();
    service.masTarde();
    localStorage.setItem(
      'techstore_promo_snooze_hasta',
      String(inicio.getTime() + 2 * 3 * 60 * 1000),
    );

    vi.advanceTimersByTime(3 * 60 * 1000);
    expect(service.modal()).toBeNull();

    vi.advanceTimersByTime(3 * 60 * 1000);
    expect(service.modal()).toBe('invitado');
  });

  it('borra el flag legacy que bloqueaba el popup', () => {
    localStorage.setItem('techstore_promo_invitado_visto', '1');

    service.inicializar();

    expect(localStorage.getItem('techstore_promo_invitado_visto')).toBeNull();
    expect(service.modal()).toBe('invitado');
  });

  it('no muestra el popup de invitado a un usuario autenticado', () => {
    logueado = true;

    service.inicializar();

    expect(service.modal()).toBeNull();
  });

  it('muestra la bienvenida tras el registro y lleva al catalogo', () => {
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    service.mostrarBienvenida();
    expect(service.modal()).toBe('bienvenida');

    service.conocerDescuento();
    expect(service.modal()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/catalogo']);
  });
});
