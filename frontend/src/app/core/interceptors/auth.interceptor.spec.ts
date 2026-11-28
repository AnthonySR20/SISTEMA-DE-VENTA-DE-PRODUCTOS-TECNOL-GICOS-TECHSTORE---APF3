import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthResponse } from '../models/models';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let user: ReturnType<typeof signal<AuthResponse | null>>;

  beforeEach(() => {
    localStorage.clear();
    user = signal<AuthResponse | null>({
      token: 'token-prueba',
      tipo: 'Bearer',
      id: 1,
      nombre: 'Cliente',
      email: 'cliente@techstore.com',
      rol: 'CLIENTE',
      promocionDisponible: true,
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { token: 'token-prueba', user } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('agrega el encabezado Bearer', () => {
    http.get('/api/test').subscribe();

    const req = httpTesting.expectOne('/api/test');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    req.flush({});
  });

  it('cierra la sesion y redirige cuando responde 401', () => {
    localStorage.setItem('techstore_token', 'token-prueba');
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get('/api/test').subscribe({ error: () => undefined });
    httpTesting.expectOne('/api/test').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem('techstore_token')).toBeNull();
    expect(localStorage.getItem('techstore_usuario')).toBeNull();
    expect(user()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});
