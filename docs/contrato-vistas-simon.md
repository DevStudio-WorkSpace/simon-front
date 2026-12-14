# Contrato de las vistas SIMON (v1)

> Estado al 2026-12-14: este documento es la copia de SIMON. El contrato vigente es **v1.2**, en el repo de RP-TECH (`docs/contrato-vistas-simon.md` allí). Las funciones `simon_vista_*` ya existen en RP-TECH; en simon-admin no existen.

Cada vista es una función de la base de datos (RPC en Supabase / PostgreSQL de RP-TECH) que devuelve un JSON calculado. La pantalla solo dibuja y llama a `supabase.rpc(...)` cada vez que muestra la vista (o consume el repositorio mock con el mismo contrato). Sin fecha, la función usa la de hoy en Lima (`America/Lima`). Las listas llegan ya ordenadas. Los ejemplos usan nombres ficticios.

## Valores fijos (Enums)

- **Estado de servicio:** `programado`, `atendiendo`, `en_espera`, `sin_tecnico`, `terminado`
- **Modalidad de atención:** `visita`, `remoto`, `local`
- **Prioridad:** `normal`, `urgente`
- **Origen de servicio:** `rptech`, `manual`
- **Fuente de servicios:** `rptech`, `manual`, `ambas`
- **Estado de asistencia:** `a_tiempo`, `tardanza`, `sin_registro`, `falta`, `no_aplica`, `pendiente`
- **Evolución mensual:** `mejoro`, `empeoro`, `se_mantuvo`, `sin_datos`
- **Tipo de novedad:** `falta`, `permiso`, `vacaciones`, `licencia`, `feriado`, `ingreso_en_cliente`
- **Estado de persona:** `activa`, `por_revisar`, `inactiva`
- **Área:** `soporte_tecnico`, `administracion`, `ventas`, `otra`, `por_confirmar`

---

## 1. `simon_vista_programacion(p_pantalla text, p_fecha date)`

```json
{
  "fecha": "2026-12-03",
  "fuente": "ambas",
  "indicadores": {
    "servicios_hoy": 17,
    "urgentes": 0,
    "atendiendo": 0,
    "sin_tecnico": 2,
    "por_llamar": 3
  },
  "servicios": [
    {
      "n": 1,
      "origen": "rptech",
      "numero_orden": "OS-2026-00152",
      "cliente": "Textiles Andinos S.A.C.",
      "atencion": "visita",
      "servicio": "Mantenimiento",
      "maquina": "DTF",
      "tecnico": "Luis",
      "acompanante": null,
      "fecha": "2026-12-03",
      "hora": "08:00",
      "prioridad": "normal",
      "estado": "programado",
      "motivo_espera": null
    },
    {
      "n": 5,
      "origen": "manual",
      "numero_orden": null,
      "cliente": "Estampados Lucero",
      "atencion": "local",
      "servicio": "Perfilación",
      "maquina": "DTF",
      "tecnico": null,
      "acompanante": null,
      "fecha": "2026-12-02",
      "hora": null,
      "prioridad": "normal",
      "estado": "sin_tecnico",
      "motivo_espera": null
    }
  ]
}
```

---

## 2. `simon_vista_puntualidad_dia(p_pantalla text, p_fecha date)`

```json
{
  "fecha": "2026-12-03",
  "hora_entrada": "08:45",
  "tolerancia_hasta": "08:50",
  "limite_pasado": true,
  "resumen": {
    "a_tiempo": 9,
    "tardanzas": 4,
    "sin_registro": 1,
    "faltas": 0,
    "no_aplica": 1,
    "pendientes": 0,
    "personal": 15
  },
  "personas": [
    {
      "orden": 1,
      "persona_id": "uuid",
      "nombre": "Luis Ramos",
      "equipo_tecnico": true,
      "estado": "a_tiempo",
      "hora": "08:34",
      "minutos": null,
      "en_cliente": false,
      "motivo": null
    },
    {
      "orden": 10,
      "persona_id": "uuid",
      "nombre": "Ana Torres",
      "equipo_tecnico": false,
      "estado": "tardanza",
      "hora": "08:51",
      "minutos": 6,
      "en_cliente": false,
      "motivo": null
    },
    {
      "orden": 15,
      "persona_id": "uuid",
      "nombre": "Rosa Quispe",
      "equipo_tecnico": false,
      "estado": "no_aplica",
      "hora": null,
      "minutos": null,
      "en_cliente": false,
      "motivo": "Vacaciones"
    }
  ],
  "semana": {
    "desde": "2026-11-30",
    "hasta": "2026-12-05",
    "promedio": 88,
    "dias": [
      { "fecha": "2026-11-30", "a_tiempo": 9, "ingresos": 12, "porcentaje": 75 },
      { "fecha": "2026-12-04", "a_tiempo": 0, "ingresos": 0, "porcentaje": null }
    ]
  },
  "equipos": [
    { "equipo": "tecnico", "a_tiempo": 16, "ingresos": 20, "porcentaje": 80 },
    { "equipo": "resto", "a_tiempo": 36, "ingresos": 39, "porcentaje": 92 }
  ],
  "meta": "Meta de mañana: 0 tardanzas"
}
```

---

## 3. `simon_vista_puntualidad_semana(p_pantalla text, p_lunes date)`

Sin `p_lunes`, devuelve la última semana completa (lunes a sábado).

```json
{
  "desde": "2026-11-23",
  "hasta": "2026-11-28",
  "dias": [
    { "fecha": "2026-11-23", "feriado": false }
  ],
  "personas": [
    {
      "persona_id": "uuid",
      "nombre": "Luis Ramos",
      "equipo_tecnico": true,
      "celdas": [
        { "fecha": "2026-11-23", "estado": "a_tiempo" },
        { "fecha": "2026-11-24", "estado": "tardanza", "minutos": 12 },
        { "fecha": "2026-11-25", "estado": "sin_registro" },
        { "fecha": "2026-11-26", "estado": "falta" },
        { "fecha": "2026-11-27", "estado": "no_aplica", "motivo": "Permiso" },
        { "fecha": "2026-11-28", "estado": "a_tiempo" }
      ],
      "a_tiempo": 2,
      "ingresos": 3
    }
  ]
}
```

---

## 4. `simon_vista_puntualidad_mes(p_pantalla text, p_anio int, p_mes int)`

Sin año ni mes, muestra el mes en curso cuando ya tiene dos semanas completas; antes, el mes anterior cerrado.

```json
{
  "anio": 2026,
  "mes": 11,
  "periodo": "cerrado",
  "al": null,
  "semanas": [
    { "desde": "2026-11-02", "hasta": "2026-11-07", "completa": true },
    { "desde": "2026-11-09", "hasta": "2026-11-14", "completa": true },
    { "desde": "2026-11-16", "hasta": "2026-11-21", "completa": true },
    { "desde": "2026-11-23", "hasta": "2026-11-28", "completa": true }
  ],
  "personas": [
    {
      "persona_id": "uuid",
      "nombre": "Luis Ramos",
      "equipo_tecnico": true,
      "porcentajes": [50, 67, null, 100],
      "evolucion": { "tipo": "mejoro", "pp": 50 }
    }
  ]
}
```

---

## 5. Funciones de apoyo

- `simon_asistencia_dia(p_desde date, p_hasta date)`: devuelve `persona_id`, `fecha`, `estado`, `hora_ingreso`, `minutos`, `en_cliente`, `motivo`.
- `simon_importar_marcaciones(p_archivo text, p_filas jsonb)`:
  - Cada fila: `{"codigo": "12", "nombre": "RAMOS/LUIS", "fecha": "2026-11-03", "hora": "08:34:12"}`.
  - Respuesta: `{"importacion_id", "filas", "insertadas", "repetidas", "personas_nuevas", "errores": [{"fila", "motivo"}]}`.
- `simon_orden(p_pantalla text, p_accion text, p_vista text)`:
  - Acciones: `anterior`, `siguiente`, `pausa`, `play`, `ir_a`.
  - Respuesta: `{"vista_actual", "en_pausa", "pausa_hasta"}`.
