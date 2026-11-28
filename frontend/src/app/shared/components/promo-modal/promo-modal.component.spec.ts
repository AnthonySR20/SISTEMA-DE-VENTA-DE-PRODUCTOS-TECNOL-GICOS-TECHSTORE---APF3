import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PromoService } from '../../../core/services/promo.service';
import { PromoModalComponent } from './promo-modal.component';

describe('PromoModalComponent', () => {
  let fixture: ComponentFixture<PromoModalComponent>;
  let modal: ReturnType<typeof signal<'invitado' | 'bienvenida' | null>>;
  let porcentaje: ReturnType<typeof signal<number>>;
  let cerrarConEquis: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    modal = signal<'invitado' | 'bienvenida' | null>(null);
    porcentaje = signal(20);
    cerrarConEquis = vi.fn();
    TestBed.configureTestingModule({
      imports: [PromoModalComponent],
      providers: [
        {
          provide: PromoService,
          useValue: {
            modal,
            porcentaje,
            registrarAhora: vi.fn(),
            masTarde: vi.fn(),
            conocerDescuento: vi.fn(),
            cerrarConEquis,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(PromoModalComponent);
    fixture.detectChanges();
  });

  it('no renderiza nada sin modal activo', () => {
    expect(fixture.nativeElement.querySelector('.promo-tarjeta')).toBeNull();
  });

  it('muestra los textos exactos del popup de invitado', () => {
    modal.set('invitado');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('¡Sí te registras obtienes una promoción del 20% de descuento!');
    expect(texto).toContain('Crea tu cuenta en TechStore y aprovecha este increíble beneficio.');
    expect(texto).toContain('Registrarme ahora');
    expect(texto).toContain('Más tarde');
  });

  it('muestra los textos exactos del popup de bienvenida', () => {
    modal.set('bienvenida');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('¡Obtienes 20% de descuento de bienvenida a TechStore!');
    expect(texto).toContain(
      'Gracias por registrarte. Disfruta de tu descuento en todas tus compras.',
    );
    expect(texto).toContain('¡Conocer mi descuento!');
  });

  it('muestra la imagen promocional en ambos popups', () => {
    const obtenerImagen = () =>
      fixture.nativeElement.querySelector('.promo-imagen') as HTMLImageElement;

    modal.set('invitado');
    fixture.detectChanges();
    expect(obtenerImagen()).not.toBeNull();
    expect(obtenerImagen().getAttribute('src')).toBe('/promos/promo-registro.png');
    expect(obtenerImagen().getAttribute('alt')).toBe('Promoción para registrarse en TechStore');

    modal.set('bienvenida');
    fixture.detectChanges();
    expect(obtenerImagen()).not.toBeNull();
    expect(obtenerImagen().getAttribute('src')).toBe('/promos/promo-bienvenida.png');
    expect(obtenerImagen().getAttribute('alt')).toBe('Descuento de bienvenida de TechStore');
  });

  it('cierra ambos popups con la equis', () => {
    const cerrar = () => {
      const boton = fixture.nativeElement.querySelector('.promo-cerrar') as HTMLButtonElement;
      expect(boton).not.toBeNull();
      expect(boton.getAttribute('aria-label')).toBe('Cerrar promoción');
      boton.click();
    };

    modal.set('invitado');
    fixture.detectChanges();
    cerrar();

    modal.set('bienvenida');
    fixture.detectChanges();
    cerrar();

    expect(cerrarConEquis).toHaveBeenCalledTimes(2);
  });

  it('muestra el porcentaje configurado', () => {
    porcentaje.set(15);
    modal.set('bienvenida');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('¡Obtienes 15% de descuento de bienvenida a TechStore!');
  });
});
