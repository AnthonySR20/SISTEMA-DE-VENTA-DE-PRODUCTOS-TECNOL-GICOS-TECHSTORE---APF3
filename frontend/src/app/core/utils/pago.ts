import { MetodoPago } from '../models/models';

export interface OpcionMetodoPago { valor: MetodoPago; etiqueta: string; }

export const METODOS_PAGO: OpcionMetodoPago[] = [
  { valor: 'YAPE', etiqueta: 'Yape (QR)' },
  { valor: 'PLIN', etiqueta: 'Plin (QR)' },
  { valor: 'TARJETA', etiqueta: 'Tarjeta de credito/debito' },
  { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia bancaria' }
];

export function metodoPagoTexto(metodo: MetodoPago | null | undefined): string {
  if (!metodo) return 'No especificado';
  const map: Record<string, string> = {
    YAPE: 'Yape', PLIN: 'Plin', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia bancaria'
  };
  return map[metodo] ?? String(metodo).replace(/_/g, ' ');
}