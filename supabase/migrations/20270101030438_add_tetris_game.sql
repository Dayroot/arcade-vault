-- Tetris en el catálogo (specs/07).
insert into public.games (id, title, short, long, cat, cover, color, playable, sort_order) values
  ('tetris', 'TETRIS', 'Encaja las piezas y limpia líneas antes de llegar al techo.', 'Mueve con ← →, rota con ↑ o X, baja con ↓ y suelta con Espacio. Limpiar 1, 2, 3 o 4 líneas vale 100, 300, 500 u 800 puntos por tu nivel. Cada 10 líneas subes de nivel y todo cae más rápido. Cuidado con la tuerca: su hueco central complica cualquier fila.', 'PUZZLE', 'cover-tetro', 'cyan', true, 10);
