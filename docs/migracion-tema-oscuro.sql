-- Tema visual de la pantalla principal (usado por /admin y /).
-- Ejecutar una sola vez en el SQL Editor de Supabase (opcional).
--
-- El tema ya funciona sin esta migración: se guarda en una fila oculta de
-- music_control (<codigo>__theme) y la TV lo recibe en su sondeo de control.
-- Con esta columna, screen_control.theme pasa a ser la fuente principal y la
-- fila oculta queda como respaldo.

alter table public.screen_control
  add column if not exists theme text not null default 'light'
  check (theme in ('light', 'dark'));
