# Página de Carlos Drombo

- `index.html`, `img/`: página original.
- `panel/`: editor visual. Sin configurar Supabase funciona en modo de prueba (guarda en el navegador).
- `herramientas/construir.mjs`: al publicar, junta la página original con los cambios de Carlos y genera `dist/`.
- `supabase/migrations/`: tablas, permisos e imágenes.

`npm run build` genera el sitio. `npm test` corre las pruebas (necesitan Chrome; se indica con `CHROME=/ruta`).

## Abrirlo en la computadora

Con Node.js 22 o más nuevo: en Windows, doble clic en `abrir-panel.bat`; en otros sistemas, `npm install` y `npm run local`. Usa el proyecto real de Supabase. Lo publicado se ve en la página local al cerrar y volver a abrir.

## Activar las cuentas

1. Crear un proyecto de Supabase y aplicar la migración.
2. Autorizar el correo de quien edita: `insert into public.editores values ('correo@ejemplo.com');` (en minúsculas).
3. En Authentication > URL Configuration, agregar la dirección del panel (`https://dominio/panel/`).
4. Dejar activa la confirmación de correo. El correo incluido en Supabase solo envía a miembros del equipo; para que lleguen los mensajes de confirmación y de contraseña hay que configurar un SMTP propio.
5. `SUPABASE_URL` y `SUPABASE_CLAVE` están en `supabase/publico.env` (la clave publicable, nunca la secreta).
6. Crear en el hosting un enlace de publicación (en Cloudflare Pages, Settings > Build > Add deploy hook) y guardarlo: `update public.ajustes set gancho_publicacion = 'https://...';`

El panel abre en un menú guiado (`panel/panel.js`); los diseños para agregar apartados están en `panel/disenos.js`.

Si un apartado ya fue editado en el panel, los cambios posteriores a ese apartado en `index.html` no se ven hasta que en el panel se use "Volver a la versión original". El formulario y el autodiagnóstico siempre salen de `index.html`.
