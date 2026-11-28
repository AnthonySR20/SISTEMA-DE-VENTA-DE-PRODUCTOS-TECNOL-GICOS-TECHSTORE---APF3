import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta movimientos de inventario con paginacion', () => {
    service.movimientos({ pagina: 1, tamanio: 5 }).subscribe();

    const req = http.expectOne(
      (r) => r.url === `${environment.apiUrl}/admin/inventario/movimientos`,
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('5');
    req.flush({
      contenido: [],
      pagina: 1,
      tamano: 5,
      totalElementos: 0,
      totalPaginas: 0,
      ultima: true,
    });
  });

  it('crea un banner por POST', () => {
    const banner = { titulo: 'Promo', activo: true };
    service.crearBanner(banner).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/admin/banners`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(banner);
    req.flush({ id: 1, titulo: 'Promo', subtitulo: '', orden: 0, activo: true });
  });

  it('actualiza la configuracion por PUT', () => {
    const config = { nombreTienda: 'TechStore', emailContacto: 'hola@techstore.com' };
    service.actualizarConfiguracion(config).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/configuracion`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(config);
    req.flush({
      id: 1,
      nombreTienda: 'TechStore',
      descripcion: '',
      emailContacto: 'hola@techstore.com',
      telefono: '',
      whatsapp: '',
      direccion: '',
      facebookUrl: '',
      instagramUrl: '',
      twitterUrl: '',
    });
  });
});
