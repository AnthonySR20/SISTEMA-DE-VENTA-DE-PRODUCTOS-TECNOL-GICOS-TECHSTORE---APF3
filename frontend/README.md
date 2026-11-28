# Frontend TechStore

SPA de Angular 21 para el sistema de venta de productos tecnológicos: catálogo, carrito, pagos simulados, boletas PDF, autenticación JWT y panel administrativo.

## Ejecución local

```bash
npm install
npm start
```

Abre `http://localhost:4200`. La API debe estar disponible en `http://localhost:8080/api` o en la URL configurada en `src/environments/environment.ts`.

## Verificación

```bash
npm test
npm run build
npx prettier --check "src/**/*.{ts,html,scss,json}"
```

## Producción

La URL productiva de la API se define en `src/environments/environment.prod.ts`. Vercel/Netlify usa `vercel.json`/`netlify.toml` para redirigir las rutas SPA a `index.html`. La promoción de bienvenida, el snooze de 3 minutos, la imagen del popup y el porcentaje mostrado se controlan desde `PromoService`; el porcentaje por defecto llega desde el backend (`PROMOCION_PORCENTAJE`).

Más detalles en `../docs/DESPLIEGUE.md` y `../docs/MANUAL_USUARIO.md`.
