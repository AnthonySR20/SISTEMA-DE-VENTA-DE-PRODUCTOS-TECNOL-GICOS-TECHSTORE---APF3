# Manual técnico — TechStore

## 1. Arquitectura

```text
Angular 21 (SPA)
  ├─ core/models        DTOs TypeScript
  ├─ core/services      AuthService, AdminService, PromoService, ...
  ├─ core/interceptors  authInterceptor (Bearer + 401)
  ├─ core/guards        authGuard, adminGuard, guestGuard
  ├─ features           catálogo, carrito, pedidos y panel admin
  └─ shared             navbar, not-found, promo-modal
        │ HTTP JSON / Authorization: Bearer <JWT>
        ▼
Spring Boot 4.1.1
  ├─ controller   REST + @PreAuthorize
  ├─ service      reglas de negocio + @Transactional
  ├─ repository   Spring Data JPA (JPQL y derived queries)
  ├─ entity       JPA + enums
  ├─ security     JwtService, filtro, entry point, denegado
  ├─ config       SecurityConfig, CORS, OpenAPI, DataInitializer
  └─ exception    @RestControllerAdvice
        ▼
PostgreSQL (prod) / H2 (tests)
```

## 2. Decisiones técnicas

| Decisión                                         | Motivo                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| JWT HS256 stateless                              | Autenticación sin sesiones; escalable en Render/Railway                                      |
| `jjwt-gson` en vez de `jjwt-jackson`             | Spring Boot 4 usa Jackson 3; evita conflicto de clases                                       |
| DTO `record` en backend e interfaces en frontend | No exponer entidades JPA ni acoplar capas                                                    |
| `BigDecimal` para precios/descuentos             | Evita errores de coma flotante; redondeo `HALF_UP` a 2 decimales                             |
| `@PreAuthorize` + guards Angular                 | Doble control: servidor y navegación                                                         |
| Borrado lógico de productos con historial        | Preserva integridad de pedidos antiguos                                                      |
| Promoción con flag en `Usuario`                  | Permite aplicar descuento solo en la primera compra y restaurarlo al cancelar                |
| Popup de invitado con `localStorage`             | Una sola aparición por navegador sin depender de backend                                     |
| Pagos simulados                                  | Alcance del proyecto: no se integra pasarela real, pero se registra pago, boleta y anulación |
| Swagger desactivado en `prod`                    | Reduce superficie pública; se activa con `SPRINGDOC_ENABLED=true` solo para revisión         |
| Secretos por variables de entorno                | No hay contraseñas reales en el repositorio; rotar las que estuvieron en historial           |

## 3. Reglas de negocio implementadas

- Registro público → `CLIENTE`, `activo=true`, `promocionDisponible=true`, password BCrypt.
- Usuario inactivo → `401` al autenticar.
- Email único → `409`; validaciones → `400` con errores por campo.
- Producto inactivo o stock insuficiente → excepción de negocio; el backend calcula subtotal, descuento y total.
- Promoción: `Rol.CLIENTE` + `promocionDisponible=true` → descuento de `PROMOCION_PORCENTAJE` (defecto 20) en la primera compra; se marca como usada tras generar la boleta.
- Cancelación de pedido con descuento → devuelve stock, anula el pago y restaura `promocionDisponible`.
- ADMIN no puede auto-desactivarse, auto-cambiar rol ni eliminarse; tampoco puede dejar al último ADMIN activo.
- Categoría con productos no se elimina; producto con pedidos se desactiva.
- Boleta PDF se genera automáticamente al pagar y se descarga desde el panel admin.

## 4. Endpoints principales

Prefijo `/api`.

- `POST /auth/registro`, `POST /auth/login`, `GET /auth/perfil`.
- `GET /categorias`, `GET /productos`, `GET /productos/{id}` (públicos).
- `POST /productos`, `PUT /productos/{id}`, `DELETE /productos/{id}` (ADMIN).
- `POST /pedidos`, `GET /pedidos/mis-pedidos`, `GET /pedidos/{id}`, `PATCH /pedidos/{id}/cancelar`.
- `GET /admin/pedidos`, `PATCH /admin/pedidos/{id}/estado`, `PATCH /admin/pedidos/{id}/entregar`, `GET /admin/pedidos/{id}/boleta`.
- `GET/POST/PUT/PATCH/DELETE /admin/usuarios[/{id}]`.
- `GET /admin/reportes/resumen`, `/top-productos`, `/ventas-por-categoria`, `/stock-bajo`.
- `GET/POST /admin/inventario/movimientos`, `GET /admin/inventario/productos/{id}/movimientos`.
- `GET/POST/PUT/DELETE /admin/banners[/{id}]`.
- `GET /configuracion` (público), `PUT /configuracion` (ADMIN).
- `GET /actuator/health`.

Colección Postman: `docs/postman/TechStore.postman_collection.json` (variable `{{token}}` se guarda tras el login).

## 5. Verificación

```bash
./mvnw test                       # 21 tests backend
cd frontend
npm install
npm test                          # 6 archivos / 25 tests Vitest + jsdom
npm run build                     # bundle de producción
```

Perfil de test H2: `jdbc:h2:mem:techstore;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE`. Se quitó `MODE=PostgreSQL` porque Hibernate generaba `BLOB` y H2 en modo PostgreSQL no reconoce ese tipo; el flujo JPQL funciona igual.

## 6. Despliegue

Despliegue ejecutado y operativo:

1. PostgreSQL gestionado (Neon/Railway/Render).
2. Backend Render/Railway con Dockerfile y variables de `.env.example`.
3. Frontend Vercel/Netlify con `apiUrl` real en `environment.prod.ts`.
4. Actualizar `CORS_ORIGINS` y redeploy backend.
5. Ver checklist en `docs/DESPLIEGUE.md`.

URLs públicas verificadas: frontend https://techstore-frontend-two.vercel.app y backend https://techstore-backend-74yp.onrender.com (health: `/actuator/health`).

## 7. Puntos para sustentar

- Flujo completo Angular → JWT → Spring Boot → JPA → PostgreSQL/H2.
- Cálculo del descuento en backend, nunca en frontend.
- Guardar el snooze de 3 min del popup invitado en `localStorage` (`techstore_promo_snooze_hasta`); la **×** no persiste y el flag de promoción vive en BD.
- Seguridad en dos capas: `authInterceptor`/guards y `@PreAuthorize`.
- Tests unitarios, integración y de UI con textos exactos.
- Limitación declarada: pagos simulados; despliegue ejecutado y verificado en Vercel/Render/Neon.
