# antsvws-frontend

Frontend de ANTSV. Angular 17 (NgModule) + PrimeNG 17.2 + PrimeFlex, con el layout Ultima
heredado del template original, ya limpio de los módulos de MINNA.

Incluye el módulo **Aptitud psicofísica**:
- **Consulta de evaluados**: registros transmitidos por las EPSM, con detalle, fotografía, firmas,
  visor y descarga del PDF, verificación de integridad (SHA-256) y exportación a Excel.
- **Log de transmisiones** (RF.OT7.6): cada intento, exitoso o fallido, con EPSM, equipo,
  fecha y hora, resultado de la validación y respuesta emitida.

## Requisitos

- Node.js 18.19+ o 20 LTS (`node -v`)
- Backend `antsv-webservices` corriendo en `http://localhost:8080/antsv`

## Primer uso

```bash
npm install     # solo la primera vez (crea node_modules)
npm start       # http://localhost:4200
```

`npm start` usa `proxy.config.json`: todo lo que empiece con `/antsv` se envía al backend,
así que no hace falta configurar CORS en desarrollo.

Usuarios de prueba (migraciones del backend):

| Usuario | Clave | Ve |
|---|---|---|
| `admin` | `Antsv2026!` | Todo el módulo, todas las EPSM |
| `epsm.sanlucas` | `Epsm2026!` | Nada del módulo: solo tiene `ROLE_EPSM` (transmitir) |

Para probar como personal de una EPSM, asignar `ROLE_EPSM_CONSULTA` y/o `ROLE_EPSM_AUDITOR`
a un usuario con `codigo_epsm` (ejemplo comentado en `V6__perfiles_consulta_psicofisico.sql`).

## Compilar para producción

```bash
npm run build          # genera dist/antsvws-frontend
```

Las URLs usan `#` (`/#/psicofisico/resultados`), así que el contenido de `dist/antsvws-frontend`
se puede publicar en cualquier servidor web sin reglas de reescritura. El servidor debe
reenviar `/antsv/` al backend. Ejemplo con nginx:

```nginx
location / {
    root /var/www/antsvws-frontend;
    try_files $uri $uri/ /index.html;
}
location /antsv/ {
    proxy_pass http://127.0.0.1:8080/antsv/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

Los tokens se guardan en cookies `Secure`: fuera de `localhost` el sitio debe servirse por https.

## Estructura

```
src/app/
  app.module.ts / app-routing.module.ts
  app.component.*            raíz
  app.main.component.*       layout (topbar + menú + contenido)
  app.topbar.component.*     breadcrumb, búsqueda, usuario y cierre de sesión
  app.menu.component.*       menú lateral (cada módulo aporta su sección)
  app.menuitem.component.ts  ítem de menú (template Ultima)
  app.breadcrumb.*           migas de pan
  login/                     inicio de sesión contra /antsv/auth/login
  home/                      bienvenida con accesos según permisos
  psicofisico/               módulo de aptitud psicofísica
  shared/
    guards/                  sesionGuard (exige sesión), permisoGuard (exige permiso)
    models/                  contratos de la API y de la sesión
    services/                auth, almacenamiento, permisos, interceptores, búsqueda de menú
    styles/_brand-tokens.scss  paleta de colores
src/assets/
  layout/                    CSS, fuentes e imágenes del layout
  layout/images/antsv-logo.svg   logo PROVISORIO: reemplazar por el oficial
  theme/indigo/              tema PrimeNG
  sass/                      fuentes SCSS del layout y del tema (para recompilarlos)
```

## Seguridad en el frontend

- **Sesión**: `POST /antsv/auth/login` devuelve tokens y usuario (roles, permisos, `codigoEpsm`).
  El access token va en cada petición (`AuthorizationHeaderInterceptor`).
- **Renovación**: ante un 401, `RefreshTokenInterceptor` llama a `/antsv/auth/refresh` una sola
  vez aunque fallen varias peticiones juntas (el backend rota el refresh token) y reintenta.
  Si la renovación falla, vuelve al login.
- **Cierre de sesión**: `POST /antsv/auth/logout` invalida ambos tokens en el backend.
- **Permisos**: menú, rutas y botones se muestran según los códigos `recurso:accion`.
  Es solo presentación: la autorización real la hace el backend con `@PreAuthorize`, y el
  alcance por EPSM lo aplica `AlcanceEpsm`.

## Agregar un módulo nuevo

1. Crear `src/app/<modulo>/` con su `NgModule`, componentes y servicios
   (usar `psicofisico/` como referencia).
2. Importar el módulo en `app.module.ts`.
3. Sumar sus rutas en `app-routing.module.ts`, dentro de `children`, con
   `canActivate: [permisoGuard]` y `data: { permiso: '...' }`.
4. Sumar su sección de menú en `app.menu.component.ts` (ver `psicofisico/psicofisico.menu.ts`).

## Personalización visual

- Colores: `src/app/shared/styles/_brand-tokens.scss`.
- Logo: reemplazar `src/assets/layout/images/antsv-logo.svg` (mismo nombre) o cambiar la ruta
  en `app.menu.component.ts` y `login/login.component.html`.
