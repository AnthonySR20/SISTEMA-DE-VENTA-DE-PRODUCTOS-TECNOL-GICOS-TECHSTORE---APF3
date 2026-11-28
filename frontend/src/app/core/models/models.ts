export type Rol = 'ADMIN' | 'CLIENTE';
export type EstadoPedido =
  'PENDIENTE' | 'ACEPTADO' | 'EN_PREPARACION' | 'LISTO_PARA_RECOGER' | 'ENTREGADO' | 'CANCELADO';
export type EstadoPago = 'PENDIENTE' | 'PAGADO' | 'ANULADO';
export type MetodoPago = 'YAPE' | 'PLIN' | 'TARJETA' | 'TRANSFERENCIA';
export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'AJUSTE';

export interface AuthResponse {
  token: string;
  tipo: string;
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  promocionDisponible: boolean;
}
export interface RegistroRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface UsuarioResponse {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  activo: boolean;
  rol: Rol;
  fechaRegistro: string;
  promocionDisponible: boolean;
}
export interface UsuarioRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  rol: Rol;
}
export interface UsuarioUpdateRequest {
  nombre: string;
  apellido: string;
  email: string;
}
export interface CategoriaResponse {
  id: number;
  nombre: string;
  descripcion: string;
  padreId?: number | null;
  padreNombre?: string | null;
  subcategorias?: CategoriaResponse[];
}
export interface ProductoResponse {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  marca?: string | null;
  imagenUrl?: string | null;
  activo: boolean;
  categoriaId: number;
  categoriaNombre: string;
}
export interface ProductoRequest {
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  marca?: string | null;
  imagenUrl?: string | null;
  activo: boolean;
  categoriaId: number;
}
export interface DetallePedidoResponse {
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}
export interface PedidoResponse {
  id: number;
  usuarioId: number;
  cliente: string;
  clienteEmail?: string;
  fecha: string;
  estado: EstadoPedido;
  estadoPago: EstadoPago;
  metodoPago: MetodoPago | null;
  fechaPago?: string | null;
  fechaEntrega?: string | null;
  numeroBoleta?: string | null;
  subtotal?: number;
  descuento?: number;
  total: number;
  detalles: DetallePedidoResponse[];
}
export interface PageResponse<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
  ultima: boolean;
}
export interface ResumenReporte {
  totalVentas: number;
  totalPedidos: number;
  pedidosPendientes: number;
  pedidosPagados: number;
  pedidosCancelados: number;
  totalUsuarios: number;
  totalProductos: number;
}
export interface TopProducto {
  productoId: number;
  nombre: string;
  cantidadVendida: number;
  totalVendido: number;
}
export interface VentasPorCategoria {
  categoria: string;
  cantidadVendida: number;
  totalVendido: number;
}
export interface ProductoStockBajo {
  id: number;
  nombre: string;
  stock: number;
}
export interface ConfiguracionResponse {
  id: number;
  nombreTienda: string;
  descripcion: string;
  emailContacto: string;
  telefono: string;
  whatsapp: string;
  direccion: string;
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  promocionPorcentaje: number;
}
export interface BannerResponse {
  id: number;
  titulo: string;
  subtitulo: string;
  imagenUrl?: string | null;
  enlaceUrl?: string | null;
  textoBoton?: string | null;
  orden: number;
  activo: boolean;
}
export interface BannerRequest {
  titulo: string;
  subtitulo?: string | null;
  imagenUrl?: string | null;
  enlaceUrl?: string | null;
  textoBoton?: string | null;
  orden?: number | null;
  activo?: boolean | null;
}
export interface ConfiguracionRequest {
  nombreTienda?: string | null;
  descripcion?: string | null;
  emailContacto?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  direccion?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
}
export interface MovimientoRequest {
  productoId: number;
  tipo: TipoMovimiento;
  cantidad: number;
  motivo?: string | null;
}
export interface MovimientoResponse {
  id: number;
  productoId: number;
  productoNombre: string;
  tipo: TipoMovimiento;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo?: string | null;
  referenciaPedidoId?: number | null;
  fecha: string;
}
export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  mensaje: string;
  path: string;
}
