-- Catálogo de juegos, puntuaciones y vistas de ranking (specs/06).

create table public.games (
  id text primary key,
  title text not null,
  short text not null,
  long text not null,
  cat text not null check (cat in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  cover text not null,
  color text not null check (color in ('cyan', 'magenta', 'green', 'yellow')),
  playable boolean not null default false,
  sort_order int not null
);

create table public.scores (
  id bigint generated always as identity primary key,
  game_id text not null references public.games (id),
  player text not null check (char_length(player) between 1 and 10 and player = upper(btrim(player))),
  score int not null check (score between 0 and 10000000),
  created_at timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);
create index scores_created_at_idx on public.scores (created_at desc);

create view public.games_with_stats with (security_invoker = true) as
  select g.*, max(s.score) as best, count(s.id)::int as plays
  from public.games g
  left join public.scores s on s.game_id = g.id
  group by g.id;

create view public.game_leaderboard with (security_invoker = true) as
  select distinct on (game_id, player) game_id, player, score, created_at
  from public.scores
  order by game_id, player, score desc, created_at;

create view public.global_leaderboard with (security_invoker = true) as
  select player, sum(score)::int as score, max(created_at) as created_at
  from public.game_leaderboard
  group by player;

create view public.top_today with (security_invoker = true) as
  select player, sum(score)::int as score, max(created_at) as created_at
  from (
    select distinct on (game_id, player) game_id, player, score, created_at
    from public.scores
    where created_at > now() - interval '24 hours'
    order by game_id, player, score desc, created_at
  ) best_today
  group by player;

alter table public.games enable row level security;
alter table public.scores enable row level security;

create policy "catálogo público" on public.games for select to anon, authenticated using (true);
create policy "puntuaciones públicas" on public.scores for select to anon, authenticated using (true);
create policy "guardar en juegos jugables" on public.scores for insert to anon, authenticated
  with check (exists (select 1 from public.games g where g.id = game_id and g.playable));

revoke all on public.games, public.scores, public.games_with_stats, public.game_leaderboard,
  public.global_leaderboard, public.top_today from anon, authenticated;
grant select on public.games, public.scores, public.games_with_stats, public.game_leaderboard,
  public.global_leaderboard, public.top_today to anon, authenticated;
-- Solo estas columnas: id y created_at los pone la base.
grant insert (game_id, player, score) on public.scores to anon, authenticated;

insert into public.games (id, title, short, long, cat, cover, color, playable, sort_order) values
  ('bloque-buster', 'BLOQUE BUSTER', 'Rebota la pelota y destruye muros de neón.', 'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?', 'ARCADE', 'cover-bricks', 'cyan', false, 1),
  ('caida', 'CAÍDA', 'Encaja las piezas antes de que el techo te aplaste.', 'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.', 'PUZZLE', 'cover-tetro', 'magenta', false, 2),
  ('serpentina', 'SERPENTINA', 'Crece sin morder tu propia cola.', 'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.', 'ARCADE', 'cover-snake', 'green', false, 3),
  ('gloton', 'GLOTÓN', 'Devora puntos y escapa de los fantasmas.', 'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.', 'ARCADE', 'cover-glot', 'yellow', false, 4),
  ('invasores', 'INVASORES', 'Defiende el planeta de filas alienígenas.', 'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.', 'SHOOTER', 'cover-invaders', 'green', false, 5),
  ('rocas', 'ROCAS', 'Pulveriza asteroides en gravedad cero.', 'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Cuidado con los OVNIs en el horizonte.', 'SHOOTER', 'cover-rocas', 'yellow', false, 6),
  ('ranaria', 'RANARIA', 'Cruza la autopista de pixeles.', 'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.', 'ARCADE', 'cover-rana', 'green', false, 7),
  ('duelo-pixel', 'DUELO PIXEL', 'Dos paletas. Una pelota. Reflejos máximos.', 'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.', 'VERSUS', 'cover-duelo', 'cyan', false, 8),
  ('asteroides', 'ASTEROIDES', 'Sobrevive al campo de rocas y suma puntos.', 'Rota con ← →, propulsa con ↑ y dispara con Espacio. Cada roca se parte al recibir un impacto: la grande vale 20 puntos, la mediana 50 y la pequeña 100. Atrapa el power-up 3x para disparar en abanico durante 5 segundos.', 'SHOOTER', 'cover-asteroides', 'magenta', true, 9);
