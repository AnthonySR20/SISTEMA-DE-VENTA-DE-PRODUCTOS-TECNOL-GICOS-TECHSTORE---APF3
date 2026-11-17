import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MetodoPago, PedidoResponse } from '../models/models';

export interface PedidoItemRequest { productoId: number; cantidad: number; }

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private http = inject(HttpClient);

  crear(items: PedidoItemRequest[], metodoPago: MetodoPago): Observable<PedidoResponse> {
    return this.http.post<PedidoResponse>(`${environment.apiUrl}/pedidos`, { items, metodoPago });
  }
  misPedidos(): Observable<PedidoResponse[]> {
    return this.http.get<PedidoResponse[]>(`${environment.apiUrl}/pedidos/mis-pedidos`);
  }
  obtener(id: number): Observable<PedidoResponse> {
    return this.http.get<PedidoResponse>(`${environment.apiUrl}/pedidos/${id}`);
  }
  cancelar(id: number): Observable<PedidoResponse> {
    return this.http.patch<PedidoResponse>(`${environment.apiUrl}/pedidos/${id}/cancelar`, {});
  }
  descargarBoleta(id: number): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/pedidos/${id}/boleta`, { responseType: 'blob' });
  }
}