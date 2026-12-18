# Informe de Estado del Proyecto SIMON e Integración con RP-TECH

**Fecha:** 18 de diciembre de 2026  
**Repositorio:** `simon-front` (rama `main`, último commit `42774c4`)  
**Base de datos conectada:** RP-TECH Supabase (`mldjzjcmngazfyiemghp.supabase.co`)  
**Contratos implementados:** RP-TECH v1.1, v1.2, v1.3, v1.4 y alcance del Sprint 6 (T09 y T10)

---

## 1. Resumen ejecutivo

El frontend de **SIMON** (`simon-front`) está conectado completamente a la base de datos de **RP-TECH** mediante la clave pública (`anon`) y sesiones autenticadas de Supabase, sin base de datos intermedia ni claves privilegiadas expuestas en el cliente.

El código de integración, la migración de datos históricos, las mejoras del panel `/admin` y los requerimientos de la **v1.4 / Sprint 6** ya se encuentran integrados en `main` y verificados con `typecheck`, `lint` y pruebas unitarias.

Lo que resta para cerrar la puesta en producción y el cambio de monitor depende principalmente de **acciones operativas y de backend en RP-TECH**: revisión del filtro interno del RPC `simon_vista_programacion`, carga de los servicios reales en `casos` por parte de coordinación, verificación de roles en `usuario_roles`, ejecución de la jornada de comparación lado a lado (T10) y el **traslado de las opciones de administración (`/admin`) hacia la web de RP-TECH**.

> **Decisión de arquitectura:** Las opciones actuales de `/admin` **no permanecerán en SIMON**. Toda la gestión administrativa se trasladará a la aplicación web de **RP-TECH**, dejando a SIMON exclusivamente como pantalla de visualización para la TV (`/`).

---

## 2. Avances completados

### 2.1 Conexión, autenticación y seguridad
- **Cliente Supabase unificado hacia RP-TECH:** configurado mediante `NEXT_PUBLIC_RPTECH_SUPABASE_URL` y `NEXT_PUBLIC_RPTECH_SUPABASE_ANON_KEY`. Nunca se utiliza `service_role` en el frontend.
- **Accesos diferenciados:**
  - **TV (`/`)**: pantalla de inicio de sesión en tema oscuro con identificador `TV` y versión `1.2`, diseñada para operar con una cuenta de rol `pantalla` en modo solo lectura.
  - **Administración (`/admin`)**: inicio de sesión con identificador `ADMIN` y versión `1.2`, orientada a cuentas con rol `gerente` o `coordinador`.
- **Protección contra errores de sesión (`42501`):** los RPCs de las diapositivas en `SlideRenderer` esperan sesión autenticada antes de ejecutarse, y los módulos de anuncios y estado de pantalla gestionan de forma controlada los rechazos por permisos.
- **Control remoto en tiempo real:** integración con `simon_pantalla_estado` y `simon_pantalla_vistas` (Realtime). La TV opera en modo estrictamente solo lectura, eliminando el rebote al cambiar diapositivas con las flechas.

### 2.2 Vistas de TV y contrato RP-TECH v1.4
- **Selector de fuente por entorno (T09):** `SupabaseModuleRepository.getVistaProgramacion` envía `p_fuente` a `simon_vista_programacion` cuando `NEXT_PUBLIC_SIMON_FUENTE` tiene valor; si está vacía, omite el parámetro y respeta `simon_configuracion.fuente_servicios`.
- **Marca de copia:** cuando `NEXT_PUBLIC_SIMON_FUENTE` está definida, el encabezado de la TV (`ScreenHeader`) muestra la etiqueta discreta `Copia · RP-TECH`.
- **Campos v1.4 en `ServicesSlideV2` y `UpcomingServicesSlideV2`:**
  - Prioridad de 4 niveles: `Crítica`, `Alta`, `Media` y `Programada` (`prioridad_nivel`).
  - Estado siempre acompañado de texto (`estado_texto`) y código de color/ícono (`estado_codigo`), reemplazando `Por cotizar` por `Cotizado`.
  - Alias cortos de tipo de servicio en TV (`servicio_alias`: `Diag.`, `Mant.`, `Capac.`, `Perfil.`, `Repar.`, `Inst.`, `Activ.`).
  - Nuevos indicadores: `criticas`, `espera_repuesto` y `espera_respuesta`.
  - Corrección en **Próximos servicios**: usa `estado_texto` real en lugar del texto fijo `"Programado"`.
- **Asistencia y puntualidad:** vistas conectadas a `simon_vista_puntualidad_dia`, `simon_vista_puntualidad_semana` y `simon_vista_puntualidad_mes`, respetando la primera marcación real de cada persona para evitar etiquetas erróneas de `"Antes de su ingreso"`.

### 2.3 Panel de administración (`/admin` — módulo en transición hacia la web de RP-TECH)
> **Nota:** Las secciones listadas a continuación fueron implementadas y validadas en `/admin` de `simon-front` como etapa de transición, pero **no quedarán en SIMON**: se moverán a la web de **RP-TECH** para centralizar toda la operación administrativa en un solo sistema.

- **Servicios de hoy (`simon_servicios_manuales`):**
  - Alta y edición con los 4 niveles de prioridad (`critica`, `alta`, `media`, `programada`).
  - Opción `Sin fecha (Por agendar)` que envía `fecha: null` a la base de datos.
  - Selector de ciudad conectado al catálogo `ciudades` (`ciudad_id`).
  - Filtros por fecha (calendario), ciudad y estado, ordenamiento por fecha y paginación de 10 registros por página.
  - Conteo de KPIs alineado con la TV (sin contabilizar servicios cerrados de días anteriores).
- **Módulo de Ciudades (`CiudadesAdminPanel`):**
  - Nueva sección en la barra lateral con 4 KPIs, filtros globales, 2 gráficos estadísticos de igual altura (hasta 5 ciudades visibles con desplazamiento suave), tabla paginada de 10 en 10 y modal de creación con normalización automática de nombres (`formatearNombreCiudad`).
- **Personal (`PersonalAdminForm`):** formulario de creación y edición integrado en modal (`AdminFormModal`).
- **Asistencia (`MarcacionesAdminForm`):** selectores de semana principal y secundaria para la TV con calendario en fondo claro (`SimonDatePicker`).
- **Meta del mes (`GoalEditor`):** soporte para múltiples metas por mes en `simon_metas` (`titulo`, `estado`, `visible`, `fecha_limite`), sin carga de imagen.
- **Configuración (`ConfiguracionAdminForm`):** selector de fuente de servicios (`Ambas`, `Solo RP-TECH`, `Solo Manual`) guardado en `simon_configuracion.fuente_servicios`.
- **Comparar pantallas (`CompararPantallasPanel`, T10):** nueva sección que consulta `rpc('simon_comparar_fuentes', { p_pantalla: 'TV-SALA-01' })` para auditar `faltan_en_rptech`, `solo_en_rptech`, `coinciden` e `iguales`.
- **Guía de respaldo (T10):** procedimiento documentado en `docs/simon/vuelta-a-pantalla-manual.md` para volver a la pantalla manual en menos de 5 minutos sin redesplegar.

### 2.4 Migración de datos históricos
- Migrados desde la instancia anterior de Supabase hacia RP-TECH: 14 registros de personal, 93 marcaciones, 2 novedades, 12 notas del día, servicios manuales y anuncios.
- Alineada la columna `asistencia_personas.desde` con la primera marcación registrada de cada persona.

---

## 3. Qué falta por completar

| # | Pendiente | Responsable | Estado / Bloqueo |
|---|---|---|---|
| 1 | **Revisar el filtro de `simon_vista_programacion`** en RP-TECH para validar qué casos se muestran en "Hoy" y "Próximos". | Equipo RP-TECH | Bloqueante para T09/T10: hoy devuelve 1 caso (`OS-2026-00008`) de 14 existentes en `casos`. |
| 2 | **Desplegar/confirmar la copia en Vercel (T09)** con `NEXT_PUBLIC_SIMON_FUENTE=rptech` y mantener el proyecto principal (`main`) sin esa variable. | Equipo SIMON | Listo en código; pendiente de configuración final en Vercel y entrega del enlace. |
| 3 | **Cargar los servicios operativos reales en RP-TECH** (hoy existen 19 servicios en `simon_servicios_manuales`, 11 de ellos con `ciudad_id = null`). | Coordinación | Requisito para que `simon_comparar_fuentes` llegue a `iguales = true`. |
| 4 | **Prueba de verificación INT-02:** crear un caso real en RP-TECH y confirmar que aparezca en la copia con prioridad, ubicación y estado correctos. | Coordinación + SIMON | Depende del punto 1. |
| 5 | **Jornada completa de comparación y cambio de monitor (T10):** validar ambas pantallas lado a lado durante un día laboral, obtener aprobación del coordinador y documentar el cierre en `docs/entregas/`. | Coordinación + SIMON | Pendiente tras completar puntos 1–4. |
| 6 | **Trasladar las opciones de `/admin` a la web de RP-TECH** (control de pantalla, vistas, asistencia, personal, anuncios, metas, ciudades, configuración y comparación de fuentes) y retirar `/admin` de `simon-front` para dejarlo solo como vista de TV. | Equipo RP-TECH + SIMON | Definido por arquitectura; `/admin` actual sirve como referencia funcional y de conexión. |
| 7 | **Ranking mensual:** implementación del cálculo de puntos. | RP-TECH + SIMON | En pausa hasta que RP-TECH defina la fórmula de puntaje. |

---

## 4. Necesidades con las consultas de RP-TECH para mostrar datos en SIMON

### 4.1 Cómo consume SIMON los servicios de RP-TECH
SIMON **no consulta directamente las tablas `casos` ni `reportes` desde la TV**. Toda la programación visible en las diapositivas de TV proviene del procedimiento almacenado:

```sql
rpc('simon_vista_programacion', {
  p_pantalla: 'TV-SALA-01',
  p_fuente: 'rptech' -- opcional; si se omite usa simon_configuracion.fuente_servicios
})
```

Esto implica dos consecuencias técnicas importantes:
1. Cambiar el selector **Fuente de servicios** (`Solo Manual` / `Solo RP-TECH` / `Ambas`) únicamente indica al RPC de qué tabla(s) leer (`simon_servicios_manuales`, `casos` o ambas).
2. **El criterio de qué casos aparecen en la TV depende exclusivamente del SQL interno de `simon_vista_programacion` en RP-TECH.**

### 4.2 Problema detectado en `simon_vista_programacion`
- En la tabla `casos` existen actualmente **14 casos** (`OS-2026-00001` a `OS-2026-00014`), incluyendo casos activos con visita futura como **`OS-2026-00013`** (cliente `alan garcia`, estado `en_atencion`, visita programada `31/12/2026 01:00`).
- Sin embargo, al invocar `simon_vista_programacion(p_pantalla: 'TV-SALA-01', p_fuente: 'rptech')` tanto con la cuenta de TV (`pantalla1@rptech.com`) como con gerencia (`gerente@rptech.com`), el RPC devuelve únicamente **1 caso** (`OS-2026-00008`).
- **Acción solicitada a RP-TECH:** revisar los filtros de estado (`casos.estado`) y fecha (`reportes.fecha_programada`) dentro de `simon_vista_programacion` para confirmar por qué los casos activos con visita futura no se incluyen en la lista de "Próximos".

### 4.3 Configuración de `NEXT_PUBLIC_SIMON_FUENTE` en Vercel
- **Proyecto principal (`main`):** **no definir** `NEXT_PUBLIC_SIMON_FUENTE`. De este modo la pantalla obedece en tiempo real lo seleccionado en `/admin` → **Configuración** (`simon_configuracion.fuente_servicios`).
- **Proyecto copia (T09):** definir `NEXT_PUBLIC_SIMON_FUENTE=rptech` para fijar la lectura únicamente en casos de RP-TECH y mostrar el indicador `Copia · RP-TECH`.

---

## 5. Roles, permisos y políticas RLS requeridas

Todas las tablas y RPCs de RP-TECH requieren una sesión autenticada (`authenticated`). Si la sesión caduca o no está iniciada, PostgreSQL rechaza la solicitud con `42501 (permission denied)`.

### 5.1 Matriz de roles por función

| Rol (`roles.codigo`) | Uso en SIMON | Qué puede leer / escribir según RLS | Restricciones importantes |
|---|---|---|---|
| **`pantalla`** (ej. `pantalla1@rptech.com`) | Inicio de sesión exclusivo de la **TV física** (`/`) | Lectura de `simon_pantalla_estado`, `simon_pantalla_vistas`, `simon_anuncios`, `simon_cinta`, `simon_metas`, `simon_actividades`, `simon_configuracion` y ejecución de RPCs `simon_vista_*` para su pantalla vinculada (`simon_pantallas.usuario_id`). | **No tiene permiso de escritura** ni acceso directo a `casos`/`reportes`. **No cambiar su rol a `consulta`**: perdería `simon_es_mi_pantalla` / `simon_puede_ver_vistas` y dejaría de funcionar la TV. |
| **`coordinador`** | Operación diaria en la **web de RP-TECH** (y temporalmente en `/admin` hasta completar el traslado) | Lectura/escritura (`simon_puede_escribir`) en `simon_servicios_manuales`, `asistencia_personas`, `asistencia_marcaciones` (`origen = 'manual'`), `asistencia_novedades`, `asistencia_notas_dia`, `simon_anuncios`, `simon_cinta`, `simon_metas`, `simon_actividades`. Escritura en `casos` (`es_coordinador_de`). Acceso a `simon_comparar_fuentes`. | **No puede modificar** `simon_configuracion`, `asistencia_configuracion`, `simon_pantalla_vistas`, `simon_pantallas` ni el catálogo `ciudades`. |
| **`gerente`** (ej. `gerente@rptech.com`) | Administración completa en la **web de RP-TECH** (y temporalmente en `/admin` hasta completar el traslado) | Todos los permisos de `coordinador` más `simon_puede_configurar`: escritura en `simon_configuracion` (incluyendo `fuente_servicios`), `asistencia_configuracion`, `simon_pantalla_vistas`, `ciudades` y vinculación de usuarios de TV (`rpc('simon_vincular_pantalla')`). | **No dejar la TV física de la sala logueada como `gerente`**, ya que expondría acceso total de administración en ese navegador. |
| **`consulta`** | Solo lectura de reportes/casos en RP-TECH | Lectura de `casos` únicamente si `empresas.permisos_consulta` habilita `'casos'` (`consulta_puede(empresa_id, 'casos')`). | No reemplaza al rol `pantalla` ni altera el filtrado de `simon_vista_programacion`. |
| **`superadmin`** | Administración global de plataforma | Acceso completo sin restricción de empresa. | Uso exclusivo de administración técnica. |

### 5.2 Diagnóstico rápido del error `permission denied for table simon_configuracion`
Este error al guardar en `/admin` → **Configuración** ocurre por una de dos causas:
1. El usuario autenticado en `/admin` no tiene rol `gerente` o `superadmin` vigente en `usuario_roles`.
2. La sesión de Supabase caducó en el navegador y la petición sale como `anon`.

**Solución:** cerrar sesión en `/admin` y volver a autenticarse con una cuenta de rol `gerente`.

### 5.3 Consultas SQL de referencia para gestionar roles en Supabase
Los roles vigentes se almacenan en `usuario_roles` (el registro activo es el que tiene `hasta IS NULL`):

```sql
-- 1. Consultar el rol vigente de un usuario
SELECT
  p.email,
  r.codigo AS rol,
  ur.desde,
  ur.hasta
FROM usuario_roles ur
JOIN perfiles p ON p.id = ur.perfil_id
JOIN roles r ON r.id = ur.rol_id
WHERE p.email = 'correo@rptech.com';

-- 2. Actualizar el rol vigente de un usuario (ejemplo: gerente)
UPDATE usuario_roles ur
SET
  rol_id = (SELECT id FROM roles WHERE codigo = 'gerente' LIMIT 1),
  actualizado_en = now()
FROM perfiles p
WHERE ur.perfil_id = p.id
  AND p.email = 'correo@rptech.com'
  AND ur.hasta IS NULL;
```

---

## 6. Brecha para registrar servicios manuales como casos en RP-TECH

No se recomienda migrar automáticamente `simon_servicios_manuales` a `casos` en producción porque el modelo de RP-TECH exige integridad relacional obligatoria que los registros manuales de SIMON no poseen:

| Entidad en RP-TECH | Campos obligatorios (`NOT NULL`) | Disponibilidad en `simon_servicios_manuales` |
|---|---|---|
| `clientes` | `razon_social` (`cliente_id` en `casos`) | Solo existe `cliente_texto` libre (sin vínculo normalizado a `clientes`). |
| `sedes` | `nombre`, `direccion`, `ciudad_id` (`sede_id` en `casos`) | No existe `direccion` ni `sede`. Además, 11 de los 19 manuales tienen `ciudad_id = null`. |
| `contactos` | `nombre` (`contacto_id` en `casos`) | No existe. |
| `equipos` | `linea_id`, `modelo`, `numero_serie` (`equipo_id` en `casos`) | Solo existe `linea_id`; faltan `modelo` y `numero_serie`. |
| `casos` | `numero` (correlativo `OS-YYYY-NNNNN`), `telefono`, `incidencia`, `modo_servicio_id`, `tipo_servicio_id`, `modalidad_id`, `estado`, `prioridad` | Faltan `numero`, `telefono`, `incidencia` y `modo_servicio_id`. |
| `reportes` | `caso_id`, `numero_visita`, `tecnico_id` (`perfiles.id`), `fecha_programada`, `hora_programada` | En SIMON el técnico apunta a `asistencia_personas.id`, no a `perfiles.id`. Requiere que `asistencia_personas.perfil_id` esté vinculado al perfil del técnico en RP-TECH. |

**Recomendación operativa:** mantener el flujo definido en **T10**: coordinación registra los casos reales directamente desde RP-TECH (generando cliente, sede, contacto, equipo, caso y reporte con sus correlativos) y utiliza `/admin` → **Comparar pantallas** para validar la paridad antes de cambiar el monitor principal.

---

## 7. Lista de acciones solicitadas al equipo de RP-TECH

1. **Revisar `simon_vista_programacion`:** verificar las condiciones de estado y fecha para confirmar por qué casos activos con visita futura (como `OS-2026-00013`) no aparecen al consultar con `p_fuente = 'rptech'`.
2. **Validar vínculos de técnicos:** confirmar que cada técnico activo en `asistencia_personas` tenga informado `perfil_id` apuntando a su usuario en `perfiles`.
3. **Confirmar roles en `usuario_roles`:** asegurar que la cuenta de TV (`pantalla1@rptech.com`) mantenga el rol `pantalla` vinculado en `simon_pantallas` y que las cuentas de administración tengan rol `gerente` o `coordinador` vigente (`hasta IS NULL`).
4. **Planificar la absorción de `/admin` en la web de RP-TECH:** confirmar en qué módulo de la web de RP-TECH se alojarán las opciones actuales de administración de SIMON (control remoto de TV, secuencia de vistas, configuración de fuente, asistencia, anuncios, metas, ciudades y comparación de fuentes) para poder retirar `/admin` de `simon-front`.
5. **Confirmar definición de Ranking:** proporcionar la especificación de cálculo de puntos cuando esté lista para habilitar la vista correspondiente.
