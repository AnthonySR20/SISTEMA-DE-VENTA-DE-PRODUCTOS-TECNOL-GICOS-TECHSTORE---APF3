import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const token = `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.firma`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('guarda token, rol y estado de promocion al iniciar sesion', () => {
    service.login({ email: 'cliente@techstore.com', password: '12345678' }).subscribe();

    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token,
      tipo: 'Bearer',
      id: 1,
      nombre: 'Cliente',
      email: 'cliente@techstore.com',
      rol: 'CLIENTE',
      promocionDisponible: true,
    });

    expect(service.token).toBe(token);
    expect(service.tokenValido).toBe(true);
    expect(service.esAdmin()).toBe(false);
    expect(service.user()?.promocionDisponible).toBe(true);
  });

  it('actualiza el estado de promocion desde el perfil', () => {
    service.login({ email: 'cliente@techstore.com', password: '12345678' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token,
      tipo: 'Bearer',
      id: 1,
      nombre: 'Cliente',
      email: 'cliente@techstore.com',
      rol: 'CLIENTE',
      promocionDisponible: true,
    });

    service.actualizarPerfil().subscribe();
    http.expectOne(`${environment.apiUrl}/auth/perfil`).flush({
      id: 1,
      nombre: 'Cliente',
      apellido: 'TechStore',
      email: 'cliente@techstore.com',
      activo: true,
      rol: 'CLIENTE',
      fechaRegistro: '2026-01-01T00:00:00',
      promocionDisponible: false,
    });

    expect(service.user()?.promocionDisponible).toBe(false);
  });
});
