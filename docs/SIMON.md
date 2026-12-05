# **SIMON: Sprint 1, MVP**

Asignación de tareas del equipo de desarrollo  
Empieza el lunes 23 de noviembre de 2026\. Entrega 1: martes 24 a las 18:00. Entrega 2: jueves 26 a las 18:00. Sprint review con el MVP en el televisor: viernes 27\.

## **Contexto**

SIMON es el sistema de pantallas informativas del área de Soporte Técnico de GO Service LATAM. Se muestra en un televisor de 42" con Android TV, en la sala principal donde el equipo da soporte remoto, se reúne y se capacita. Tiene seis vistas que rotan solas: Servicios de hoy, Puntualidad de hoy, Ranking del mes, Meta del mes, Anuncio de hoy y Actividades internas. En el MVP se controla con el control remoto del televisor; después, con una botonera Bluetooth de tres botones (anterior, pausa o play, siguiente).  
SIMON junta datos de otros sistemas y además gestiona datos propios. Los servicios vienen de RP-TECH; la asistencia, de SINOT (en desarrollo); las notas de capacitación, del Google Sheet "Registro de notas – Nivel 1". Las actividades internas con su bitácora, los anuncios, los mensajes de la marquesina y la meta comercial se cargan en el administrador de SIMON, que se abre con usuario y contraseña desde cualquier computadora.  
Las vistas ya están aprobadas por el cliente. El contenido, la distribución y el diseño (fondo blanco, logo de GO Service LATAM arriba a la izquierda, magenta como acento de marca) no se cambian. Los nombres, números y horas de los mockups son ejemplos. Referencia visual: [documento de vistas aprobadas](https://docs.google.com/document/d/15ARv6O6MAnnIIP4COj7HQK6as90FjLucU3XKSQS-50A/edit).

## **Un caso de ejemplo**

> * A las 9:10 la coordinadora asigna a Billy la actividad interna "Completar maletín 2" desde el administrador. Billy la inicia y queda En curso.  
> * A las 10:00 York empieza en RP-TECH un servicio urgente para la clienta Jazmín. En menos de un minuto aparece primero en Servicios de hoy, con barra roja, y la marquesina muestra "Urgente · OS-0152 · Jazmín · máquina parada · York atendiendo".  
> * A las 10:20 Billy debe salir a un servicio. Registra en la bitácora que terminó el inventario y faltan dos puntas. La actividad pasa a Pausada por servicio y conserva su siguiente paso: reponer puntas.  
> * El gerente entra a la sala y quiere ver las actividades. Con el control remoto pausa y avanza; la TV cambia en menos de un segundo y la cabecera muestra "Pausado". A los 10 minutos la rotación sigue sola.  
> * A las 12:30 Billy retoma la actividad y a las 13:00 la entrega para revisión. La coordinadora la valida. La bitácora guarda cada paso con quién lo hizo y cuándo.

Por qué importa: la pantalla solo sirve si los datos llegan solos y a tiempo, si cualquiera la puede controlar sin tocar una computadora y si una actividad interrumpida por un servicio se puede retomar sin perder lo avanzado.

## **Objetivo del sprint**

Tener el viernes 27 el MVP funcionando en el televisor de la sala: las seis vistas con el diseño aprobado, rotando y controlables con el control remoto; el administrador para anuncios, marquesina, meta, configuración y actividades internas con bitácora; los servicios leídos de RP-TECH; y el sistema publicado en el servidor. La asistencia y las notas usan datos de prueba con el formato acordado hasta conectarlas en el Sprint 2\.

## **Decisiones tomadas**

> * La TV muestra una página web de SIMON. No se desarrolla una app para televisores.  
> * Como el televisor es Android TV, se instala en él una app de kiosco que abre SIMON al encender, lo mantiene en pantalla completa, evita que la pantalla se apague y lo recarga si se cuelga. No se usa el navegador del televisor ni equipos adicionales.  
> * Cada pulsación del control remoto (y luego de la botonera) se envía al backend, que guarda el estado de la pantalla. Así el administrador también puede controlarla y cada uso queda registrado.  
> * SIMON solo lee RP-TECH, SINOT y el Sheet de notas; nunca escribe en ellos.  
> * Las actividades internas y su bitácora son datos propios de SIMON.  
> * El código y la base de datos van en las cuentas de la empresa (GitHub y Supabase) desde el primer día.  
> * Se publica en el servidor Hetzner, igual que RP-TECH.

## **Stack**

> * Backend: NestJS con TypeScript en modo estricto, en Docker.  
> * Frontend: Next.js con TypeScript, Tailwind CSS y shadcn/ui. Dos partes: /pantalla/{codigo} para la TV (solo lectura) y /admin (con login).  
> * Base de datos: Supabase (PostgreSQL, Auth, Realtime y RLS), con Supabase CLI y migraciones versionadas.  
> * Publicación: Hetzner con Docker y HTTPS.

Se reutilizan los patrones de RP-TECH y SIREP: estructura de proyectos, login, permisos con RLS y convenciones de nombres.

## **Equipo y roles**

| Rol | Conoce RP-TECH y SIREP | Área |
| :---- | :---- | :---- |
| Backend 1 (líder técnico) | Sí | Repositorios, base de datos, conector de RP-TECH, órdenes en tiempo real, despliegue, revisión de pull requests del backend e informe de cada entrega. |
| Backend 2 | No | Datos de prueba, API de las vistas, actividades internas con bitácora y reglas de puntos. |
| Frontend 1 | Sí | Estructura de la pantalla, rotación, tiempo real, control remoto, vistas 1 a 3, revisión de pull requests del frontend e instalación en el televisor. |
| Frontend 2 | No | Vistas 4 a 6 y administrador. |

Quien conoce RP-TECH y SIREP acompaña a su par de área: revisa sus pull requests y le explica los patrones que se reutilizan. Dentro de cada área, la pareja puede redistribuir las tareas; el cambio se anota en el informe de la entrega.

## **Reglas de este sprint**

> * Las vistas se construyen como están aprobadas. Si algo no se puede hacer igual, se pregunta antes de cambiarlo.  
> * No se inventan reglas de negocio. Lo que falte va como pregunta en el informe de la entrega.  
> * No se agregan funciones fuera de este documento. Una mejora se propone en el informe y se hace solo si se aprueba.  
> * Los datos de prueba usan nombres ficticios. No se suben al repositorio datos reales, imágenes de prueba, capturas ni videos; solo el logo y los íconos de la interfaz.  
> * Las reglas de puntos, el horario, la tolerancia y los tiempos van en tablas de configuración, no en el código.  
> * Nunca se muestran los nombres de quienes llegaron tarde, el último lugar del ranking ni montos en soles.  
> * Ningún estado se indica solo con color: siempre color y palabra, o color e ícono.  
> * Nadie sube cambios directo a main: cada tarea va en su rama y se integra con un pull request revisado.  
> * Los comentarios del código explican por qué se hizo algo, no qué hace.

## **Calendario**

| Día | Qué debe quedar |
| :---- | :---- |
| Lunes 23 | Lectura de este documento y preguntas. Repositorios, base de datos, datos de prueba y contratos (T01 a T04). Inicio de la estructura de la pantalla (T11). |
| Martes 24 | Entrega 1 a las 18:00: base completa y la pantalla rotando en el navegador, con la vista Servicios de hoy y datos de prueba. |
| Miércoles 25 | Vistas, administrador, actividades internas y conector de RP-TECH. |
| Jueves 26 | Entrega 2 a las 18:00: MVP completo publicado en el entorno de pruebas y funcionando en el televisor. |
| Viernes 27 | Sprint review con el MVP en el televisor. Correcciones del review y paso a producción con aprobación. |

## **Tareas**

### **A. Base (todo el equipo, lunes 23\)**

> * SIMON-S1-T01. Repositorios simon-back (NestJS) y simon-front (Next.js) en el GitHub de la empresa, con main protegida, tablero en GitHub Projects con una tarjeta por tarea, README con los pasos desde cero, .env.example sin valores reales, ESLint, Prettier, TypeScript estricto y GitHub Actions que corre lint, tsc, pruebas y build en cada pull request. Fuentes tipográficas instaladas en el proyecto, sin descarga durante el build.  
> * SIMON-S1-T02. Supabase en la cuenta de la empresa (proyecto de pruebas) con Supabase CLI y migraciones versionadas: tablas del modelo de datos inicial, RLS activo en todas y empresa\_id en todas.  
> * SIMON-S1-T03. Datos de prueba (npm run seed) para las seis vistas: 9 servicios del día con todos los estados y dos urgentes; marcaciones de 10 personas durante 3 semanas, con tardanzas y una falta; notas de 3 actividades de capacitación; puntos de un mes y del anterior; meta comercial; un anuncio; 5 mensajes de marquesina; 4 actividades internas en distintos estados, con su bitácora, y 1 disponible para tomar. Nombres ficticios y archivos JSON pequeños.  
> * SIMON-S1-T04. docs/arquitectura.md (componentes, flujo de una orden del control remoto, flujo de sincronización y decisiones con su porqué) y docs/contratos/ con un archivo por fuente: rp-tech.md, sinot.md y notas-sheet.md (campos, tipos, un ejemplo, frecuencia y qué pasa si la fuente falla). Backend 1 acuerda con el equipo de RP-TECH el acceso de solo lectura (vista o función, y clave) y con el equipo de SINOT el formato de las marcaciones. Acta en docs/decisiones/.

Criterios de aceptación: supabase db reset reconstruye la base y el seed la llena sin errores; un clon nuevo instala y levanta los dos proyectos siguiendo solo el README; GitHub Actions pasa en main; los tres contratos están escritos y el acta registra lo acordado y lo pendiente.

### **B. Backend**

> * SIMON-S1-T05. API de la pantalla: entrega los datos de cada vista ya calculados según la sección Reglas de las vistas, y los mensajes de la marquesina (manuales vigentes más automáticos de urgente y de servicio sin técnico). La pantalla no calcula nada. Pruebas automáticas con estos casos: 9:05 es a tiempo y 9:06 es tardanza; un servicio anulado no cuenta; un servicio sin técnico aparece como Sin técnico; la respuesta de puntualidad no contiene nombres de quienes llegaron tarde; el ranking devuelve solo tres personas.  
> * SIMON-S1-T06. API de órdenes: POST /pantallas/{codigo}/ordenes con la acción (anterior, siguiente, pausa, play o ir\_a), protegida con el código del dispositivo o con la sesión del administrador. Actualiza el estado de la pantalla en Supabase, registra la orden y levanta la pausa sola a los 10 minutos (configurable). Documentada en Swagger, que queda oculto en producción.  
> * SIMON-S1-T07. Actividades internas y bitácora: crear, asignar y cambiar de estado una actividad. Cada cambio de estado exige un registro en la bitácora con quién, cuándo, qué hizo, qué quedó pendiente, el motivo si se pausa o bloquea y el siguiente paso. Al pausar por servicio, la actividad conserva su responsable y su siguiente paso. Pruebas de los cambios de estado permitidos y prohibidos.  
> * SIMON-S1-T08. Conector de RP-TECH de solo lectura (servicios del día y servicios con posventa pendiente), con el mapeo de estados de la sección Reglas de las vistas. Copia local con hora de sincronización; si RP-TECH falla, se conserva la última copia. Si el acceso todavía no está, se trabaja contra los datos de prueba con el mismo contrato y se cambia por configuración. Conector de SINOT simulado con el formato del contrato.  
> * SIMON-S1-T09. Reglas de puntos configurables y cálculo mensual por persona y por componente (puntualidad, asistencia, capacitación y servicios), con subtotales de actitud y aptitud, el componente que más pesa y el que más creció frente al mes anterior. Cada punto queda registrado con su origen. Se usan las reglas provisionales de la sección Reglas de las vistas.  
> * SIMON-S1-T10. Publicación en Hetzner con Docker: backend y frontend, HTTPS, variables de entorno fuera del repositorio y entorno de pruebas. El paso a producción se hace el viernes con aprobación.

Criterios de aceptación: las pruebas de los casos indicados pasan; una orden con un código inválido se rechaza; una actividad no cambia de estado sin su registro en la bitácora; una sincronización fallida queda registrada y no borra la copia anterior; el sistema responde por HTTPS en el entorno de pruebas.

### **C. Frontend**

> * SIMON-S1-T11. Base de la pantalla /pantalla/{codigo} en 1920×1080 con la estructura compartida aprobada: cabecera (logo, "Soporte técnico", título, estado Reproduciendo o Pausado, número de vista n/6, fecha y hora), línea de progreso, contenido central y franja inferior. Rotación con el orden y los segundos de la configuración (10 por defecto), suscripción en tiempo real al estado de la pantalla y reconexión automática si se corta internet, mostrando la hora del último dato. Control con el control remoto: flecha izquierda, anterior; flecha derecha, siguiente; botón central (OK), pausa o play. También responde a las teclas que usará la botonera: flechas, Av Pág, Re Pág, espacio, B y punto. La tecla no cambia la vista directamente: envía la orden al backend y la vista cambia cuando llega el nuevo estado.  
> * SIMON-S1-T12. Vistas 1/6 Servicios de hoy y 2/6 Puntualidad de hoy, según el diseño aprobado.  
> * SIMON-S1-T13. Vistas 3/6 Ranking del mes y 4/6 Meta del mes, según el diseño aprobado.  
> * SIMON-S1-T14. Vistas 5/6 Anuncio de hoy y 6/6 Actividades internas, según el diseño aprobado.  
> * SIMON-S1-T15. Administrador con login: vistas activas, orden y segundos; anuncio del día; mensajes de la marquesina (tipo, texto, inicio y fin); meta del mes (porcentaje); actividades internas (crear, asignar, cambiar de estado con su registro y ver la bitácora completa); y control de la pantalla (anterior, pausa o play, siguiente, ir a una vista) con su estado actual.

Criterios de aceptación: las seis vistas se ven como en el documento de vistas aprobadas, con textos de 28 px como mínimo y números principales de 80 px o más; ningún estado se indica solo con color; con la pantalla abierta en dos navegadores, una orden en uno cambia los dos en menos de 1 segundo; un cambio en el administrador se ve en la pantalla sin recargarla.

### **D. Televisor y pruebas**

> * SIMON-S1-T16. Instalación en el televisor Android TV de la sala: app de kiosco configurada para abrir SIMON al encender, en pantalla completa, sin apagar la pantalla y con recarga si se cuelga. Verificar si las funciones necesarias de la app requieren licencia. Probar el control remoto con las seis vistas. Guía paso a paso en docs/instalacion-tv.md. Pruebas con resultados en docs/pruebas/mvp.md: la pantalla corre 4 horas seguidas sin recargar, con el consumo de memoria anotado al inicio y al final; se corta la red 1 minuto y la pantalla se recupera sola; se apaga y enciende el televisor y SIMON vuelve solo.

Criterio de aceptación: SIMON corre en el televisor de la sala sin intervención y las tres pruebas están documentadas con su resultado, aunque alguna falle.

## **Reglas de las vistas**

Resumen para el desarrollo. El diseño manda el documento de vistas aprobadas.

### **Comunes**

> * Colores con significado fijo: rojo, urgente; coral, alerta; azul, programado, en atención o anuncio; ámbar, espera o por mejorar; verde, logro, terminado o lista para revisión; morado, sin técnico; gris, neutro.  
> * La franja inferior de las vistas 1 a 5 muestra solo mensajes importantes del día, con etiqueta de tipo: Urgente, Alerta, Anuncio, Por mejorar o Logro. Los urgentes van primero. Los manuales tienen inicio y fin; los automáticos desaparecen cuando su causa se resuelve. No repite los indicadores de las vistas.  
> * Sin datos o sin conexión, la vista muestra un mensaje claro y la hora del último dato, nunca una pantalla en blanco.

### **1/6 Servicios de hoy**

> * Indicadores: servicios hoy, urgentes, atendiendo ahora, sin técnico y por llamar (seguimiento).  
> * Columnas: N°, Prioridad, Hora, Técnico, Cliente con ícono de modalidad (pin, visita; monitor, remoto; herramienta, taller), Servicio, Máquina y Estado.  
> * Orden: urgentes primero, luego por hora; terminados al final. Con más de 9 servicios, páginas identificadas (Página 1/2) sin reducir la letra.  
> * Estados a partir de RP-TECH: Por programar se muestra como Sin técnico; Programado, como Programado; En atención, como Atendiendo; En espera, como Espera con su motivo (por ejemplo, Espera repuesto); Atendido, como Terminado. Cerrados y anulados no se muestran.  
> * RP-TECH todavía no tiene campo de prioridad. Mientras no exista, todos los servicios se muestran como Programado.

### **2/6 Puntualidad de hoy**

> * Lista de quienes llegaron a tiempo, en orden de llegada, con posición, nombre y hora; oro, plata y bronce para los tres primeros.  
> * Quienes llegaron tarde no aparecen con nombre: se muestra una representación gris con la cantidad, por ejemplo "+2".  
> * Indicadores: a tiempo hoy (por ejemplo, 8 de 10\) y tardanzas hoy con los minutos sumados desde la hora de entrada.  
> * Gráfico de tardanzas del equipo de las últimas tres semanas, con la semana actual destacada; racha de puntualidad más larga; franja ámbar "Por mejorar" con la meta del día siguiente y el horario.  
> * Por ahora, a tiempo hasta las 9:05 y tardanza desde las 9:06 (Reglamento Interno v1). Hora y tolerancia configurables.

### **3/6 Ranking del mes**

> * Solo los tres primeros. Por cada uno: puesto con distintivo, nombre, total, barra apilada de cuatro componentes, subtotales de actitud (puntualidad y asistencia) y aptitud (capacitación y servicios), "Más pesa" y "Creció".  
> * Reglas provisionales, configurables: puntual \+10 por día; asistencia \+5 por día sin falta; examen con 16 o más \+50; servicio cerrado sin reapertura \+20. Las reglas finales y el desempate los define la empresa.

### **4/6 Meta del mes**

> * Porcentaje grande y centrado, hito alcanzado, próximo hito y barra con marcas en 25% (bronce), 50% (plata), 75% (oro) y 100% (meta). Sin montos. El porcentaje lo ingresa el administrador.

### **5/6 Anuncio de hoy**

> * Un solo anuncio protagonista: fecha u hora, título, descripción breve y responsables. Si hay varios vigentes, rotan dentro del tiempo de la vista.

### **6/6 Actividades internas**

> * Título "Qué avanzar cuando estás disponible". Indicadores: en curso, pausadas por servicio y listas para revisión.  
> * Tabla: Técnico, Actividad interna, Estado y Siguiente paso. No repite clientes, máquinas ni órdenes de servicio.  
> * Franja inferior: una actividad disponible para tomar, con la condición de nivel o autorización.  
> * Estados: Asignada, En curso, Pausada por servicio, Bloqueada, Lista para revisión y Validada. Las validadas salen de la TV y quedan en el historial.  
> * La TV muestra el resumen actual; la bitácora completa se ve en el administrador.

## **Modelo de datos inicial**

Nombres en español y snake\_case. Todas las tablas llevan id (uuid), empresa\_id, creado\_en y actualizado\_en, igual que en RP-TECH. El equipo puede ajustarlo y explica los cambios en el informe de la entrega.

| Tabla | Campos principales |
| :---- | :---- |
| personas | nombre\_mostrar, rol (técnico, coordinación, administrativo o gerencia), activo, rptech\_id, sinot\_id, nombre\_en\_notas |
| pantallas | codigo (único), nombre, ubicacion, activa |
| pantallas\_vistas | pantalla\_id, tipo (servicios, puntualidad, ranking, meta, anuncio o actividades), orden, segundos, activa |
| pantallas\_estado | pantalla\_id, vista\_actual, en\_pausa, pausa\_hasta |
| dispositivos | pantalla\_id, codigo\_hash, activo, ultimo\_uso |
| ordenes | pantalla\_id, vista, accion, origen (control remoto, botonera o administrador), dispositivo\_id o usuario\_id |
| servicios\_copia | numero\_orden, fecha, hora, prioridad, persona\_id del técnico, cliente, modalidad, tipo\_servicio, linea\_maquina, estado, motivo\_espera, posventa\_pendiente, sincronizado\_en |
| marcaciones\_copia | persona\_id, fecha, hora\_entrada, estado (a\_tiempo, tardanza o falta), minutos\_tardanza, sincronizado\_en |
| notas\_copia | persona\_id, actividad, fecha, nota, sincronizado\_en |
| reglas\_puntos | componente (puntualidad, asistencia, capacitacion o servicios), evento, puntos, provisional, vigente\_desde, vigente\_hasta |
| puntos | persona\_id, regla\_id, puntos, origen\_tipo, origen\_id, fecha |
| metas | mes, porcentaje |
| anuncios | titulo, descripcion, fecha\_hora, responsables, inicio, fin |
| marquesina | tipo (urgente, alerta, anuncio, por\_mejorar o logro), texto, origen (manual o automatico), inicio, fin, activa |
| actividades | titulo, responsable\_id (vacío si está disponible para tomar), estado, siguiente\_paso, condicion\_para\_tomar, creada\_por, validada\_por, validada\_en |
| actividad\_registros | actividad\_id, autor\_id, accion (inicio, avance, pausa, retoma, bloqueo, entrega o validación), que\_hizo, pendiente, motivo, siguiente\_paso |
| sincronizaciones | fuente, inicio, fin, resultado, filas, error |
| configuracion | clave, valor (hora de entrada, tolerancia, segundos por defecto, minutos de pausa) |

## **Entregas**

> * Entrega 1, martes 24 a las 18:00: T01 a T04 completas y T11 con la vista Servicios de hoy rotando en el navegador con datos de prueba.  
> * Entrega 2, jueves 26 a las 18:00: T05 a T16. MVP publicado en el entorno de pruebas y funcionando en el televisor.  
> * Viernes 27: sprint review; las correcciones del review van en commits con su identificador y en un informe breve al cierre del día.

## **Protocolo de entrega**

El historial de commits cumple la función del diario. No se piden reporte diario, informe semanal ni video. Cada entrega lleva el código y un informe pauteado.

### **Código**

> * Un git bundle de cada repositorio, generado desde main: git bundle create simon-back\_AAAA-MM-DD.bundle \--all, y lo mismo para simon-front.  
> * Si además se envía un ZIP, se genera con git archive \--format=zip \-o simon-back\_AAAA-MM-DD.zip main, nunca comprimiendo la carpeta a mano.

### **Informe para revisión**

Va en simon-back, en docs/entregas/AAAA-MM-DD.md, sin emojis ni porcentajes sin fuente, con estas secciones en este orden:

| Sección | Contenido |
| :---- | :---- |
| Versión entregada | Hash del último commit de cada repositorio (git rev-parse HEAD) y rama. |
| Tareas | Por tarea: identificador, estado (completada, en curso o no iniciada), hashes de los commits A, B y C, archivos principales y comando para verificarla. |
| Resultados | Salida resumida de npm ci, npm run lint, npx tsc \--noEmit, npm test (con el número de pruebas aprobadas) y npm run build, en los dos repositorios. |
| Base de datos | Migraciones nuevas y qué hacen, tablas con RLS y cambios al modelo de datos con su porqué. |
| API | Endpoints nuevos o modificados: método, ruta, quién puede llamarlo y un ejemplo. |
| Conectores | Estado de cada fuente (real o con datos de prueba) y última sincronización exitosa. |
| Vistas | Qué vistas están terminadas y qué diferencias tienen con el diseño aprobado, si las hay. |
| Desviaciones | Qué se hizo distinto a este documento, y por qué. |
| Problemas abiertos y bloqueos | Qué falta, qué lo detiene y qué se necesita, de quién. |
| Preguntas para decidir | Decisión, opciones y recomendación del equipo. |
| Archivos generados con IA | Ruta, herramienta usada y qué se revisó y probó a mano. |
| Autocomprobación | Cada punto de la lista siguiente, marcado. |

### **Autocomprobación antes de enviar**

Si algún punto falla, la entrega no se envía:

> * git bundle verify indica que cada bundle está completo.  
> * Al clonar el bundle en una carpeta nueva, npm ci, npm test y npm run build terminan sin errores.  
> * git ls-files no muestra .env, imágenes de prueba, PDF, videos ni datos reales. Solo se aceptan el logo y los íconos de la interfaz.  
> * Cada bundle pesa menos de 5 MB y cada ZIP menos de 10 MB. Si pesa más, se incluyó node\_modules, .next, dist, imágenes o datos.  
> * unzip \-l del ZIP no muestra node\_modules, .next, dist ni .env.  
> * El hash del informe coincide con git rev-parse HEAD.

Nunca se envían .env, node\_modules, .next, dist, capturas, videos ni datos reales.

### **Commits y pull requests**

> * Cada tarea va en su rama, por ejemplo feature/SIMON-S1-T07-actividades.  
> * Cada tarea tiene tres etapas y cada etapa termina con su propio commit, hecho por quien la realizó, con el identificador al inicio del mensaje. A, implementación: el cambio funciona (SIMON-S1-T07-A: descripción breve). B, verificación: pruebas automáticas o, si no aplica, evidencia escrita (SIMON-S1-T07-B). C, documentación: README, contrato o comentario del porqué (SIMON-S1-T07-C).  
> * En las tareas sin código (contratos, acuerdos e instalación en el televisor), A es el trabajo, B su revisión por otro integrante y C la nota en el informe.  
> * Un pull request por tarea, con el identificador en el título, qué cambia y cómo probarlo. Lo revisa el integrante del área que conoce RP-TECH y SIREP. Cuando se integra, la tarea cuenta como completada.

## **Requisitos que entrega el coordinador**

> * Acceso al GitHub y al Supabase de la empresa para los cuatro integrantes.  
> * Acceso al servidor Hetzner y la dirección (dominio o subdominio) donde se publica SIMON.  
> * Coordinación con el equipo de RP-TECH para el acceso de solo lectura y con el equipo de SINOT para el formato de las marcaciones.  
> * Logo de GO Service LATAM en buena calidad y el documento de vistas aprobadas.  
> * El televisor de la sala disponible para la instalación y las pruebas desde el jueves 26\.

## **Decisiones pendientes**

| Tema | Quién decide |
| :---- | :---- |
| Campo de prioridad en RP-TECH (hoy se atiende por orden de llegada) | Gerencia |
| Reglas finales de puntos y criterio de desempate | Gerencia y Coordinación |
| Horario y tolerancia definitivos para la vista de puntualidad | Gerencia, según el reglamento |
| Quién crea, asigna y valida las actividades internas | Coordinación |
| Si el gerente participa en el ranking | Gerencia |
| Formato de las marcaciones que entrega SINOT | Equipos de SINOT y de SIMON |

## **Definición de terminado del sprint**

> * Las 16 tareas cumplen sus criterios de aceptación y están integradas en main por pull request.  
> * Las seis vistas rotan en el televisor de la sala con el diseño aprobado y se controlan con el control remoto a través del backend.  
> * Las actividades internas se gestionan desde el administrador con su bitácora completa.  
> * Los servicios se leen de RP-TECH o, si el acceso no llegó, de los datos de prueba con el mismo contrato.  
> * Las dos entregas llegaron con su informe y pasaron la autocomprobación.

## **Ruta de desarrollo**

El proyecto avanza por etapas. Cada etapa termina cuando se cumple su criterio de salida, y la siguiente queda definida antes de que termine la anterior. Esta ruta se actualiza al cerrar cada etapa.

| Etapa | Contenido | Criterio de salida | Estado |
| :---- | :---- | :---- | :---- |
| 1\. Base (Entrega 1\) | Repositorios, base de datos, datos de prueba, contratos y estructura de la pantalla | La base se reconstruye desde cero y la vista de servicios rota en el navegador. Estimado: martes 24 de noviembre | En curso |
| 2\. MVP completo (Entrega 2\) | Seis vistas, administrador, actividades con bitácora, órdenes en tiempo real, conector de RP-TECH, publicación e instalación en el televisor | SIMON corre en el televisor de la sala y se controla con el control remoto. Estimado: jueves 26 de noviembre | Siguiente |
| 3\. Sprint review y producción | Revisión del MVP en el televisor y correcciones | MVP aprobado y publicado en producción. Estimado: viernes 27 de noviembre | Pendiente |
| 4\. Mejoras y datos reales (Sprint 2\) | Ajustes del review, conexión real con SINOT y el Sheet de notas, botonera Bluetooth, registro de avances de los técnicos desde el celular y reglas de puntos definitivas | Las seis vistas muestran datos reales y la botonera controla la pantalla. Estimado: viernes 4 de diciembre | Pendiente |
| 5\. Documentación y cierre | README, arquitectura, guía de despliegue, guía de instalación en el televisor y manual del administrador | El proyecto se instala, se prueba y se despliega desde cero siguiendo solo la documentación | Pendiente |

Estado actual: inicio de la etapa 1, con cierre estimado el martes 24 de noviembre.

# **SIMON: Sprint 2, módulo de RP-TECH y cuatro vistas**

Asignación de tareas del equipo de desarrollo  
Empieza el viernes 4 de diciembre de 2026\. Entrega 1: lunes 7 a las 18:00. Entrega 2: miércoles 9 a las 18:00. Revisión en el televisor con datos reales: viernes 11\. Lo que este sprint cambia reemplaza a lo dicho en el Sprint 1\.

## **Punto de partida**

Revisado contra el código de las entregas del 3 de diciembre:

* **simon-front:** ocho vistas, administrador con editores y control compartido de la TV. Los formularios guardan en localStorage o en tablas de Supabase creadas sin migraciones (services, service\_board, announcements, screen\_control y music\_control). La puntualidad se guarda ya calculada, con porcentajes y conteos escritos a mano, como texto JSON dentro de la columna playlist\_id de una fila oculta de music\_control. Los nombres del personal se escriben a mano en cada registro y el login es simulado.  
* **simon-back:** NestJS con API de vistas, órdenes, actividades y puntos, y un conector que copia los servicios de RP-TECH por HTTP. No se publicó (T10 no iniciada) y la puntualidad usa 09:00 con 5 minutos de tolerancia. El ZIP enviado pesó 130 MB porque incluía node\_modules, y no se generó el bundle.  
* **rp-tech-backend:** es solo la base de datos en Supabase, sin API propia: el frontend de RP-TECH se conecta directo y la base decide qué se permite. Tiene más de 400 pruebas pgTAP, la función simon\_servicios con su función del servidor (docs/contrato-simon.md) y el acompañante de la visita (reportes.acompanante\_id).

Lo que cambia en este sprint: SIMON pasa a ser un módulo de RP-TECH; el alcance se reduce a las cuatro vistas aprobadas el 3 de diciembre; y los formularios temporales se formalizan: guardan datos de origen (personas, marcaciones, novedades y servicios), nunca resultados calculados.

## **Objetivo del sprint**

Que el viernes 11 las cuatro vistas aprobadas se vean en el televisor de la sala con datos reales del personal y de los servicios, cargados por formulario o importados del archivo del huellero, y calculados en la base de RP-TECH con las reglas de este documento. Nada espera a SINOT ni a que toda la programación diaria esté registrada en RP-TECH.

## **Alcance**

Entran cuatro vistas, en este orden de rotación:

1. Servicios de hoy (programación de soporte técnico).  
2. Puntualidad de hoy.  
3. Puntualidad de la semana.  
4. Puntualidad del mes.

Entran también los formularios del administrador, la importación del huellero, el control de la pantalla, la publicación y la instalación en el televisor.  
No entran y no se tocan: ranking, puntos, actitudes, aptitudes, certificaciones, meta comercial, anuncios, actividades internas y marquesina. Las vistas que ya existen para esos temas se desactivan en la configuración, sin borrarlas. La música de fondo y el tema oscuro quedan apagados por defecto porque no están en el diseño aprobado.

## **Decisiones tomadas**

* SIMON es un módulo de RP-TECH: sus tablas y reglas viven en el proyecto de Supabase de RP-TECH, con migraciones en el repositorio rp-tech-backend. Usa los mismos usuarios, roles y empresa, y lee los servicios directo de las tablas de RP-TECH, sin copia ni sincronización.  
* Las tablas y funciones del módulo llevan el prefijo simon\_ en el esquema public. Las migraciones del módulo solo agregan: no modifican tablas ni funciones existentes de RP-TECH, igual que se hizo con el histórico. La única excepción es el alta del rol pantalla en la tabla roles.  
* Cada vista se calcula en la base con una función que devuelve el JSON de la vista; la pantalla solo dibuja. Las reglas quedan en un solo lugar, con pruebas pgTAP, y SINOT podrá usar la misma regla de tardanza.  
* simon-back queda congelado: no se borra y su único cambio es una nota en el README que indica dónde siguen sus reglas. Lo útil (orden de los servicios, horario configurable y órdenes de la pantalla) se pasa a funciones de la base. El conector por HTTP y la función del servidor simon-servicios quedan sin uso dentro del módulo. Motivo: RP-TECH no tiene servidor propio, y un servidor más solo para SIMON agregaba un despliegue que no llegó a hacerse.  
* simon-front sigue como aplicación aparte (/pantalla/{codigo} y /admin), con el login de RP-TECH. Pasar sus pantallas al frontend de RP-TECH queda para la fase 2\.  
* La TV entra con un usuario propio de rol pantalla, que solo ejecuta las funciones de las vistas y de órdenes y lee el estado de su pantalla. La sesión queda guardada en la app de kiosco.  
* Todo se aplica primero en el proyecto de pruebas de RP-TECH y pasa a producción con aprobación en la Entrega 2\.  
* La asistencia entra por tres vías al mismo destino (simon\_marcaciones): importación del archivo del huellero, registro manual en el administrador y, cuando esté listo, SINOT.  
* Los servicios salen de RP-TECH, del formulario manual o de ambos, según la configuración. El formulario manual sirve para validar mientras la programación diaria no se registre completa en RP-TECH.  
* Las vistas de puntualidad muestran a todo el personal con su hora, incluidas las tardanzas, como en el diseño aprobado. Esto reemplaza la regla del Sprint 1 de no mostrar los nombres de quienes llegaron tarde.

## **Frentes de trabajo**

| Frente | Repositorio | Tareas | Revisión de pull requests |
| :---- | :---- | :---- | :---- |
| Contrato (los dos frentes) | rp-tech-backend y simon-front | T01 | Un integrante de cada frente |
| Frente B, backend del módulo | rp-tech-backend | T02 a T08 | Líder de RP-TECH, como indica el README de ese repositorio. Cada pull request se avisa antes al equipo de RP-TECH, que está en cierre. |
| Frente A, frontend | simon-front | T09 a T17 | Integrante del frontend que conoce RP-TECH y SIREP |

El frente A puede dividirse en dos grupos, vistas de la TV (T09 a T13) y administrador (T14 a T16), y repartirse las tareas dentro de cada grupo. El reparto se anota en el informe de la entrega.

## **Reglas de este sprint**

* Las vistas se construyen como en las capturas aprobadas, con los ajustes de la sección Reglas de las vistas. Lo que no se pueda hacer igual se pregunta antes de cambiarlo.  
* Los nombres, horas y porcentajes de las capturas son ilustrativos: no se copian como datos ni como reglas.  
* Un dato faltante se muestra como faltante ("—"), nunca como cero.  
* Horario, tolerancia, días laborables, segundos por vista y minutos de pausa salen de simon\_configuracion, no del código.  
* Nada se escribe a mano si existe en una lista: personas, clientes, tipos de servicio, líneas, atención y motivos de espera se eligen del catálogo de SIMON o de RP-TECH.  
* Una persona se identifica por su registro en simon\_personas (código del huellero o perfil de RP-TECH), nunca por cómo está escrito su nombre. Así nadie aparece dos veces.  
* Los datos reales (nombres del personal, marcaciones y clientes) nunca van al repositorio, a los datos de ejemplo ni a las pruebas.  
* En rp-tech-backend no se edita una migración ya integrada, y supabase db reset y supabase test db pasan completos: las pruebas existentes de RP-TECH y las nuevas.  
* Ningún estado se indica solo con color: siempre color y palabra, o color y símbolo.  
* Nadie sube cambios directo a main. Cada tarea va en su rama, con sus tres commits A, B y C, y se integra con un pull request revisado. Una tarea sin sus tres commits no cuenta como completada.

## **Calendario**

| Día | Qué debe quedar |
| :---- | :---- |
| Viernes 4 | Lectura de este documento y preguntas. Contrato en los dos repositorios (T01). Frente B: migración base en local (T02). Frente A: base de la pantalla con datos de ejemplo (T09) y primeras vistas. |
| Lunes 7 | Entrega 1 a las 18:00: módulo aplicado en el proyecto de pruebas con T02 a T04; las cuatro vistas con datos de ejemplo en el navegador; login real; formularios de personal, marcaciones y novedades guardando en las tablas del módulo. |
| Martes 8 | Funciones de puntualidad, importación y órdenes. Importación de noviembre y de la semana en curso. Vistas conectadas a las funciones. |
| Miércoles 9 | Entrega 2 a las 18:00: todo el sprint. Módulo en producción con aprobación. SIMON publicado y corriendo en el televisor con datos reales. |
| Jueves 10 | Uso real: marcaciones y servicios del día cargados por la coordinación. Registro de hallazgos. |
| Viernes 11 | Revisión en el televisor. Correcciones con su identificador e informe breve al cierre del día. |

## **Tareas**

### **Contrato (los dos frentes, viernes 4\)**

* SIMON-S2-T01. Contrato de las vistas v1. La sección Contrato de las vistas de este documento se copia a docs/contrato-vistas-simon.md en rp-tech-backend y en simon-front. En simon-front se escriben los tipos TypeScript de las cuatro respuestas y los datos de ejemplo en JSON, con nombres ficticios y los casos límite de la sección Reglas de asistencia. Cualquier ajuste al contrato lo acuerdan los dos frentes el mismo día, se cambia en los dos repositorios y se anota en docs/decisiones/.

Criterio de aceptación: los dos repositorios tienen el mismo archivo de contrato, y los datos de ejemplo cumplen los tipos.

### **B. Backend del módulo (rp-tech-backend)**

* SIMON-S2-T02. Migración base del módulo: tablas de la sección Modelo de datos del módulo, alta del rol pantalla, RLS por empresa y por rol según la tabla de permisos, Realtime en simon\_pantalla\_estado y configuración inicial (pantalla TV-SALA-01 con las cuatro vistas de 10 segundos). Datos de prueba en supabase/seeds/04\_simon.sql, con nombres ficticios: 15 personas (5 del equipo técnico, 2 por revisar), marcaciones de 5 semanas que cubren los casos límite, novedades de cada tipo y 12 servicios manuales en todos los estados.  
* SIMON-S2-T03. Regla de asistencia: simon\_asistencia\_dia(desde, hasta) devuelve una fila por persona y día con estado, hora de ingreso, minutos de tardanza, si fue en cliente y motivo, según la sección Reglas de asistencia. Cada caso límite de esa sección es una prueba pgTAP.  
* SIMON-S2-T04. Servicios de hoy: simon\_vista\_programacion(pantalla, fecha) une los servicios de RP-TECH y los manuales según la fuente configurada, con el mapeo de estados, el orden, los indicadores y los nombres cortos de la sección Reglas de las vistas. Pruebas: cerrados y anulados no aparecen; un caso por programar aparece como sin técnico; un caso atendido de otro día cuenta en por llamar pero no aparece en la lista; el orden es el indicado.  
* SIMON-S2-T05. Vistas de puntualidad: simon\_vista\_puntualidad\_dia, simon\_vista\_puntualidad\_semana y simon\_vista\_puntualidad\_mes, construidas sobre la regla de T03 y con la respuesta del contrato. Pruebas: el denominador del porcentaje, el "sin dato" cuando no hay ingresos, la evolución mensual y a qué mes pertenece cada semana.  
* SIMON-S2-T06. Importación de marcaciones: simon\_importar\_marcaciones(archivo, filas) guarda sin duplicados, crea como por revisar a las personas con un código del huellero que no existe, registra el lote en simon\_importaciones y devuelve el resumen del contrato. Pruebas: importar dos veces el mismo archivo no agrega marcaciones; una persona por revisar no aparece en las vistas.  
* SIMON-S2-T07. Pantalla y órdenes: simon\_orden(pantalla, accion, vista) actualiza simon\_pantalla\_estado y registra la orden en simon\_ordenes. La pausa guarda pausa\_hasta (10 minutos configurables) y, vencida esa hora, la pantalla la considera levantada sin necesidad de tareas programadas. Pruebas de permisos (la pantalla solo ordena a su propia pantalla) y de la pausa.  
* SIMON-S2-T08. Producción y documentación: el módulo se aplica en el proyecto de pruebas para la Entrega 1 y en producción, con aprobación, para la Entrega 2\. Se crea el usuario de la TV con el rol pantalla. El README de rp-tech-backend suma una sección SIMON (tablas, funciones, permisos y cómo probar). docs/contrato-simon.md indica que la función simon-servicios queda sin uso por el módulo. El README de simon-back explica que quedó congelado y dónde siguen sus reglas.

Criterios de aceptación: supabase db reset y supabase test db pasan completos; los casos límite de Reglas de asistencia y de los cálculos son pruebas pgTAP con el resultado de la tabla; un usuario con el rol pantalla no puede leer simon\_personas ni simon\_marcaciones y sí ejecutar las funciones de las vistas; ninguna migración del módulo modifica una tabla o función existente de RP-TECH; las cuatro respuestas cumplen el contrato campo por campo; las funciones usan la fecha de Lima.

### **A. Frontend (simon-front)**

* SIMON-S2-T09. Base de la pantalla para el módulo. Conexión al proyecto de Supabase de RP-TECH (pruebas y luego producción). Login real con los usuarios de RP-TECH: el administrador entra con los roles superadmin, gerente o coordinador, y la TV con el usuario de rol pantalla. Repositorio de datos que llama a las funciones del contrato, con un modo de datos de ejemplo que usa los JSON de T01. Solo las cuatro vistas activas y contador n/4. Cabecera común en las cuatro vistas, también en la mensual. Control con el control remoto por simon\_orden y Realtime, como en el Sprint 1; se conecta cuando T07 esté en el proyecto de pruebas y, hasta entonces, la TV rota sola. La TV vuelve a pedir los datos de cada vista cada vez que la muestra. Se dejan de usar las tablas services, service\_board, screen\_control y music\_control, y el informe indica en qué proyecto de Supabase se crearon.  
* SIMON-S2-T10. Vista Servicios de hoy, según la captura aprobada y la sección Reglas de las vistas.  
* SIMON-S2-T11. Vista Puntualidad de hoy, según la captura aprobada y la sección Reglas de las vistas.  
* SIMON-S2-T12. Vista Puntualidad de la semana, según la captura aprobada y la sección Reglas de las vistas.  
* SIMON-S2-T13. Vista Puntualidad del mes, según la captura aprobada y la sección Reglas de las vistas.  
* SIMON-S2-T14. Administrador: personal, marcaciones del día y novedades, según la sección Formularios del administrador.  
* SIMON-S2-T15. Administrador: importación del archivo del huellero, según la sección Formularios del administrador. Se importan noviembre completo y diciembre hasta la fecha.  
* SIMON-S2-T16. Administrador: servicios manuales y configuración (horario, fuente de servicios, texto de la meta, vistas, segundos y minutos de pausa).  
* SIMON-S2-T17. Publicación e instalación: simon-front en Hetzner con Docker y HTTPS, en el subdominio que se asigne; app de kiosco en el televisor de la sala; las tres pruebas del Sprint 1 (4 horas sin recargar, corte de red de 1 minuto, apagado y encendido) más una prueba de lectura a 3 y 4 metros, con resultados en docs/pruebas/sprint2.md. Guía en docs/instalacion-tv.md.

Criterios de aceptación: las cuatro vistas se ven como las capturas aprobadas con los ajustes de este documento, a 1920 × 1080, con textos de 28 px o más y números principales de 80 px o más; con 16 personas no se oculta a nadie ni se reduce la letra; un dato faltante se ve como "—"; una marcación registrada en el administrador aparece en la TV en la siguiente vuelta de la rotación, sin recargar; una orden del control remoto cambia la TV en menos de 1 segundo; las marcaciones del día de 15 personas se registran en menos de 2 minutos, cronometrado; los formularios se revisan con capturas en 1366 × 768 y 360 × 800\.

## **Reglas de las vistas**

Las capturas aprobadas mandan en distribución y apariencia. Esta sección fija lo que las capturas no dicen y los textos de ejemplo que se quitan.

### **Comunes a las cuatro vistas**

* 16:9 a 1920 × 1080, fondo blanco, Montserrat, logo de GO Service LATAM arriba a la izquierda y magenta como acento.  
* Cabecera: logo, área ("Soporte técnico" en servicios; "Personal GO Service" en puntualidad), título con la fecha o el período, estado Reproduciendo o En pausa, número de vista n/4 y hora. La vista mensual usa esta misma cabecera, aunque en su captura tenga otra.  
* Textos de 28 px como mínimo en nombres y datos; leyendas y notas al pie de 22 px como mínimo; números principales de 80 px o más.  
* Colores con significado fijo, siempre con palabra o símbolo: verde con ✓, a tiempo; ámbar con ▲, tardanza; gris con "—", sin registro; rojo, falta o urgente; gris claro con el motivo, no aplica; morado, sin técnico; azul, programado o atendiendo; verde, terminado.  
* Si el contenido no entra, la vista se pagina (Página 1/2) sin reducir la letra ni ocultar a nadie. Cada página dura los segundos de la vista.  
* Sin datos o sin conexión, la vista muestra un mensaje claro y la hora del último dato, nunca una pantalla en blanco.  
* Las personas se muestran con su nombre\_mostrar, sin separadores como "/" y sin mayúsculas sostenidas. En Servicios de hoy se usa el nombre\_corto.

### **1\. Servicios de hoy**

* Indicadores: servicios hoy (visitas programadas para hoy en cualquier estado visible, más los casos sin técnico), urgentes (prioridad urgente sin terminar), atendiendo ahora, sin técnico y por llamar (seguimiento: casos atendidos que esperan la llamada de posventa, de cualquier fecha).  
* Columnas, en este orden: N.º, Cliente, Servicio, Técnico, Fecha, Hora, Prioridad y Estado. La captura no tiene Fecha: se agrega entre Técnico y Hora.  
* N.º es el correlativo de la lista (1, 2, 3…), no el número de caso. El número de caso de RP-TECH se conserva en los datos y no se muestra. La columna tiene ancho fijo para que el número no salte de línea.  
* Cliente: razón social sin la forma societaria (S.A.C., S.A., S.R.L., E.I.R.L.), cortada con puntos suspensivos si no entra. Delante, el ícono de atención: pin, en el local del cliente (visita); monitor, remoto; herramienta, en nuestro local (taller). Leyenda al pie.  
* Servicio: nombre corto del tipo de servicio y la línea de la máquina entre paréntesis, en la misma celda, por ejemplo "Perfilación (DTF)". Sin línea, va sin paréntesis. Nombres cortos iniciales, editables en la configuración: Inspección y diagnóstico, Inspección; Instalación, Instalación; Mantenimiento general, Mantenimiento; Entrenamiento técnico, Entrenamiento; Perfilación de color, Perfilación.  
* Técnico: nombre corto; "Sin asignar" en morado si no tiene. El acompañante viene en los datos y no se muestra en esta versión.  
* Fecha "03 dic"; Hora "08:00", o "—" si no tiene.  
* Prioridad: Normal o Urgente (rojo), con la leyenda "Urgente \= máquina parada". RP-TECH no tiene prioridad: sus servicios salen como Normal hasta que se decida ese campo. En el formulario manual se elige.  
* Estado a partir de RP-TECH: por programar, Sin técnico; programado, Programado; en atención, Atendiendo; en espera, En espera con su motivo; atendido, Terminado. Cerrados y anulados no se muestran.  
* Qué entra en la lista: las visitas con fecha programada hoy (programadas, en atención y terminadas), los casos por programar y los casos en espera. No entran visitas de otros días.  
* Orden: urgentes primero; luego los que tienen hora, por hora; luego los que no tienen hora (sin técnico y en espera), por fecha; terminados al final. Páginas de 9 filas.

### **2\. Puntualidad de hoy**

* Título "Puntualidad de hoy" con la fecha grande, por ejemplo "(03 dic 2026)".  
* Lista completa del personal activo en dos columnas, "Ingresos de hoy" y "Continuación", con N.º, nombre, llave de equipo técnico y hora. "Ingresos de hoy" se llena con todas las filas que quepan en su altura y el resto pasa a "Continuación"; cada página muestra el doble de esa cantidad (en pantallas angostas, con columnas apiladas, se usan 8 por columna).  
* Orden: primero quienes tienen ingreso, por hora (a igual hora, por nombre); después sin registro, falta y no aplica, por nombre dentro de cada grupo.  
* Oro, plata y bronce solo para los tres primeros que llegaron a tiempo.  
* Tardanza: la hora en ámbar con ▲ y los minutos (por ejemplo "08:51 ▲ \+6"). Sin registro: "—" y la palabra "Sin registro". Falta: "Falta". No aplica: el motivo (Vacaciones, Permiso, Licencia o Feriado). Ingreso en cliente: la hora y "En cliente".  
* Antes de la hora límite (08:51), quien todavía no marcó aparece con "—" y sin estado, porque aún puede llegar a tiempo.  
* Columna derecha, de arriba abajo: Resumen de hoy, con "A tiempo hoy" como número principal y, en una línea compacta, tardanzas, sin registro y faltas; Puntualidad de la semana en curso, una barra por día de lunes a sábado (los días que aún no llegan quedan vacíos, sin porcentaje) y el promedio; Comparación por equipo, equipo técnico frente al resto del personal en la semana en curso.  
* Franja inferior: el texto de la meta de la configuración ("Meta de mañana: 0 tardanzas" por defecto) y "SIMON · Soporte que te hace avanzar".  
* Se quitan los textos de ejemplo de la captura: "Propuesta · datos semanales ilustrativos", "Semana anterior · Ejemplo", "Por validar con registros completos", "13 registros visibles · 2 nombres por confirmar" y "Falta confirmar el equipo de los demás colaboradores".

### **3\. Puntualidad de la semana**

* Título "Puntualidad de la semana" con el rango, por ejemplo "23–28 nov 2026". Se muestra la última semana completa, de lunes a sábado.  
* Columnas: Personal, una por día con su número (Lun 23 a Sáb 28\) y A tiempo.  
* Celdas: ✓ en verde, a tiempo; ▲ con los minutos en ámbar, tardanza ("+12 min"); "—" en gris, sin registro; "Falta" en rojo; el motivo corto en gris claro, no aplica (Vac., Perm., Lic., Feriado). Un feriado de toda la empresa ocupa la columna completa.  
* A tiempo: días a tiempo sobre días con ingreso registrado, por ejemplo "5/6". Sin ningún ingreso en la semana: "—".  
* Orden: equipo técnico primero y luego el resto, cada grupo por nombre. No es un ranking.  
* Leyenda con los cinco estados y la llave de equipo técnico. Se quitan "Datos ilustrativos · Límite de ejemplo 09:00", "Alternativa 2 · Mapa de puntualidad" y "Resalta los retrasos · Sin repetir horas ni ejes".  
* Hasta 16 filas por página.

### **4\. Puntualidad del mes**

* Título "Puntualidad mensual" con el mes y la marca "Cerrado" o "Parcial al 18 dic". Se muestra el mes en curso cuando ya tiene dos semanas completas; antes, el mes anterior, cerrado.  
* Columnas: Personal, una por semana del mes con su rango, y Evolución.  
* Cada celda muestra el porcentaje de la semana y su punto en la línea. Sin dato: "—", y la línea se corta. Todas las filas usan la misma escala de 0 a 100 %.  
* Evolución: diferencia en puntos porcentuales entre la última semana completa con datos y la primera semana con datos. ↑ Mejoró en verde desde \+1 pp; ↓ Empeoró en ámbar desde −1 pp; → Se mantuvo en gris entre ambos. Con menos de dos semanas con datos: "Sin datos".  
* Pie: "Porcentaje de llegadas a tiempo sobre los días con ingreso registrado. Faltas, permisos y días sin registro no entran en el porcentaje. Cambio: última semana frente a la primera; pp \= puntos porcentuales."  
* Mismo orden que la vista semanal. No se agregan puntos, capacitación ni servicios: es una vista de puntualidad.

## **Reglas de asistencia**

Las tres vistas de puntualidad usan esta misma regla, calculada en simon\_asistencia\_dia. Valores iniciales de simon\_configuracion, tomados del reglamento vigente: entrada 08:45, tolerancia hasta 08:50, tardanza desde 08:51, lunes a sábado, ingreso en cliente hasta las 09:30.

* Día laborable: lunes a sábado, configurable para la empresa y, si hace falta, por persona. El domingo no aparece.  
* Ingreso: la primera marcación del día hasta las 12:00 (ingreso\_hasta). Las marcaciones posteriores (refrigerio y salida) no cuentan como ingreso.  
* A tiempo: ingreso hasta las 08:50:59. Tardanza: desde las 08:51:00. Minutos de tardanza: ingreso menos la hora de entrada, en minutos completos (08:51 da \+6).  
* Si una persona tiene otro horario, se registra en su ficha (hora de entrada y tolerancia propias).  
* Novedades que registra la coordinación: falta (ausencia confirmada); permiso, vacaciones o licencia (no aplica, con su motivo); feriado de toda la empresa (no aplica); ingreso en cliente, con la hora de llegada reportada y la hora límite (09:30 por defecto, como Gamarra en el reglamento, u otra que asigne el coordinador): a tiempo hasta la hora límite y, después, tardanza con los minutos contados desde la hora límite.  
* Permiso, vacaciones, licencia y feriado mandan sobre la marcación. Una marcación de ingreso manda sobre una falta registrada, y el formulario avisa la contradicción.  
* Sin registro: día laborable sin ingreso ni novedad, pasada la hora límite. No es una falta.  
* Solo cuentan las personas activas, desde su fecha de ingreso y hasta su fecha de cese.  
* Porcentaje de puntualidad: días a tiempo entre días con ingreso (a tiempo más tardanza). Falta, sin registro y no aplica no entran. Sin ingresos, no hay dato.  
* Porcentajes de un día, una semana o un grupo: suma de días a tiempo entre suma de ingresos, nunca el promedio de porcentajes.  
* Semana: de lunes a sábado. Cada semana pertenece al mes que contiene su jueves. Noviembre de 2026 tiene las semanas 2–7, 9–14, 16–21 y 23–28; la semana del 30 de noviembre al 5 de diciembre es de diciembre.  
* Los porcentajes se redondean al entero. La evolución se calcula con los valores sin redondear y se redondea al final.  
* Todas las fechas y horas son de Lima (America/Lima).

### **Casos límite**

| Situación | Resultado |
| :---- | :---- |
| Ingreso 08:50:59 | A tiempo |
| Ingreso 08:51:00 | Tardanza, \+6 min |
| Ingreso 10:08 | Tardanza, \+83 min |
| Marcaciones 08:40 y 08:41 | Ingreso 08:40, a tiempo |
| Ninguna marcación hasta las 12:00 y una a las 13:02 | Sin registro |
| Hoy a las 08:40, sin marcación ni novedad | Pendiente, sin estado |
| Día pasado, sin marcación ni novedad | Sin registro; no entra en el porcentaje |
| Falta registrada, sin marcación | Falta |
| Falta registrada y marcación 08:47 | A tiempo; el formulario avisa la contradicción |
| Vacaciones registradas y marcación 09:30 | No aplica (Vacaciones) |
| Ingreso en cliente 09:20, límite 09:30 | A tiempo, en cliente |
| Ingreso en cliente 09:40, límite 09:30 | Tardanza, \+10 min, en cliente |
| Domingo | No aparece |
| Persona que ingresó a la empresa el miércoles | Lunes y martes: no aplica |
| Semana con 4 a tiempo, 1 tardanza y 1 sin registro | 4/5 |
| Semana sin ningún ingreso | — |
| Mes: primera semana 3 de 6 (50 %), última completa 5 de 6 (83 %) | Mejoró, \+33 pp |
| Mes con una sola semana con datos | Sin datos |
| Persona por revisar con marcaciones importadas | No aparece hasta que se confirma |

## **Contrato de las vistas (v1)**

Cada vista es una función de la base (RPC) que devuelve un JSON. La pantalla la llama con supabase.rpc cada vez que muestra la vista. Sin fecha, la función usa la de hoy en Lima. Las listas llegan ya ordenadas. Los ejemplos usan nombres ficticios.  
Valores fijos: estado de servicio programado, atendiendo, en\_espera, sin\_tecnico o terminado; atencion visita, remoto o local; prioridad normal o urgente; estado de asistencia a\_tiempo, tardanza, sin\_registro, falta, no\_aplica o pendiente; evolución mejoro, empeoro, se\_mantuvo o sin\_datos.

### **simon\_vista\_programacion(p\_pantalla text, p\_fecha date)**

{  
  "fecha": "2026-12-03",  
  "fuente": "ambas",  
  "indicadores": { "servicios\_hoy": 17, "urgentes": 0, "atendiendo": 0,  
                   "sin\_tecnico": 2, "por\_llamar": 3 },  
  "servicios": \[  
    { "n": 1, "origen": "rptech", "numero\_orden": "OS-2026-00152",  
      "cliente": "Textiles Andinos S.A.C.", "atencion": "visita",  
      "servicio": "Mantenimiento", "maquina": "DTF",  
      "tecnico": "Luis", "acompanante": null,  
      "fecha": "2026-12-03", "hora": "08:00",  
      "prioridad": "normal", "estado": "programado", "motivo\_espera": null },  
    { "n": 5, "origen": "manual", "numero\_orden": null,  
      "cliente": "Estampados Lucero", "atencion": "local",  
      "servicio": "Perfilación", "maquina": "DTF",  
      "tecnico": null, "acompanante": null,  
      "fecha": "2026-12-02", "hora": null,  
      "prioridad": "normal", "estado": "sin\_tecnico", "motivo\_espera": null }  
  \]  
}

### **simon\_vista\_puntualidad\_dia(p\_pantalla text, p\_fecha date)**

{  
  "fecha": "2026-12-03", "hora\_entrada": "08:45", "tolerancia\_hasta": "08:50",  
  "limite\_pasado": true,  
  "resumen": { "a\_tiempo": 9, "tardanzas": 4, "sin\_registro": 1, "faltas": 0,  
               "no\_aplica": 1, "pendientes": 0, "personal": 15 },  
  "personas": \[  
    { "orden": 1, "persona\_id": "uuid", "nombre": "Luis Ramos", "equipo\_tecnico": true,  
      "estado": "a\_tiempo", "hora": "08:34", "minutos": null,  
      "en\_cliente": false, "motivo": null },  
    { "orden": 10, "persona\_id": "uuid", "nombre": "Ana Torres", "equipo\_tecnico": false,  
      "estado": "tardanza", "hora": "08:51", "minutos": 6,  
      "en\_cliente": false, "motivo": null },  
    { "orden": 15, "persona\_id": "uuid", "nombre": "Rosa Quispe", "equipo\_tecnico": false,  
      "estado": "no\_aplica", "hora": null, "minutos": null,  
      "en\_cliente": false, "motivo": "Vacaciones" }  
  \],  
  "semana": { "desde": "2026-11-30", "hasta": "2026-12-05", "promedio": 88,  
    "dias": \[ { "fecha": "2026-11-30", "a\_tiempo": 9, "ingresos": 12, "porcentaje": 75 },  
              { "fecha": "2026-12-04", "a\_tiempo": 0, "ingresos": 0, "porcentaje": null } \] },  
  "equipos": \[ { "equipo": "tecnico", "a\_tiempo": 16, "ingresos": 20, "porcentaje": 80 },  
               { "equipo": "resto", "a\_tiempo": 36, "ingresos": 39, "porcentaje": 92 } \],  
  "meta": "Meta de mañana: 0 tardanzas"  
}

### **simon\_vista\_puntualidad\_semana(p\_pantalla text, p\_lunes date)**

Sin p\_lunes, devuelve la última semana completa.  
{  
  "desde": "2026-11-23", "hasta": "2026-11-28",  
  "dias": \[ { "fecha": "2026-11-23", "feriado": false } \],  
  "personas": \[  
    { "persona\_id": "uuid", "nombre": "Luis Ramos", "equipo\_tecnico": true,  
      "celdas": \[ { "fecha": "2026-11-23", "estado": "a\_tiempo" },  
                  { "fecha": "2026-11-24", "estado": "tardanza", "minutos": 12 },  
                  { "fecha": "2026-11-25", "estado": "sin\_registro" },  
                  { "fecha": "2026-11-26", "estado": "falta" },  
                  { "fecha": "2026-11-27", "estado": "no\_aplica", "motivo": "Permiso" },  
                  { "fecha": "2026-11-28", "estado": "a\_tiempo" } \],  
      "a\_tiempo": 2, "ingresos": 3 }  
  \]  
}

### **simon\_vista\_puntualidad\_mes(p\_pantalla text, p\_anio int, p\_mes int)**

Sin año ni mes, aplica la regla de la sección Reglas de las vistas (mes en curso con dos semanas completas o, si no, el anterior).  
{  
  "anio": 2026, "mes": 11, "periodo": "cerrado", "al": null,  
  "semanas": \[ { "desde": "2026-11-02", "hasta": "2026-11-07", "completa": true },  
               { "desde": "2026-11-09", "hasta": "2026-11-14", "completa": true },  
               { "desde": "2026-11-16", "hasta": "2026-11-21", "completa": true },  
               { "desde": "2026-11-23", "hasta": "2026-11-28", "completa": true } \],  
  "personas": \[  
    { "persona\_id": "uuid", "nombre": "Luis Ramos", "equipo\_tecnico": true,  
      "porcentajes": \[ 50, 67, null, 100 \],  
      "evolucion": { "tipo": "mejoro", "pp": 50 } }  
  \]  
}

### **Funciones de apoyo**

* simon\_asistencia\_dia(p\_desde date, p\_hasta date): filas con persona\_id, fecha, estado, hora\_ingreso, minutos, en\_cliente y motivo. La usan las tres vistas de puntualidad y el formulario de marcaciones.  
* simon\_importar\_marcaciones(p\_archivo text, p\_filas jsonb). Cada fila: {"codigo": "12", "nombre": "RAMOS/LUIS", "fecha": "2026-11-03", "hora": "08:34:12"}. Devuelve {"importacion\_id", "filas", "insertadas", "repetidas", "personas\_nuevas", "errores": \[{"fila", "motivo"}\]}.  
* simon\_orden(p\_pantalla text, p\_accion text, p\_vista text). Acciones: anterior, siguiente, pausa, play e ir\_a. Devuelve el estado: {"vista\_actual", "en\_pausa", "pausa\_hasta"}. La rotación la lleva la TV con los segundos de cada vista; una orden fija la vista y reinicia el conteo.

## **Modelo de datos del módulo**

En rp-tech-backend, con las convenciones de RP-TECH: nombres en español y snake\_case; todas las tablas con id (uuid), empresa\_id (por defecto empresa\_actual()), creado\_en y actualizado\_en; RLS activo en todas; funciones con security definer y search\_path vacío, que comprueban rol y empresa.

| Tabla | Campos principales |
| :---- | :---- |
| simon\_configuracion | Una fila por empresa: hora\_entrada (08:45), tolerancia\_hasta (08:50), ingreso\_hasta (12:00), dias\_laborables (lunes a sábado), limite\_en\_cliente (09:30), fuente\_servicios (rptech, manual o ambas), nombres\_servicio (nombres cortos), meta\_texto, minutos\_pausa (10) |
| simon\_personas | nombre\_mostrar, nombre\_corto, nombre\_huellero, codigo\_huellero (único por empresa), perfil\_id (perfil de RP-TECH, único), area (soporte\_tecnico, administracion, ventas, otra o por\_confirmar), equipo\_tecnico, hora\_entrada y tolerancia\_hasta propias (opcionales), dias\_laborables propios (opcional), desde, hasta, estado (activa, por\_revisar o inactiva) |
| simon\_marcaciones | persona\_id, fecha, hora (con segundos), origen (huellero, manual o sinot), importacion\_id, registrado\_por. Única por persona, fecha y hora |
| simon\_importaciones | archivo, filas, insertadas, repetidas, personas\_nuevas, registrado\_por |
| simon\_novedades | persona\_id (vacío solo para feriado de toda la empresa), tipo (falta, permiso, vacaciones, licencia, feriado o ingreso\_en\_cliente), desde, hasta, hora\_llegada y hora\_limite (solo ingreso en cliente), registrado\_por |
| simon\_servicios\_manuales | fecha, hora, cliente\_id (cliente de RP-TECH) o cliente\_texto si no está registrado, tipo\_servicio\_id, linea\_id y modalidad\_id (catálogos de RP-TECH), tecnico\_id y acompanante\_id (simon\_personas), prioridad (normal o urgente), estado (programado, atendiendo, en\_espera o terminado; sin técnico se deduce), motivo\_espera\_id, posventa\_pendiente |
| simon\_pantallas | codigo (TV-SALA-01), nombre, activa |
| simon\_pantalla\_vistas | pantalla\_id, vista (programacion, puntualidad\_dia, puntualidad\_semana o puntualidad\_mes), orden, segundos (10), activa |
| simon\_pantalla\_estado | pantalla\_id, vista\_actual, en\_pausa, pausa\_hasta, actualizado\_por. Con Realtime |
| simon\_ordenes | pantalla\_id, accion, vista, origen (tv o admin), usuario\_id. Solo inserción |

### **Permisos**

| Rol de RP-TECH | Lee | Escribe |
| :---- | :---- | :---- |
| superadmin y gerente | Todo el módulo de su empresa | Configuración, pantallas y todo lo que escribe el coordinador |
| coordinador | Todo el módulo de su empresa | Personas, marcaciones, importaciones, novedades, servicios manuales y órdenes |
| pantalla (nuevo) | Solo el estado de su pantalla; ejecuta las funciones de las vistas | Órdenes de su pantalla |
| tecnico, consulta y ventas | Nada del módulo en esta versión | Nada |

## **Formularios del administrador**

* **Personal:** tabla con búsqueda y edición en un panel lateral. Área y equipo técnico se eligen de una lista. Al crear una persona desde el nombre del huellero, el sistema sugiere nombre\_mostrar y nombre\_corto (sin "/", con mayúscula inicial) y la coordinación los confirma. Las personas por revisar aparecen arriba, marcadas, hasta que se confirman o se descartan.  
* **Marcaciones del día:** lista del personal activo con un campo de hora por persona (HH:MM) y un botón "Ahora"; guarda al salir del campo; selector de fecha para días anteriores; al lado de cada hora, el estado que calcula simon\_asistencia\_dia. Las marcaciones importadas se ven pero no se editan: se corrigen con una marcación manual o una novedad.  
* **Novedades:** persona (o toda la empresa, solo para feriado), tipo, desde, hasta y, en ingreso en cliente, hora de llegada y hora límite. Lista de las novedades del mes, con opción de eliminar.  
* **Importación:** subir el archivo; la primera vez se elige qué columna es el código, el nombre y la fecha y hora (juntas o separadas), y se recuerda; vista previa de las primeras 20 filas; botón Importar; resumen con insertadas, repetidas y personas nuevas por revisar. CSV obligatorio; XLSX solo con una librería sin vulnerabilidades altas en npm audit.  
* **Servicios manuales:** una fila por servicio con controles compactos y los catálogos de RP-TECH; el cliente se busca entre los clientes de RP-TECH y, si no está, se escribe. Si la fuente configurada es solo RP-TECH, el formulario lo avisa.  
* **Configuración:** horario, tolerancia, ingreso hasta, días laborables, límite en cliente, fuente de servicios, nombres cortos, texto de la meta, vistas activas con orden y segundos, y minutos de pausa.

Reglas de diseño medibles: el ancho de cada campo corresponde a su dato (hora, 6 caracteres; código, 8); sin botones de ancho completo en PC; las marcaciones del día de 16 personas entran en una sola pantalla de 1366 × 768; sin texto libre donde existe una lista; ejemplos del rubro. Se revisan con capturas en 1366 × 768 y 360 × 800\.

## **Entregas**

* Entrega 1, lunes 7 a las 18:00: T01 a T04, T09 (sin el control remoto), T10 y T14 completas; T11 a T13 con datos de ejemplo. Módulo aplicado en el proyecto de pruebas de RP-TECH.  
* Entrega 2, miércoles 9 a las 18:00: T05 a T08, T11 a T13 con datos reales, T15 a T17. Módulo en producción con aprobación y SIMON en el televisor.  
* Viernes 11: revisión en el televisor. Las correcciones van en commits con su identificador. Al cierre del día, informe breve y docs/hallazgos.md en simon-front con lo encontrado al usar las vistas con datos reales (fecha, vista, qué se vio y propuesta). El primer hallazgo ya registrado es el técnico acompañante, que RP-TECH tiene y la vista todavía no muestra.

## **Protocolo de entrega**

Rige el protocolo del Sprint 1 (bundles, informe pauteado, autocomprobación, commits A, B y C y un pull request por tarea), con estos cambios:

* Se entregan los bundles de rp-tech-backend y simon-front generados desde main. simon-back no se entrega.  
* Dos informes: el del frontend en simon-front, docs/entregas/AAAA-MM-DD.md; el del backend en rp-tech-backend, docs/entregas/AAAA-MM-DD-simon.md, con la salida de supabase test db (número de pruebas aprobadas) en Resultados.  
* Capturas de cada vista a 1920 × 1080 y de cada formulario a 1366 × 768 y 360 × 800, con datos ficticios, enviadas junto con el informe y fuera del repositorio.  
* El ZIP, si se envía, se genera solo con git archive. El del 3 de diciembre pesó 130 MB porque incluía node\_modules: una entrega así no pasa la autocomprobación.  
* Commits A, B y C en todas las tareas, hechos por quien realizó cada etapa. En la entrega anterior se siguieron en pocas tareas; en este sprint una tarea sin sus tres commits figura como no completada.

## **Requisitos que entrega el coordinador**

* Acceso del frente B al repositorio rp-tech-backend y al proyecto de pruebas de RP-TECH, y acuerdo con el líder de RP-TECH para revisar e integrar los pull requests del módulo.  
* Lista del personal con nombre, área, si es del equipo técnico, código del huellero y fecha de ingreso. Se carga en el formulario; no va al repositorio.  
* Exportación del huellero de noviembre y de diciembre hasta la fecha, en Excel o CSV.  
* Quién registra las marcaciones y novedades cada día mientras SINOT no esté conectado, y antes de qué hora.  
* Subdominio para simon-front en Hetzner, usuario de la TV con el rol pantalla (lo crea el Gerente) y el televisor disponible desde el miércoles 9\.  
* Confirmar que simon-front y rp-tech-backend están en la organización de GitHub de la empresa (simon-front está hoy en DevStudio-WorkSpace).  
* Aprobación del paso a producción en la Entrega 2\.

## **Decisiones pendientes**

| Tema | Valor provisional en este sprint | Quién decide |
| :---- | :---- | :---- |
| Horario del personal que no es de Soporte Técnico | El del reglamento para todos (08:45, tolerancia hasta 08:50), editable por persona | Gerencia |
| Desde cuándo se cuentan los minutos de tardanza | Desde la hora de entrada: 08:51 es \+6 min | Gerencia |
| Prioridad en RP-TECH (máquina parada \= urgente) | Servicios de RP-TECH como Normal; Urgente solo en el formulario manual | Gerencia y equipo de RP-TECH |
| Quién carga marcaciones y novedades hasta que SINOT esté conectado | Coordinación | Coordinador |
| Mostrar el acompañante en Servicios de hoy | Viene en los datos y no se muestra | Coordinador, después de la revisión del 11 |
| Formato de las marcaciones de SINOT | Mismo destino: simon\_marcaciones con origen sinot | Equipos de SINOT y de SIMON |

## **Definición de terminado del sprint**

* Las 17 tareas cumplen sus criterios de aceptación y están integradas en main por pull request, con sus commits A, B y C.  
* Las cuatro vistas corren en el televisor de la sala con datos reales: noviembre importado, la semana en curso y los servicios del día.  
* Para una misma persona y un mismo día, las tres vistas de puntualidad muestran el mismo estado.  
* supabase test db pasa completo en rp-tech-backend con las pruebas nuevas, y el módulo está en producción con aprobación.  
* Las dos entregas llegaron con informes, bundles y capturas, y pasaron la autocomprobación.

## **Ruta de estado**

El proyecto avanza por etapas. Cada etapa termina cuando se cumple su criterio de salida, y la siguiente queda definida antes de que termine la anterior. Esta ruta reemplaza a la del Sprint 1 y se actualiza al cerrar cada etapa.

| Etapa | Contenido | Criterio de salida | Estado |
| :---- | :---- | :---- | :---- |
| 1\. MVP (Sprint 1\) | Repositorios, ocho vistas, administrador, API en NestJS y conector de RP-TECH | Entregado el 3 de diciembre, en local, sin publicar ni instalar en el televisor. Queda como base del frontend y referencia de reglas | Cerrada |
| 2\. Módulo y contrato (Entrega 1\) | Contrato, migración base, regla de asistencia, Servicios de hoy, login real y formularios | Módulo en el proyecto de pruebas de RP-TECH y cuatro vistas con datos de ejemplo. Estimado: lunes 7 de diciembre | En curso |
| 3\. Datos reales en el televisor (Entrega 2\) | Puntualidad de la semana y del mes, importación, órdenes, producción, publicación e instalación | Las cuatro vistas en el televisor con datos reales y el módulo en producción. Estimado: miércoles 9 de diciembre | Siguiente |
| 4\. Validación | Dos días de uso real y revisión en el televisor | Vistas aprobadas y hallazgos registrados. Estimado: viernes 11 de diciembre | Pendiente |
| 5\. Integración completa | Conexión con SINOT, prioridad en RP-TECH si se aprueba, hallazgos de la validación y vistas que se retomen | Se define después de la revisión del 11 | Pendiente |
| 6\. Documentación y cierre | README del módulo, guía de instalación en el televisor y manual del administrador | El módulo se instala, se prueba y se despliega desde cero siguiendo solo la documentación. Estimado: martes 15 de diciembre | Pendiente |

Estado actual: inicio de la etapa 2, con cierre estimado el lunes 7 de diciembre.