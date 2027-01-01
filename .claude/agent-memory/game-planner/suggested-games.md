---
name: suggested-games
description: Índice de juegos ya sugeridos con fecha y decisión del usuario; consultar antes de proponer ideas para no repetir
metadata:
  type: project
---

Juegos sugeridos. Las fichas y el estado vigente están en `references/game-suggestions-to-do.md`, que manda si difieren.

- 2027-01-01: `duelo-pixel` (recomendado), `duelo-de-canones`, `invasores`. Sin decisión del usuario todavía.
- 2027-01-01 (segunda tanda, el usuario pidió dos ideas más): `buscaminas`, `ranaria`. Sin decisión todavía; `duelo-pixel` sigue siendo el recomendado.
- 2027-01-01 (tercera tanda, petición abierta sin preferencias): `estelas`, `cupula`, `cuatro-en-linea`. Sin decisión todavía; `duelo-pixel` sigue siendo el recomendado.
- 2027-01-01 (cuarta tanda, el usuario pidió 20 ideas; cinco por categoría). Sin decisión todavía; `duelo-pixel` sigue siendo el recomendado.
  - ARCADE: `alunizaje`, `rascacielos`, `gloton`, `ruta-neon`, `ascenso`.
  - PUZZLE: `fusion`, `tuberias`, `eco`, `triada`, `almacen`.
  - SHOOTER: `cerco-neon`, `lluvia-de-palabras`, `tiro-de-feria`, `oruga`, `tubo-estelar`.
  - VERSUS: `sumo-de-neon`, `flota-oculta`, `esgrima`, `reversi`, `tanques`.

**Why:** evita repetir ideas, también con otro nombre (Duelo Pixel es Pong, Estelas es Tron, Cúpula es Missile Command, Cuatro en línea es Connect Four, Alunizaje es Lunar Lander, Glotón es Pac-Man, Ascenso es Doodle Jump, Fusión es 2048, Tuberías es Pipe Mania, Eco es Simon, Tríada es Bejeweled, Almacén es Sokoban, Cerco Neón es Robotron, Oruga es Centipede, Tubo Estelar es Tempest, Flota Oculta es Battleship, Reversi es Othello, Tanques es Combat).

**How to apply:** antes de proponer, compara con esta lista. Las ideas de la maqueta inicial (`supabase/migrations/20261230042408_games_and_scores.sql`) se borraron del catálogo por no estar implementadas, no porque el usuario las descartara: todas están ya en la lista.
