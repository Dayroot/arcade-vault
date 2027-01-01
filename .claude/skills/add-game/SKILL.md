---
name: add-game
description: Implementa e integra un juego nuevo en Arcade Vault de principio a fin, como se hizo con Asteroides (specs 05 y 06) - spec corta, motor en TypeScript sobre canvas, portada, reproductor, fila en Supabase, ranking y pruebas e2e. Sirve con referencia (references/started-games/) y sin ella. Úsala siempre que pidan añadir, crear, portar, integrar o hacer jugable un juego en la plataforma ("agrega el tetris", "integra arkanoid", "quiero un snake", "el siguiente juego"), aunque no nombren la skill. No es para arreglar un juego ya integrado ni para cambiar otras pantallas.
argument-hint: '[juego o carpeta de referencia]'
---

# add-game: añadir un juego a Arcade Vault

Juego pedido: `$ARGUMENTS`

El juego modelo es Asteroides. Sus archivos son la fuente de verdad: si esta guía y el código difieren, manda el código.

- Motor: `lib/games/asteroids.ts`
- Reproductor: `components/GamePlayer.tsx`
- Catálogo y permisos: `supabase/migrations/*_games_and_scores.sql`
- Decisiones previas: `specs/05-juego-asteroides.md` y `specs/06-catalogo-y-leaderboard-supabase.md`

La ficha, el catálogo, el salón de la fama y el home leen de Supabase. Con la fila en `games`, el juego aparece en todos y no hay que tocar esas pantallas.

## Fase 1: Contexto y preguntas

1. Busca una spec previa de este juego en `specs/`. Si está `Approved`, salta a la fase 3. Si está `Draft`, retoma la fase 2. Si está `Implemented`, el juego ya existe: dilo y para.
2. Lista las referencias con `ls references/started-games/` y las ya portadas con `grep -rh "Port de references" lib/games/`.
3. Pregunta de dónde sale el juego con `AskUserQuestion`, salvo que el usuario ya lo haya dicho. Esta respuesta cambia el procedimiento. Opciones:
   - Cada carpeta de `references/started-games/` que falta por portar.
   - Referencia en otra ruta.
   - Sin referencia.
4. Lee la guía de esa rama y sigue sus preguntas:
   - Con referencia: [references/con-referencia.md](references/con-referencia.md)
   - Sin referencia: [references/sin-referencia.md](references/sin-referencia.md)
5. Cierra también estos datos comunes. Propón un valor para cada uno y pregunta solo lo dudoso:
   - **Ficha:** `id` (slug en español, sin tildes), `title`, `short`, `long` (con controles y puntuación reales), `cat` (`ARCADE`, `PUZZLE`, `SHOOTER` o `VERSUS`) y `color` (`cyan`, `magenta`, `green` o `yellow`).
   - **Portada:** `app/globals.css` conserva portadas sin uso de los juegos maqueta (`cover-tetro`, `cover-bricks`, `cover-snake`…). La migración inicial tiene sus nombres y textos. Si una encaja, reutilízala; corrige el texto si promete mecánicas que el juego no tiene.
   - **Puntuación:** entero de 0 a 10000000, o la base rechaza el guardado. El ranking global suma el mejor score de cada juego, así que una escala mucho mayor que la de los demás lo domina. Avisa si ocurre.

## Fase 2: Spec

El proyecto trabaja con specs: no escribas código sin una aprobada. Las skills `/spec` y `/spec-impl` solo las invoca el usuario; aquí se sigue el mismo ciclo sin repetir las preguntas.

1. Crea `specs/NN-juego-<id>.md` con el número siguiente, la fecha de `date +%F` y el estado `Draft`. Copia el formato y las secciones de la spec 05.
2. Incluye la ficha completa, los controles, las reglas y puntos, los colores, los archivos que cambian, la fila que se insertará en el Supabase remoto y criterios de aceptación verificables. Anota en «Fuera de alcance» lo que se descarta de la referencia o del clásico.
3. Muestra un resumen, pide aprobación y **para**. Cuando el usuario apruebe, en el archivo o por chat, deja el estado en `Approved` y sigue.

## Fase 3: Implementación

Antes de escribir código:

- Si hay cambios sin confirmar en git, muéstralos y pregunta qué hacer.
- Crea la rama `spec-NN-juego-<id>`, según `AutoCreateBranch` en `specs/.spec-config.yml`.
- Lee en `node_modules/next/dist/docs/` lo que vayas a usar (`AGENTS.md`). Para lo habitual bastan Client Components y Cache Components.

Sigue los pasos en orden. Cada uno deja la aplicación funcionando.

### 1. Reproductor preparado para varios juegos

Si `components/GamePlayer.tsx` todavía contiene `isAsteroids`, sigue [references/generalizar-reproductor.md](references/generalizar-reproductor.md). Solo ocurre una vez, con el segundo juego. Si ya existe `lib/games/index.ts`, pasa al paso 2.

### 2. Motor: `lib/games/<nombre>.ts`

Exporta `create<Nombre>(canvas, { onStateChange })`, que devuelve `setPaused`, `end`, `restart` y `destroy`. Reglas, con su motivo:

- **Canvas lógico de 800×600.** La pantalla CRT es 4:3 y el canvas la llena; otra proporción se deforma. Si el tablero es más estrecho, céntralo y usa los lados para el HUD.
- **Todo el estado dentro de la función**, nada mutable a nivel de módulo. Así una partida nueva no hereda datos de la anterior.
- **`destroy` deshace todo:** `requestAnimationFrame`, listeners, temporizadores y audio. Con `cacheComponents`, Next oculta la ruta y reejecuta los efectos; lo que quede vivo duplica el bucle.
- **Movimiento por `dt` en segundos, limitado a 0.05.** La velocidad no depende de los Hz y volver de otra pestaña no da un salto.
- **`onStateChange` al iniciar y solo cuando cambia un valor.** Avisar en cada frame repinta React 60 veces por segundo. El estado incluye al menos `score` y `status`. Terminar, por derrota o por victoria, siempre es `status: "gameover"`, porque eso abre el modal.
- **El HUD se dibuja solo en el canvas** (puntos, nivel, vidas o lo que aplique). El reproductor no lo repite.
- **Teclado:** `preventDefault` solo de las teclas del juego, solo con la partida en curso y nunca con el foco en un campo de texto. Limpia las teclas al pausar y en `blur`.
- **Pausa y reinicio son de React.** El motor no tiene tecla de pausa ni de reinicio: el botón quedaría desincronizado, y Espacio reiniciaría mientras se escribe el nombre.
- **`end()` termina con los puntos actuales**, y el canvas muestra `GAME OVER` y el puntaje.
- **Colores** leídos de las variables CSS (`--cyan`, `--magenta`, `--yellow`, `--green`), como en Asteroides.

Registra el motor en `lib/games/index.ts` con su `label` accesible, que describe los controles.

### 3. Portada

Si no se reutiliza una, diseña `.cover-<id>` en `app/globals.css` con `/frontend-design`. Debe distinguirse de las demás en miniatura. Usa CSS o un SVG en línea, como `.cover-asteroides`.

### 4. Pruebas

- `tests/e2e/player.spec.ts`: añade el `id` a la lista. Cubre lo común: canvas, guardado, error y salida.
- `tests/e2e/<id>.spec.ts`: una prueba de lo propio del juego. La vía simple es jugar unas teclas que suman puntos seguros, pulsar FIN y comprobar la puntuación del modal. Si los puntos dependen del azar, comprueba otra regla observable.
- Actualiza lo que depende del tamaño del catálogo: el stat de `home.spec.ts` y, en `leaderboard.spec.ts`, las filas, los jugables y las pestañas del salón.

Ninguna prueba escribe en la base: intercepta el `insert`, como hace la prueba común.

### 5. Fila en Supabase

Hazlo cuando `npx tsc --noEmit` y `npm run lint` pasen, porque el juego queda visible para todos al instante.

1. Revisa el catálogo actual con una lectura de `games`. Confirma que el `id` está libre y calcula `sort_order` como el máximo más uno.
2. Aplica la migración `add_<id>_game` con el MCP de Supabase. Solo es un `insert` en `public.games` con `playable = true`; las tablas, vistas y políticas ya sirven para cualquier juego. La aprobación de la spec cubre este `insert`. Cualquier otro cambio de esquema o de datos necesita permiso aparte.
3. Guarda el mismo SQL en `supabase/migrations/<version>_add_<id>_game.sql`, con la versión que devuelve `list_migrations`. Si no coinciden, el historial local y el remoto se separan.

Si el MCP no está disponible, deja el archivo SQL escrito, pide al usuario que lo aplique y no marques el juego como terminado.

## Fase 4: Verificación

1. Ejecuta `npm run build`, `npm run lint` y `npm run test:e2e`. La captura del home cambia al añadir una miniatura: mírala y regenérala con `npx playwright test home --update-snapshots`. Las capturas son locales y git las ignora.
2. Juega una partida en el navegador, no solo las pruebas. Comprueba controles, puntos, pausa sin saltos, fin natural, «JUGAR DE NUEVO», salir y volver (la velocidad no se duplica), y 390 px de ancho sin scroll horizontal. No guardes la puntuación: iría al ranking real y desde la aplicación no se puede borrar.
3. Comprueba que Asteroides sigue funcionando.
4. Marca en la spec cada criterio que hayas verificado. Cambia el estado a `Implemented` solo si se cumplen todos; si falta alguno, di cuál y por qué.
5. No hagas commit sin que lo pidan. Entrega un resumen: qué se añadió, qué se verificó y qué queda fuera.

## Límites

- Sin dependencias nuevas; el canvas y el DOM bastan. Si una parece imprescindible, pide permiso antes de instalarla.
- `references/` es de solo lectura.
- Un juego por ejecución. Controles táctiles, multijugador en línea o cambios de ranking van en otra spec.
