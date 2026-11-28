# Manual de usuario — TechStore

## 1. Acceso

1. Abre la SPA (local `http://localhost:4200` o la URL desplegada).
2. El catálogo público permite ver productos y categorías sin iniciar sesión.
   > Los ejemplos usan el 20% por defecto; al cambiar `PROMOCION_PORCENTAJE` el número se actualiza en popups y carrito.
3. Al cargar la SPA como visitante aparece el popup de invitado, también al recargar la página o abrir otra ventana:
   - Imagen promocional para animarte a registrarte.
   - Insignia: **20%**
   - Título: `¡Sí te registras obtienes una promoción del 20% de descuento!`
   - Texto: `Crea tu cuenta en TechStore y aprovecha este increíble beneficio.`
   - Botones: **Registrarme ahora**, **Más tarde** y la **×** de cerrar.
4. Si eliges **Más tarde**, el popup se oculta 3 minutos: al recargar o abrir otra ventana durante ese tiempo sigue oculto, y al cumplirse reaparece. Si eliges la **×**, se cierra sin temporizador: no regresa en esa página, pero vuelve a aparecer al recargar o abrir otra ventana. Si eliges **Registrarme ahora**, ve a registro.

## 2. Registro y bienvenida

1. En **Registro** completa nombre, apellido, email y contraseña (mínimo 8 caracteres).
2. El registro crea siempre el rol **CLIENTE** con `promocionDisponible=true`.
3. Tras registrarte aparece el popup de bienvenida:
   - Imagen promocional de bienvenida tras registrarte.
   - Insignia: **DESCUENTO**
   - Título: `¡Obtienes 20% de descuento de bienvenida a TechStore!`
   - Texto: `Gracias por registrarte. Disfruta de tu descuento en todas tus compras.`
   - Botones: **¡Conocer mi descuento!** (te lleva al catálogo) y la **×** de cerrar.
4. En el resumen del carrito verás el aviso: `¡Tienes 20% de descuento de bienvenida! Se aplicará en tu primer pedido.`

## 3. Comprar como CLIENTE

1. Inicia sesión con tu email y contraseña. Si vienes desde una página protegida, serás redirigido a ella después del login.
2. Explora **Catálogo**, filtra por nombre, categoría o rango de precio y abre el detalle del producto.
3. Agrega productos al carrito y ajusta cantidades.
4. En **Carrito** revisa el resumen:
   - `Subtotal`
   - `Descuento de bienvenida (20%)` cuando aplica
   - `Total`
5. Elige método de pago (**YAPE**, **PLIN**, **TARJETA** o **TRANSFERENCIA**). El pago es **simulado**: no se usa una pasarela externa.
6. Confirma el pedido. El sistema:
   - descuenta el stock,
   - marca el pago como `PAGADO`,
   - genera la boleta PDF automáticamente,
   - consume la promoción de primera compra.
7. En la confirmación verás la línea `Descuento aplicado: - S/ 20.00` cuando corresponde.
8. En **Mis pedidos** consulta el historial; desde el detalle puedes cancelar si el pedido aún no fue entregado.

> El descuento se aplica solo a la **primera compra**. Si cancelas un pedido que usó el descuento, la promoción se restaura automáticamente.

## 4. Panel administrativo

Ingresa con `admin@techstore.com` / la contraseña configurada y abre **Admin**.

| Pantalla      | Acciones                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------- |
| Dashboard     | KPIs de ventas y stock bajo                                                                  |
| Productos     | Crear/editar productos, incluidos `marca` e `imagenUrl`; desactivar los que tienen historial |
| Categorías    | Crear, editar y eliminar categorías sin productos                                            |
| Inventario    | Ver movimientos paginados, filtrar por producto y registrar entradas/salidas                 |
| Banners       | Crear, editar, activar y eliminar promociones del inicio                                     |
| Configuración | Editar nombre, descripción, email, teléfono, WhatsApp, dirección y redes                     |
| Pedidos       | Listar con filtros, cambiar estado, marcar entregado y descargar boleta                      |
| Usuarios      | Crear, editar, activar/desactivar, cambiar rol y eliminar                                    |
| Reportes      | Resumen, top productos, ventas por categoría y stock bajo                                    |

Reglas de seguridad en el panel:

- No puedes desactivar, cambiar el rol ni eliminar tu propio usuario.
- No puedes dejar al último administrador activo.
- Las rutas `/admin/**` y el guardián `adminGuard` redirigen a los clientes al inicio.

## 5. Errores comunes

| Situación                       | Causa                                             | Acción                                                           |
| ------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------- |
| `401` al entrar al panel        | Sesión vencida o usuario inactivo                 | Inicia sesión de nuevo                                           |
| `403` en una acción             | El usuario no es ADMIN                            | Usa una cuenta administradora                                    |
| No aparece el popup de invitado | Está pospuesto 3 min o hay una sesión iniciada    | Espera el tiempo o recarga si lo cerraste con la **×**           |
| No se aplica el descuento       | La promoción ya se usó o el pedido es de un ADMIN | Revisa el carrito; solo aplica a la primera compra de un CLIENTE |
| Carrito vacío tras recargar     | El carrito se guarda en el navegador              | Vuelve a agregar productos                                       |

## 6. Evidencias sugeridas para la sustentación

- Popup de invitado y popup de bienvenida con sus textos exactos.
- Carrito antes y después de aplicar el porcentaje configurado.
- Pedido creado con `descuento` y `total`.
- Cancelación con promoción restaurada.
- Pantallas Admin: Inventario, Banners y Configuración.
