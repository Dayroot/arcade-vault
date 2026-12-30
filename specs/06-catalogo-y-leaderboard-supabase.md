# 06 — Catálogo y leaderboard en Supabase

**State:** Implemented
**Depends on:** 01, 04, 05
**Date:** 2026-12-29

**Objective:** Guardar el catálogo de juegos y las puntuaciones en Supabase, y mostrarlos con un ranking global, un ranking por juego y una página que lista el catálogo.

**Cambio posterior (2026-12-29):** el catálogo conserva solo los juegos implementados (hoy, `asteroides`). La migración `20261230043523_keep_only_playable_games.sql` borra los otros 8. Donde esta spec dice «9 juegos», describe la siembra inicial.

## Scope

**Incluido:**

- Tablas `games` y `scores` con RLS, vistas de ranking y siembra de los 9 juegos.
- Todas las pantallas leen el catálogo de Supabase: home, `/games`, ficha, reproductor y salón de la fama.
- Página nueva `/games/list`: tabla con todos los juegos y sus metadatos, enlazada desde `/games`.
- Ranking global y ranking por juego en `/hall-of-fame`.
- Puntuaciones reales en la ficha del juego y en los bloques «Últimas puntuaciones» y «Top jugadores · hoy» del home.
- Guardado de la puntuación de Asteroides en Supabase desde el modal de fin de juego.
- Actualización de las pruebas e2e y de las capturas afectadas.

**Fuera de alcance:**

- Autenticación real. `useSessionUser` sigue siendo el nombre guardado en `localStorage`.
- Validación anti-trampas de las puntuaciones.
- Editar o borrar juegos y puntuaciones desde la aplicación.
- Migrar las puntuaciones antiguas de `localStorage.av_scores`.
- Orden, filtros o paginación en `/games/list`.
- Tiempo real (Realtime).
- Lógica de juego para los otros 8 juegos.
- Contar partidas jugadas que no guardan puntuación.

## Data model

Migración `supabase/migrations/<timestamp>_games_and_scores.sql`:

**Tabla `games`**

| Columna      | Tipo y reglas                                               |
| ------------ | ----------------------------------------------------------- |
| `id`         | `text`, clave primaria (`asteroides`, `caida`, …)           |
| `title`      | `text not null`                                             |
| `short`      | `text not null`                                             |
| `long`       | `text not null`                                             |
| `cat`        | `text not null`, `ARCADE`, `PUZZLE`, `SHOOTER` o `VERSUS`   |
| `cover`      | `text not null`, clase CSS de `app/globals.css`             |
| `color`      | `text not null`, `cyan`, `magenta`, `green` o `yellow`      |
| `playable`   | `boolean not null default false`, `true` solo en asteroides |
| `sort_order` | `int not null`, conserva el orden actual de `GAMES`         |

**Tabla `scores`**

| Columna      | Tipo y reglas                                                                   |
| ------------ | ------------------------------------------------------------------------------- |
| `id`         | `bigint` identity, clave primaria                                               |
| `game_id`    | `text not null`, referencia a `games(id)`                                       |
| `player`     | `text not null`, de 1 a 10 caracteres, en mayúsculas y sin espacios en extremos |
| `score`      | `int not null`, entre 0 y 10000000                                              |
| `created_at` | `timestamptz not null default now()`                                            |

**Vistas** (todas con `security_invoker = true`):

| Vista                | Contenido                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `games_with_stats`   | Columnas de `games`, `best` (máximo score, `null` sin datos) y `plays` (puntuaciones guardadas). |
| `game_leaderboard`   | Mejor score de cada jugador en cada juego, con su fecha.                                         |
| `global_leaderboard` | Por jugador, suma de su mejor score en cada juego, y fecha de la más reciente de esas marcas.    |
| `top_today`          | Igual que `global_leaderboard`, solo con puntuaciones de las últimas 24 horas.                   |

**Permisos (rol `anon` y `authenticated`):**

- `select` en `games`, `scores` y las vistas.
- `insert` en `scores`, solo si el juego tiene `playable = true` (política RLS).
- Sin `insert`, `update` ni `delete` en `games`. Sin `update` ni `delete` en `scores`.

**Tipos en `lib/data.ts`:**

- `Game` añade `playable: boolean`, cambia `best` a `number | null` y `plays` a `number`.
- Se conservan `GameCategory`, `NeonColor`, `SessionUser` y `CATS`.
- Se eliminan `GAMES`, `PLAYERS`, `seededScores`, `ScoreRow`, `RECENT_SCORES` y `TOP_TODAY`.

Las lecturas viven en `lib/queries.ts` y usan el cliente de servidor de `lib/supabase/server.ts`. El guardado usa el cliente de navegador de `lib/supabase/client.ts`.

## Comportamiento

**Salón de la fama (`/hall-of-fame`)**

- Pestaña nueva `GLOBAL`, la primera y activa por defecto. Después, una pestaña por juego.
- Podio con los 3 primeros y tabla con los 12 primeros. Con menos de 3 jugadores se muestran solo los puestos que existen.
- Sin puntuaciones: mensaje «SÉ EL PRIMERO».
- Con usuario en sesión y con marca en la pestaña activa, fila «TU MEJOR MARCA» con su puesto real. Sin marca, la fila no aparece.

**Ficha (`/games/[id]`)**

- «Mejores puntuaciones»: 10 primeros de `game_leaderboard`, o «SÉ EL PRIMERO».
- «Mejor global» y «Partidas» salen de `games_with_stats`. Sin datos: `—` y `0`.

**Home**

- «Últimas puntuaciones»: las 7 más recientes, con el color de su juego y tiempo relativo («hace 5 min»).
- «Top jugadores · hoy»: 5 primeros de `top_today`. La barra es proporcional al puntaje del primero.
- Sin datos, cada bloque muestra «SÉ EL PRIMERO».

**Catálogo (`/games/list`)**

- Columnas: título, categoría, descripción corta, mejor score, partidas, jugable (sí/no) y botón a la ficha.
- En pantallas angostas no hay scroll horizontal de la página.

**Modal de fin de juego**

- Sin sesión: campo de nombre vacío. «GUARDAR PUNTUACIÓN» está deshabilitado mientras no haya nombre.
- Con sesión: sin campo, se muestra y se guarda el nombre del usuario.
- El nombre se guarda en mayúsculas, sin espacios en los extremos y con un máximo de 10 caracteres.
- Mientras guarda, el botón está deshabilitado.
- Si falla: mensaje de error y se puede reintentar.
- En juegos con `playable = false` no hay opción de guardar.

**Fallo de lectura**

- Si Supabase no responde, `app/error.tsx` muestra un mensaje y un botón para reintentar.

## Implementation plan

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de fetching de datos, caché (Cache Components), `generateStaticParams` y manejo de errores (ver `AGENTS.md`). La pestaña global, los estados vacíos y `/games/list` se diseñan con `/frontend-design`.

1. Crear la migración con tablas, vistas, permisos, RLS y siembra de los 9 juegos. Aplicarla al proyecto Supabase y revisar los avisos de seguridad.
2. Crear `lib/queries.ts` con las lecturas de catálogo y rankings, y `app/error.tsx`.
3. Pasar el catálogo a Supabase: home, `/games` (página de servidor más un componente cliente para búsqueda y chips), ficha, reproductor (recibe el juego por props), `GameCard` y salón de la fama. Cada lectura va dentro de `<Suspense>`. Eliminar `GAMES`.
4. Crear `app/games/list/page.tsx` y el enlace desde `/games`.
5. En `components/GamePlayer.tsx`, guardar en `scores` en lugar de `localStorage`, con las reglas del modal.
6. Mostrar rankings reales en `/hall-of-fame`, incluida la pestaña `GLOBAL`.
7. Mostrar puntuaciones reales en la ficha.
8. Mostrar puntuaciones reales en el home. Eliminar el mock restante de `lib/data.ts`.
9. Actualizar las pruebas e2e: interceptar el `insert` para no escribir en la base, enmascarar en la captura del home los bloques con datos vivos, añadir `tests/e2e/leaderboard.spec.ts` y regenerar las capturas.

## Acceptance criteria

- [x] `games` tiene 9 filas y solo `asteroides` tiene `playable = true`.
- [x] Cambiar un título en la tabla `games` se ve en la aplicación al recargar, sin recompilar.
- [x] Con la clave publishable, `update` y `delete` sobre `games` y `scores` no modifican filas.
- [x] Con la clave publishable, insertar en `games` falla.
- [x] Insertar una puntuación de un juego no jugable, negativa, mayor que 10000000 o sin nombre falla.
- [x] `/games/list` lista los 9 juegos con las columnas definidas y se llega desde `/games`.
- [x] Sin sesión, terminar Asteroides pide nombre y guarda una fila en `scores`.
- [x] Con sesión, terminar Asteroides no pide nombre y guarda el del usuario.
- [x] Sin conexión al guardar, el modal muestra el error y permite reintentar.
- [x] La puntuación guardada aparece en la ficha, el salón de la fama y el home.
- [x] Un jugador con dos puntuaciones en un juego aparece una sola vez, con la mayor.
- [x] La pestaña `GLOBAL` muestra la suma del mejor score de cada juego por jugador.
- [x] Un juego sin puntuaciones muestra «SÉ EL PRIMERO», `—` y `0`.
- [x] `grep -rE "GAMES|seededScores|RECENT_SCORES|TOP_TODAY|av_scores" app components lib` no devuelve resultados.
- [x] En 390 px no hay scroll horizontal en `/games/list` ni en `/hall-of-fame`.
- [x] Ejecutar `npm run test:e2e` no crea filas en `scores`.
- [x] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Una sola spec** — decisión del usuario; se descarta separar catálogo y puntuaciones.
- **Supabase para juegos y puntuaciones** — decisión del usuario; se descarta empezar solo con `localStorage`.
- **Todas las pantallas leen `games`** — una sola fuente; se descarta mantener `GAMES` en el código.
- **Solo datos reales** — sin mock ni filas sembradas en `scores`.
- **Ranking global = suma del mejor score por juego** — simple; se descartan los puntos por posición y la lista mezclada de scores individuales. Los juegos con puntajes altos pesan más.
- **Una fila por jugador en cada ranking** — evita que un jugador ocupe toda la tabla.
- **Jugador identificado por nombre** — no hay autenticación; dos personas con el mismo nombre comparten marca.
- **Nombre del usuario en sesión si existe** — decisión del usuario, aunque la sesión aún es simulada.
- **`insert` directo desde el navegador con RLS** — se descarta una Server Action: no añade seguridad sin autenticación.
- **Solo juegos jugables guardan puntuación** — los demás son maquetas y llenarían la tabla de ceros.
- **«Hoy» = últimas 24 horas** — evita elegir una zona horaria.
- **`best` y `plays` calculados** — se descartan los valores inventados. `plays` cuenta puntuaciones guardadas.
- **`av_scores` se ignora** — no hay migración de datos locales.

## Identified risks

- **Puntuaciones falsificables:** cualquiera con la clave publishable puede insertar. Las restricciones solo limitan rango y formato. Se resuelve con autenticación y validación en otra spec.
- **`cacheComponents` activo:** las lecturas usan `cookies()` y deben ir dentro de `<Suspense>`. `generateStaticParams` de ficha y reproductor deja de tener el catálogo en el código y hay que ajustarlo o quitarlo.
- **Build y pruebas dependen de Supabase:** un proyecto pausado rompe las pantallas. Los datos vivos hacen inestables las capturas si no se enmascaran.
- **Límite de filas:** la API devuelve hasta 1000 filas; el puesto de un jugador por debajo de ese límite no se muestra.

## What is **not** in this spec

- Autenticación real.
- Anti-trampas.
- Juegos nuevos jugables.
- Administración del catálogo desde la aplicación.
