import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../services/auth.service';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';

describe('guards de autenticacion', () => {
  let router: Router;
  let sesion: { logueado: boolean; admin: boolean };

  beforeEach(() => {
    sesion = { logueado: false, admin: false };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isLogueado: () => sesion.logueado,
            esAdmin: () => sesion.admin,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  const ejecutar = (guard: (route: never, state: never) => unknown) =>
    TestBed.runInInjectionContext(() => guard({} as never, {} as never));

  it('authGuard redirige a login sin sesion', () => {
    expect(router.serializeUrl(ejecutar(authGuard) as UrlTree)).toBe('/login');
  });

  it('authGuard permite el acceso con sesion', () => {
    sesion.logueado = true;
    expect(ejecutar(authGuard)).toBe(true);
  });

  it('adminGuard redirige a inicio si el usuario no es admin', () => {
    sesion.logueado = true;
    sesion.admin = false;
    expect(router.serializeUrl(ejecutar(adminGuard) as UrlTree)).toBe('/');
  });

  it('adminGuard permite el acceso a un admin', () => {
    sesion.logueado = true;
    sesion.admin = true;
    expect(ejecutar(adminGuard)).toBe(true);
  });
});
