# Tablas de RP-TECH para SIMON

Para el equipo de `simon-front`. Fecha: 12 de diciembre de 2026.
Sacado de la base de RP-TECH, con las mismas migraciones que producción.

## Antes de empezar

- **Estas tablas ya existen en RP-TECH. No se crean de nuevo** ni en simon-admin ni en otro lado. El front se conecta a RP-TECH con sesión iniciada y lee y escribe aquí.
- **SIMON no tiene base propia.** Si falta una columna o una regla, se le pide a RP-TECH.
- **Columnas que pone la base:** `id`, `empresa_id`, `creado_en` y `actualizado_en`. No las envíen; lean el resultado con `.select()` después de guardar.
- **Todo pide sesión.** Sin sesión, la respuesta es `42501`. Qué puede cada usuario está en la columna "Quién escribe".
- Las funciones (`simon_vista_*`, `simon_orden`, etc.) están en el contrato v1.2 y en la guía `docs/simon/guia-front-v11.md`.

## Resumen

| Tabla | Para qué | Quién escribe | Reemplaza en simon-admin |
|---|---|---|---|
| `asistencia_configuracion` | Horario y tolerancias (una fila por empresa) | Gerente | `simon_configuracion.data` (parte del horario) |
| `asistencia_personas` | Personal | Coordinador y gerente | `simon_personas` |
| `asistencia_personas_contacto` | Teléfono del personal | Coordinador y gerente | (dentro de `simon_personas`) |
| `asistencia_marcaciones` | Marcaciones | Solo manuales (`origen = 'manual'`); las del huellero o SINOT no se tocan | `simon_marcaciones` |
| `asistencia_importaciones` | Registro de cada archivo del huellero | Nadie directo: `rpc('asistencia_importar_marcaciones')` | `simon_importaciones` |
| `asistencia_novedades` | Faltas, permisos, vacaciones, feriados… | Coordinador y gerente | `simon_novedades` |
| `asistencia_notas_dia` | Nota de un día sin registro | Coordinador y gerente | `simon_motivos_sin_registro` |
| `simon_configuracion` | Configuración de la pantalla (fuente de servicios, nombres, meta, mes fijado…) | Gerente | `simon_configuracion.data` (parte de la pantalla) |
| `simon_servicios_manuales` | Servicios cargados a mano | Coordinador y gerente | `simon_servicios_manuales` (otra estructura) |
| `simon_pantallas` | Cada TV y su usuario | Nadie directo: `rpc('simon_vincular_pantalla')` (gerente). La TV no la lee. | — |
| `simon_pantalla_vistas` | Vistas que rotan y sus segundos | Gerente | `screen_control.views_config` |
| `simon_pantalla_estado` | Estado en vivo: vista actual, pausa, tema, música (con Realtime) | Nadie directo: `rpc('simon_orden')` y `rpc('simon_ajustar_pantalla')`. La TV lee su fila. | `screen_control`, `music_control` |
| `simon_ordenes` | Historial de órdenes a la TV | Nadie directo: la llena `simon_orden` | — |
| `simon_anuncios` | Anuncios | Coordinador y gerente | `announcements` |
| `simon_cinta` | Mensajes manuales de la cinta | Coordinador y gerente | (localStorage) |
| `simon_metas` | Meta del mes | Coordinador y gerente | (localStorage) |
| `simon_actividades` | Actividades del personal | Coordinador y gerente | (localStorage) |
| `simon_actividades_bitacora` | Bitácora de actividades (solo se agregan entradas) | Coordinador y gerente | (localStorage) |
| `services`, `service_board` | **No existen en RP-TECH.** Los servicios salen de `rpc('simon_vista_programacion')` | — | `services`, `service_board` |

Catálogos que SIMON solo lee: `modalidades`, `tipos_servicio`, `lineas_maquina`, `motivos_espera`, `clientes` (búsqueda con `rpc('buscar_clientes', { p_texto })`) y `ciudades`.

---

## Detalle de columnas

### `asistencia_configuracion`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `hora_entrada` | time | sí | por defecto '08:45:00' |
| `tolerancia_minutos` | int | sí | por defecto 5 |
| `ingreso_hasta` | time | sí | por defecto '12:00:00' |
| `dias_laborables` | _int2 | sí | por defecto '{1,2,3,4,5,6}' |
| `limite_en_cliente` | time | sí | por defecto '09:30:00' |
| `leve_hasta` | int | sí | por defecto 15 |
| `grave_hasta` | int | sí | por defecto 45 |
| `muy_grave_hasta` | int | sí | por defecto 60 |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((cardinality(dias_laborables) > 0) AND (dias_laborables <@ '{1,2,3,4,5,6,7}'::smallint[])))`
- `UNIQUE (empresa_id)`
- `CHECK ((hora_entrada < ingreso_hasta))`
- `CHECK (((tolerancia_minutos >= 0) AND (tolerancia_minutos <= 59)))`
- `CHECK (((tolerancia_minutos < leve_hasta) AND (leve_hasta < grave_hasta) AND (grave_hasta < muy_grave_hasta)))`

### `asistencia_importaciones`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `archivo` | text | sí |  |
| `filas` | int | sí | por defecto 0 |
| `insertadas` | int | sí | por defecto 0 |
| `repetidas` | int | sí | por defecto 0 |
| `personas_nuevas` | int | sí | por defecto 0 |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((char_length(btrim(archivo)) > 0))`
- `CHECK ((filas >= 0))`
- `CHECK ((insertadas >= 0))`
- `CHECK ((personas_nuevas >= 0))`
- `CHECK ((repetidas >= 0))`

### `asistencia_marcaciones`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `persona_id` | uuid | sí | → `asistencia_personas(id)` |
| `fecha` | date | sí |  |
| `hora` | time | sí |  |
| `origen` | text | sí |  |
| `importacion_id` | uuid | no | → `asistencia_importaciones(id)` |
| `id_externo` | text | no |  |
| `tipo_original` | text | no |  |
| `terminal` | text | no |  |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `UNIQUE (empresa_id, id_externo)`
- `CHECK ((origen = ANY (ARRAY['huellero'::text, 'manual'::text, 'sinot'::text])))`
- `UNIQUE (persona_id, fecha, hora)`

### `asistencia_notas_dia`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `persona_id` | uuid | sí | → `asistencia_personas(id)` |
| `fecha` | date | sí |  |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `motivo` | text | sí |  |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((char_length(btrim(motivo)) >= 1) AND (char_length(btrim(motivo)) <= 120)))`

### `asistencia_novedades`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `persona_id` | uuid | no | → `asistencia_personas(id)` |
| `tipo` | text | sí |  |
| `desde` | date | sí |  |
| `hasta` | date | sí |  |
| `hora_llegada` | time | no |  |
| `hora_limite` | time | no |  |
| `detalle` | text | no |  |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((detalle IS NULL) OR (char_length(detalle) <= 200)))`
- `CHECK ((((tipo = 'ingreso_en_cliente'::text) AND (hora_llegada IS NOT NULL)) OR ((tipo <> 'ingreso_en_cliente'::text) AND (hora_llegada IS NULL) AND (hora_limite IS NULL))))`
- `CHECK ((hasta >= desde))`
- `CHECK (((persona_id IS NOT NULL) OR (tipo = 'feriado'::text)))`
- `CHECK ((tipo = ANY (ARRAY['falta'::text, 'permiso'::text, 'vacaciones'::text, 'licencia'::text, 'feriado'::text, 'ingreso_en_cliente'::text])))`

### `asistencia_personas`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `nombre_mostrar` | text | sí |  |
| `nombre_corto` | text | sí |  |
| `nombre_huellero` | text | no |  |
| `codigo_huellero` | text | no |  |
| `perfil_id` | uuid | no | → `perfiles(id)` |
| `area` | text | sí | por defecto 'por_confirmar' |
| `cargo` | text | no |  |
| `equipo_tecnico` | bool | sí | por defecto false |
| `aplica_reglamento` | bool | sí | por defecto true |
| `hora_entrada` | time | no |  |
| `tolerancia_minutos` | int | no |  |
| `dias_laborables` | _int2 | no |  |
| `desde` | date | no |  |
| `hasta` | date | no |  |
| `estado` | text | sí | por defecto 'activa' |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((area = ANY (ARRAY['soporte_tecnico'::text, 'administracion'::text, 'ventas'::text, 'otra'::text, 'por_confirmar'::text])))`
- `CHECK (((codigo_huellero IS NULL) OR ((char_length(btrim(codigo_huellero)) >= 1) AND (char_length(btrim(codigo_huellero)) <= 20))))`
- `UNIQUE (empresa_id, codigo_huellero)`
- `CHECK (((dias_laborables IS NULL) OR ((cardinality(dias_laborables) > 0) AND (dias_laborables <@ '{1,2,3,4,5,6,7}'::smallint[]))))`
- `CHECK ((estado = ANY (ARRAY['activa'::text, 'por_revisar'::text, 'inactiva'::text])))`
- `CHECK (((hasta IS NULL) OR (desde IS NULL) OR (hasta >= desde)))`
- `CHECK ((((char_length(btrim(nombre_corto)) >= 1) AND (char_length(btrim(nombre_corto)) <= 30)) AND (POSITION(('/'::text) IN (nombre_corto)) = 0)))`
- `CHECK ((((char_length(btrim(nombre_mostrar)) >= 2) AND (char_length(btrim(nombre_mostrar)) <= 80)) AND (POSITION(('/'::text) IN (nombre_mostrar)) = 0)))`
- `UNIQUE (perfil_id)`
- `CHECK (((tolerancia_minutos IS NULL) OR ((tolerancia_minutos >= 0) AND (tolerancia_minutos <= 59))))`

### `asistencia_personas_contacto`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `persona_id` | uuid | sí | → `asistencia_personas(id)` |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `telefono_whatsapp` | text | sí |  |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((telefono_whatsapp ~ '^\+?[0-9]{9,15}$'::text))`

### `simon_actividades`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `persona_id` | uuid | no | → `asistencia_personas(id)` |
| `titulo` | text | sí |  |
| `estado` | text | sí | por defecto 'asignada' |
| `siguiente_paso` | text | sí | por defecto '' |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((estado = ANY (ARRAY['asignada'::text, 'en_curso'::text, 'pausada_por_servicio'::text, 'bloqueada'::text, 'lista_para_revision'::text, 'validada'::text])))`
- `CHECK ((char_length(siguiente_paso) <= 200))`
- `CHECK (((char_length(btrim(titulo)) >= 2) AND (char_length(btrim(titulo)) <= 120)))`

### `simon_actividades_bitacora`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `actividad_id` | uuid | sí | → `simon_actividades(id)` |
| `autor_nombre` | text | sí |  |
| `accion` | text | sí |  |
| `que_hizo` | text | sí |  |
| `pendiente` | text | sí | por defecto '' |
| `motivo` | text | no |  |
| `siguiente_paso` | text | sí | por defecto '' |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((accion = ANY (ARRAY['inicio'::text, 'avance'::text, 'pausa'::text, 'retoma'::text, 'bloqueo'::text, 'entrega'::text, 'validacion'::text])))`
- `CHECK (((char_length(btrim(autor_nombre)) >= 1) AND (char_length(btrim(autor_nombre)) <= 80)))`
- `CHECK (((motivo IS NULL) OR (char_length(motivo) <= 200)))`
- `CHECK ((char_length(pendiente) <= 500))`
- `CHECK (((char_length(btrim(que_hizo)) >= 1) AND (char_length(btrim(que_hizo)) <= 500)))`
- `CHECK ((char_length(siguiente_paso) <= 200))`

### `simon_anuncios`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `etiqueta` | text | sí | por defecto '' |
| `titulo` | text | sí |  |
| `descripcion` | text | sí | por defecto '' |
| `responsables` | _text | sí | por defecto '{}' |
| `desde` | timestamptz | no |  |
| `hasta` | timestamptz | no |  |
| `activo` | bool | sí | por defecto true |
| `orden` | int | sí | por defecto 0 |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((char_length(descripcion) <= 500))`
- `CHECK ((char_length(etiqueta) <= 40))`
- `CHECK (((hasta IS NULL) OR (desde IS NULL) OR (hasta > desde)))`
- `CHECK ((orden >= 0))`
- `CHECK ((cardinality(responsables) <= 10))`
- `CHECK (((char_length(btrim(titulo)) >= 2) AND (char_length(btrim(titulo)) <= 120)))`

### `simon_cinta`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `tipo` | text | sí |  |
| `texto` | text | sí |  |
| `desde` | timestamptz | no |  |
| `hasta` | timestamptz | no |  |
| `activo` | bool | sí | por defecto true |
| `orden` | int | sí | por defecto 0 |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((hasta IS NULL) OR (desde IS NULL) OR (hasta > desde)))`
- `CHECK ((orden >= 0))`
- `CHECK (((char_length(btrim(texto)) >= 1) AND (char_length(btrim(texto)) <= 200)))`
- `CHECK ((tipo = ANY (ARRAY['urgente'::text, 'alerta'::text, 'anuncio'::text, 'por_mejorar'::text, 'logro'::text])))`

### `simon_configuracion`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `fuente_servicios` | text | sí | por defecto 'ambas' |
| `nombres_servicio` | jsonb | sí |  |
| `meta_texto` | text | sí | por defecto 'Meta de mañana: 0 tardanzas' |
| `minutos_pausa` | int | sí | por defecto 10 |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |
| `mes_tv_anio` | int | no |  |
| `mes_tv_mes` | int | no |  |
| `disponible_titulo` | text | no |  |
| `disponible_requisito` | text | no |  |
| `motivo_cotizacion_id` | uuid | no | → `motivos_espera(id)` |

Reglas:
- `CHECK (((disponible_requisito IS NULL) OR (char_length(disponible_requisito) <= 200)))`
- `CHECK (((disponible_titulo IS NULL) OR (char_length(disponible_titulo) <= 120)))`
- `UNIQUE (empresa_id)`
- `CHECK ((fuente_servicios = ANY (ARRAY['rptech'::text, 'manual'::text, 'ambas'::text])))`
- `CHECK ((((mes_tv_anio IS NULL) AND (mes_tv_mes IS NULL)) OR ((mes_tv_anio IS NOT NULL) AND (mes_tv_mes IS NOT NULL) AND ((mes_tv_anio >= 2020) AND (mes_tv_anio <= 2100)) AND ((mes_tv_mes >= 1) AND (mes_tv_mes <= 12)))))`
- `CHECK ((char_length(meta_texto) <= 120))`
- `CHECK (((minutos_pausa >= 1) AND (minutos_pausa <= 240)))`
- `CHECK ((jsonb_typeof(nombres_servicio) = 'object'::text))`

### `simon_metas`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `anio` | int | sí |  |
| `mes` | int | sí |  |
| `porcentaje` | int | sí | por defecto 0 |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((anio >= 2020) AND (anio <= 2100)))`
- `CHECK (((mes >= 1) AND (mes <= 12)))`
- `UNIQUE (empresa_id, anio, mes)`
- `CHECK (((porcentaje >= 0) AND (porcentaje <= 100)))`

### `simon_ordenes`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `pantalla_id` | uuid | sí | → `simon_pantallas(id)` |
| `accion` | text | sí |  |
| `vista` | text | no |  |
| `origen` | text | sí |  |
| `usuario_id` | uuid | no | → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((accion = ANY (ARRAY['anterior'::text, 'siguiente'::text, 'pausa'::text, 'play'::text, 'ir_a'::text])))`
- `CHECK (((accion <> 'ir_a'::text) OR (vista IS NOT NULL)))`
- `CHECK ((origen = ANY (ARRAY['tv'::text, 'admin'::text])))`
- `CHECK (((vista IS NULL) OR (vista = ANY (ARRAY['programacion'::text, 'proximos_servicios'::text, 'puntualidad_dia'::text, 'puntualidad_semana'::text, 'puntualidad_mes'::text, 'anuncios'::text, 'meta'::text, 'actividades'::text]))))`

### `simon_pantalla_estado`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `pantalla_id` | uuid | sí | → `simon_pantallas(id)` |
| `vista_actual` | text | no |  |
| `en_pausa` | bool | sí | por defecto false |
| `pausa_hasta` | timestamptz | no |  |
| `actualizado_por` | uuid | no | → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |
| `tema` | text | sí | por defecto 'claro' |
| `musica_lista` | text | no |  |
| `musica_sonando` | bool | sí | por defecto false |
| `musica_saltar_en` | timestamptz | no |  |

Reglas:
- `CHECK (((musica_lista IS NULL) OR (char_length(musica_lista) <= 200)))`
- `UNIQUE (pantalla_id)`
- `CHECK ((tema = ANY (ARRAY['claro'::text, 'oscuro'::text])))`
- `CHECK (((vista_actual IS NULL) OR (vista_actual = ANY (ARRAY['programacion'::text, 'proximos_servicios'::text, 'puntualidad_dia'::text, 'puntualidad_semana'::text, 'puntualidad_mes'::text, 'anuncios'::text, 'meta'::text, 'actividades'::text]))))`

### `simon_pantalla_vistas`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `pantalla_id` | uuid | sí | → `simon_pantallas(id)` |
| `vista` | text | sí |  |
| `orden` | int | sí |  |
| `segundos` | int | sí | por defecto 10 |
| `activa` | bool | sí | por defecto true |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((orden > 0))`
- `CHECK (((segundos >= 3) AND (segundos <= 600)))`
- `UNIQUE (pantalla_id, vista)`
- `CHECK ((vista = ANY (ARRAY['programacion'::text, 'proximos_servicios'::text, 'puntualidad_dia'::text, 'puntualidad_semana'::text, 'puntualidad_mes'::text, 'anuncios'::text, 'meta'::text, 'actividades'::text])))`

### `simon_pantallas`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `codigo` | text | sí |  |
| `nombre` | text | sí |  |
| `activa` | bool | sí | por defecto true |
| `usuario_id` | uuid | no | → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK ((codigo ~ '^[A-Z0-9-]{3,30}$'::text))`
- `UNIQUE (empresa_id, codigo)`
- `CHECK (((char_length(btrim(nombre)) >= 2) AND (char_length(btrim(nombre)) <= 80)))`
- `UNIQUE (usuario_id)`

### `simon_servicios_manuales`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `empresa_id` | uuid | sí | la pone la base; → `empresas(id)` |
| `fecha` | date | sí |  |
| `hora` | time | no |  |
| `cliente_id` | uuid | no | → `clientes(id)` |
| `cliente_texto` | text | no |  |
| `tipo_servicio_id` | uuid | no | → `tipos_servicio(id)` |
| `linea_id` | uuid | no | → `lineas_maquina(id)` |
| `modalidad_id` | uuid | no | → `modalidades(id)` |
| `tecnico_id` | uuid | no | → `asistencia_personas(id)` |
| `acompanante_id` | uuid | no | → `asistencia_personas(id)` |
| `prioridad` | text | sí | por defecto 'normal' |
| `estado` | text | sí | por defecto 'programado' |
| `motivo_espera_id` | uuid | no | → `motivos_espera(id)` |
| `posventa_pendiente` | bool | sí | por defecto false |
| `registrado_por` | uuid | no | por defecto auth.uid(); → `perfiles(id)` |
| `creado_en` | timestamptz | sí | la pone la base |
| `actualizado_en` | timestamptz | sí | la pone la base |

Reglas:
- `CHECK (((acompanante_id IS NULL) OR (acompanante_id <> tecnico_id)))`
- `CHECK (((cliente_id IS NOT NULL) OR (cliente_texto IS NOT NULL)))`
- `CHECK (((cliente_texto IS NULL) OR ((char_length(btrim(cliente_texto)) >= 2) AND (char_length(btrim(cliente_texto)) <= 120))))`
- `CHECK (((motivo_espera_id IS NULL) OR (estado = 'en_espera'::text)))`
- `CHECK ((estado = ANY (ARRAY['programado'::text, 'atendiendo'::text, 'en_espera'::text, 'terminado'::text])))`
- `CHECK ((prioridad = ANY (ARRAY['normal'::text, 'urgente'::text])))`

## Catálogos de RP-TECH (solo lectura para SIMON)

### `modalidades`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `nombre` | text | sí |  |
| `orden` | int | sí |  |
| `activo` | bool | sí | por defecto true |
| `remota` | bool | sí | por defecto false |

### `tipos_servicio`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `nombre` | text | sí |  |
| `orden` | int | sí |  |
| `activo` | bool | sí | por defecto true |

### `lineas_maquina`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `nombre` | text | sí |  |
| `orden` | int | sí |  |
| `activo` | bool | sí | por defecto true |

### `motivos_espera`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `nombre` | text | sí |  |
| `orden` | int | sí |  |
| `activo` | bool | sí | por defecto true |

### `clientes`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `razon_social` | text | sí |  |
| `ruc` | text | no |  |
| `activo` | bool | sí | por defecto true |

### `ciudades`

| Columna | Tipo | Obligatoria | Nota |
|---|---|---|---|
| `id` | uuid | sí | la pone la base |
| `nombre` | text | sí |  |
| `pide_distrito` | bool | sí | por defecto false |
| `orden` | int | sí | por defecto 100 |
| `activo` | bool | sí | por defecto true |
