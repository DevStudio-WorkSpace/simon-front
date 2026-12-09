-- Migración: 2026-12-09_services_state_cotizar
-- Motivo: el admin (Servicios de hoy → Editar servicio) permite el estado "Cotizar",
--         pero services_state_check no lo acepta y el guardado falla con
--         "new row for relation services violates check constraint services_state_check".
--         Lo usa ServicesEditor / ServiceEditor.
-- Reversa: volver a crear la restricción sin 'cotizar'. Antes hay que cambiar a otro
--          estado los servicios que ya tengan 'cotizar', o la reversa fallará.

alter table public.services drop constraint if exists services_state_check;

alter table public.services
  add constraint services_state_check
  check (state = any (array[
    'atendiendo'::text,
    'programado'::text,
    'espera_repuesto'::text,
    'sin_tecnico'::text,
    'terminado'::text,
    'cotizar'::text
  ]));
