# Despliegue de GymTrack-TRL5

## Netlify

En Netlify, crear el sitio desde el repositorio GitHub `Jegax22/GymTrack-TRL5` con estos valores:

- Branch: `main`
- Base directory: `web`
- Build command: `npm run build`
- Publish directory: dejar el valor administrado por la integración oficial de Next.js; no usar `out`.
- Node.js: `22` (también se declara en `netlify.toml` mediante `NODE_VERSION`).

El archivo `netlify.toml` está en la raíz del repositorio. No se debe configurar `output: "export"`.

En Site configuration → Environment variables, agregar estas variables para Production (y Preview si se desea probar previews):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Usar los valores de Supabase Project Settings → Data API. No copiar el contenido de `web/.env.local` al repositorio.

## Supabase Auth

Después de que Netlify genere el dominio real del sitio, ir a Supabase Dashboard → Authentication → URL Configuration:

1. Definir **Site URL** con la URL HTTPS real de producción.
2. Mantener la URL local `http://localhost:3000` si se usa desarrollo local.
3. Agregar como **Redirect URL** la URL de producción terminada en `/auth/callback`.
4. Mantener también `http://localhost:3000/auth/callback` para desarrollo local.
5. No borrar otras URLs autorizadas hasta confirmar que no las usa otro entorno.

El registro solicita a Supabase el callback del despliegue proporcionado por Netlify (`DEPLOY_PRIME_URL` o `URL`). En desarrollo solo acepta `localhost` o `127.0.0.1`, por lo que no depende de un host arbitrario enviado por el cliente. El callback canjea el código de confirmación y envía al usuario a `/dashboard`; si falla, vuelve a `/login?error=auth-callback`.

La plantilla estándar de correo de confirmación de Supabase no requiere cambios: debe conservar `{{ .ConfirmationURL }}`. Si existe una plantilla personalizada, debe mantener esa variable para que Supabase incluya el enlace con el código que procesa `/auth/callback`.
