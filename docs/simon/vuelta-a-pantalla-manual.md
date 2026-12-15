# Vuelta atrás a la pantalla manual (Plan de respaldo T10)

Este documento describe cómo volver en **menos de 5 minutos** (y sin desplegar código) a la pantalla manual original si la copia conectada a RP-TECH presenta algún problema durante o después del cambio de monitor.

## Datos de respaldo

| Dato | Valor |
|---|---|
| **Enlace de la pantalla manual (respaldo)** | `https://simon-front-eight.vercel.app/` (ruta TV: `https://simon-front-eight.vercel.app/pantalla/TV-SALA-01`) |
| **Enlace del admin de respaldo** | `https://simon-front-eight.vercel.app/admin` |
| **Cuenta de pantalla (TV)** | `pantalla1@rptech.com` (rol `pantalla`, vinculada a `TV-SALA-01`) |
| **Responsable de ejecutar la vuelta atrás** | Coordinador de servicios o Gerente de Operaciones (con apoyo de soporte técnico en el monitor) |
| **Vigencia de la pantalla manual** | Permanece publicada y sin cambios durante al menos **1 semana completa** después del cambio de monitor |

## Pasos para volver a la pantalla manual (< 5 min)

1. **En el navegador del monitor (TV):**
   - Cerrar la pestaña de la copia RP-TECH (`Copia · RP-TECH`).
   - Abrir el enlace de la pantalla manual: `https://simon-front-eight.vercel.app/`.
   - Activar pantalla completa (`F11`).
2. **Verificar sesión (si la pide):**
   - Si el navegador solicita inicio de sesión, ingresar con la cuenta de pantalla (`pantalla1@rptech.com`).
   - Confirmar que ya no aparece la etiqueta `Copia · RP-TECH` en el encabezado.
3. **Confirmar datos visibles:**
   - Verificar que **Servicios de hoy** y **Puntualidad** cargan correctamente y rotan según los tiempos configurados.
4. **Aviso al equipo:**
   - Notificar al coordinador y al equipo de RP-TECH el motivo del rollback (captura de pantalla o detalle de la diferencia detectada en `/admin` → **Comparar pantallas**) para corregirlo antes de reintentar el cambio.

## Criterio para aprobar el cambio definitivo

- Comparación lado a lado durante **1 día completo de trabajo**.
- Sección `/admin` → **Comparar pantallas** (`simon_comparar_fuentes`) en `iguales = true`, o cada diferencia explicada y aceptada.
- Aprobación explícita del coordinador de servicios.
