# 04 — Integración base con Supabase

**State:** Implemented
**Depends on:** —
**Date:** 2026-12-29

**Objective:** Dejar la aplicación Next.js conectada al proyecto Supabase, con clientes de navegador y de servidor listos para usar, sin cambios visibles para el usuario.

## Scope

**Incluido:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Cliente de navegador en `lib/supabase/client.ts`.
- Cliente de servidor en `lib/supabase/server.ts`, con sesión basada en cookies.
- Variables de entorno en `.env.local`, documentadas en `.env.example`.
- Comprobación manual de que la URL y la clave responden.

**Fuera de alcance:**

- Login, registro, logout, confirmación de correo y recuperación de contraseña.
- `proxy.ts` para refrescar la sesión y protección de rutas (van con la spec de autenticación).
- Tablas, migraciones, políticas RLS y tipos generados de TypeScript.
- Puntuaciones, salón de la fama, leaderboard y mensajes de contacto en Supabase.
- Cambios en pantallas, en `lib/useSessionUser.ts` o en el uso de `localStorage`.
- Stack local con Supabase CLI.
- Cliente con `service_role` o secret key.

## Data model

Sin estructuras de datos nuevas: el proyecto Supabase sigue sin tablas.

Variables de entorno:

```bash
NEXT_PUBLIC_SUPABASE_URL=              # https://btmwrgmnxaahnubqikuf.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=  # clave publishable (sb_publishable_...)
```

Exportaciones:

```ts
// lib/supabase/client.ts
export function createClient(): SupabaseClient;

// lib/supabase/server.ts
export async function createClient(): Promise<SupabaseClient>;
```

## Implementation plan

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de variables de entorno, `cookies()` y Cache Components (ver `AGENTS.md`), y la guía vigente de Supabase para SSR con Next.js.

1. Instalar `@supabase/supabase-js` y `@supabase/ssr` (pedir permiso antes de instalar).
2. Agregar las dos variables a `.env.example` (sin valores). Completar `.env.local` con la URL y la clave publishable del proyecto.
3. Crear `lib/supabase/client.ts` con `createBrowserClient`.
4. Crear `lib/supabase/server.ts` con `createServerClient` y `await cookies()`, con `getAll`/`setAll`. `setAll` ignora el error al escribir cookies desde un Server Component.
5. Comprobar la conexión: `GET <URL>/auth/v1/settings` con el header `apikey: <publishable key>` responde 200.
6. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`.

## Acceptance criteria

- [x] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr` en `dependencies`.
- [x] Existen `lib/supabase/client.ts` y `lib/supabase/server.ts`, cada uno exporta `createClient`.
- [x] `.env.example` lista las dos variables nuevas sin valores.
- [x] `GET <URL>/auth/v1/settings` con los valores de `.env.local` responde 200.
- [x] `npm run build` y `npm run lint` terminan sin errores.
- [x] `npm run test:e2e` pasa sin regenerar capturas.
- [x] Ningún archivo versionado contiene la contraseña de la base de datos ni una secret key.

## Decisions taken and discarded

- **Solo la integración** — decisión del usuario: login y demás funciones quedan para otras specs.
- **`@supabase/ssr` desde el inicio** — el cliente de servidor con cookies evita rehacer la base al agregar autenticación; se descarta usar solo `@supabase/supabase-js`.
- **Clave publishable, no la `anon` legacy** — es el formato actual de Supabase.
- **Sin `proxy.ts` todavía** — sin sesiones no hay nada que refrescar.
- **Sin página ni ruta de prueba** — la conexión se comprueba con una petición manual; no se agrega código desechable.

## Identified risks

- **Los clientes no tienen consumidores todavía:** el build verifica tipos, pero no su comportamiento en ejecución; eso se valida en la primera spec que los use.
- **`cacheComponents` activo:** el cliente de servidor lee `cookies()`, así que quien lo use deberá hacerlo dentro de `<Suspense>`.
- **Versiones recientes:** Next.js 16.4.2 y la API de `@supabase/ssr` pueden diferir de ejemplos antiguos; seguir la documentación vigente.
