-- El catálogo solo lista juegos implementados; cada juego nuevo se añade con su migración.
delete from public.games where not playable;
