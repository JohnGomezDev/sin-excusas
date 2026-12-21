# Spec: Sin Excusas (Aplicación para Android)

## 1. Propósito

El proposito de esta aplicación es poder asignar los que haceres de la cas a las personas que conviven en ella, de forma que un usuario **administrador de la casa** pueda asignar a los demas integrantes tareas por días. Por ejemplo, **Usuario 1** debe hacer el aseo todos los lunes, cena todos los miercoles y almuerzo todos los viernes, y también debe hacer almuerzo x fechas especificas. Esto con el fin de ser equitativos y poder llevar un orden y control en la ejecucón de las responsabilidades del hogar.

Los usuarios podrán intercambiar fechas o días entre ellos, solicitando el intercambio a otro usuario. Por ejemplo **Usuario 1** puede solicitar el cambio de cena al **Usuario 2**, y este podrá aceptar o rechazar dicho intercambio.

La idea es que el usuario administrador pueda enviar la invitación a las personas del hogar para unirse a la app. Todos deben iniciar sesión por medio de Google.

Todos los usuarios podrán ver que días tiene que hacer sus propios quehaceres y que días le toca a los demás.

Deben haber notificaciones push que notifiquen al usuario un recordatorio de los quehaceres que debe hacer, debe notificarse el día a una hora fija que definiremos en el desarrollo.

Adicional, los usuarios deben marcar como completadas las tareas que vayan realizando, y solo podrán hacerlo si el día corresponde al asignado.

Las tecnologías pensadas inicialmente son, para el frontend React Native o Expo, pero se aceptan otras opciones según facilidad y caracteristica de la aplciación; y para el backend hacer uso de Supabase (revisar si su capa gratuita sirve) o Firebase en su defecto (igualmente revisar su capa grautita). Al definir las tecnolgias se instalaran (el usuario de forma manual) las skills necesarias.

## 2. Alcance

### 2.1 Contexto de uso

- La aplicación se usará inicialmente en **un solo hogar de 6 a 7 personas ubicado en Bogotá, Colombia** (zona horaria `America/Bogota`, UTC-5, sin horario de verano).
- Plataforma: **Android**. Distribución inicial mediante **APK directo** (instalación manual / enlace de descarga), sin publicación en Google Play Store.
- Idioma: **español**. Tema **claro**. Orientación vertical (teléfono).
- La app requiere conexión a internet; no hay modo offline.

### 2.2 Funcionalidades incluidas (versión 1)

1. **Inicio de sesión con Google** (único método de autenticación).
2. **Hogar e invitaciones**: creación del hogar, ingreso mediante código de invitación de 8 caracteres y expulsión de integrantes por el administrador. Un solo hogar por usuario; un solo administrador por hogar.
3. **Catálogo de tareas del hogar**: el administrador crea, renombra y elimina libremente las tareas (por ejemplo: Aseo, Cena, Almuerzo).
4. **Asignaciones**:
   - Recurrentes semanales: tarea + integrante + día de la semana (por ejemplo: Aseo todos los lunes).
   - Puntuales: tarea + integrante + fecha específica.
   - El administrador puede asignarse tareas a sí mismo.
   - Varias personas pueden tener la misma tarea el mismo día; una misma persona no puede tener la misma tarea dos veces el mismo día.
5. **Calendario semanal y mensual** para todos los integrantes, donde cada uno ve sus tareas y las de los demás, con el estado de completado de todos.
6. **Completado de tareas**: el responsable marca o desmarca una tarea como completada únicamente el día que le corresponde. El administrador puede desmarcar. Historial de cumplimiento visible para todo el hogar.
7. **Intercambios (trueques)**: un integrante solicita a otro intercambiar dos ocurrencias concretas de la misma tarea (una suya y una del otro); el otro acepta o rechaza. Aplica solo a esas dos fechas, incluso si provienen de tareas recurrentes.
8. **Notificaciones push**:
   - Un único recordatorio diario resumen con las tareas pendientes del día, a la hora elegida por el administrador (por defecto 12:00 m, hora de Bogotá). Se omite si la persona no tiene pendientes.
   - Notificaciones inmediatas para solicitudes de intercambio y sus respuestas.
9. **Administración de integrantes**: el administrador puede expulsar integrantes (nunca a sí mismo).

### 2.3 Resultado esperado

Aplicación sencilla, 100 % funcional y sin errores conocidos en los flujos descritos, que cubra el uso real del hogar durante un piloto completo (al menos un ciclo mensual) con todos los integrantes.

## 3. Tecnología

### 3.1 Resumen

| Capa | Tecnología |
|---|---|
| App Android | React Native con Expo (última versión estable del SDK al momento de implementar), TypeScript, Expo Router |
| Backend | Supabase (Postgres, Auth, Row Level Security, Edge Functions, `pg_cron` + `pg_net`, Realtime) |
| Notificaciones push | `expo-notifications` + Expo Push Service (entrega final vía Firebase Cloud Messaging) |
| Compilación y distribución | EAS Build (development build y APK de producción por distribución interna) |
| Control de versiones | Git + migraciones SQL versionadas con Supabase CLI |

### 3.2 App (frontend)

- **React Native + Expo + TypeScript**: se aprovecha la experiencia previa en desarrollo web (JavaScript/TypeScript).
- **Expo Router** para navegación.
- **Cliente oficial `@supabase/supabase-js`** para datos, autenticación y Realtime.
- **Google Sign-In nativo** en Android obteniendo un `id_token` que se canjea en Supabase Auth (`signInWithIdToken`). No funciona en Expo Go: requiere development build.
- **Sesión** almacenada en `expo-secure-store`.
- **Librería de fechas** con manejo explícito de zona horaria (por ejemplo `date-fns`/`date-fns-tz` o `dayjs` con plugins de timezone).
- **Estado del servidor**: se recomienda TanStack Query (caché, reintentos, recarga al enfocar) complementado con Supabase Realtime para reflejar cambios del hogar (intercambios, calendario, integrantes) sin recargar manualmente.
- **UI**: componentes propios o una librería ligera; tema claro, textos en español, estados de carga, vacío y error en todas las pantallas.

### 3.3 Backend

- **Supabase** como fuente única de verdad. Toda regla de negocio crítica se aplica en la base de datos (restricciones, RLS y funciones RPC), no solo en la app.
- **Supabase Auth** con proveedor Google (OAuth 2.0).
- **Edge Functions** (Deno/TypeScript) para: envío de notificaciones push y tareas programadas.
- **`pg_cron` + `pg_net`**: ejecución horaria que invoca la Edge Function de recordatorios y extensión de la ventana de ocurrencias.
- **Supabase Realtime** para actualizaciones en vivo de las tablas relevantes del hogar.

### 3.4 Capa gratuita: verificación y límites

**Supabase Free (elegido).** Límites vigentes relevantes: 2 proyectos activos, 500 MB de base de datos, 50 000 usuarios activos al mes, 500 000 invocaciones de Edge Functions al mes, 200 conexiones Realtime simultáneas, 5 GB de egreso.

- Para un hogar de 6–7 personas el consumo es mínimo (base de datos de pocos MB, ~720 invocaciones de cron al mes).
- **Advertencias**: los proyectos gratuitos se **pausan tras 7 días sin actividad** (uso diario del hogar lo evita; se puede reactivar desde el panel) y **no incluyen backups automáticos** (mitigación: migraciones SQL en Git + exportación periódica de la base).
- La capa gratuita de Supabase no incluye envío de push; por eso se usa Expo Push Service (gratuito).

**Firebase (solo credenciales FCM).** Se crea un proyecto de Firebase únicamente para obtener `google-services.json` y la clave de cuenta de servicio FCM v1 que necesita Expo Push Service para entregar en Android. No se usa Firestore ni Cloud Functions ni Cloud Storage. El plan Spark (gratuito) es suficiente; Cloud Functions queda descartado porque exige plan Blaze con tarjeta.

**Expo/EAS.** Cuenta gratuita de Expo. Los development builds y los APK de producción se generan con EAS Build.

### 3.5 Distribución

- APK de producción generado con EAS Build (perfil `production`, formato APK) y distribuido por enlace directo para instalación manual.
- **No se usa Expo Go** para probar login de Google ni notificaciones push: se usa un **development build**.
- Debido a la regla de Google Play para cuentas personales nuevas (prueba cerrada con 12 testers durante 14 días), la publicación en Play Store queda fuera del alcance.

## 4. Módulos y actores

### 4.1 Actores

| Actor | Descripción |
|---|---|
| **Invitado** | Usuario autenticado con Google que todavía no pertenece a ningún hogar. Solo puede crear un hogar o unirse con un código. |
| **Integrante** | Usuario que pertenece a un hogar con rol `member`. Ve el calendario del hogar, completa sus tareas, solicita y responde intercambios. |
| **Administrador** | Integrante con rol `admin` (único por hogar). Además de todo lo que hace un integrante (puede asignarse tareas a sí mismo, solicitar y recibir intercambios, completar sus tareas), administra catálogo, asignaciones, integrantes, código de invitación y hora del recordatorio. |

### 4.2 Módulos de la app

| Módulo | Descripción | Quién accede |
|---|---|---|
| Autenticación | Inicio de sesión con Google, manejo de sesión, cierre de sesión | Todos |
| Onboarding del hogar | Crear hogar, ingresar con código de invitación | Invitado |
| Calendario | Vista semanal y mensual con las ocurrencias de todo el hogar, estado de completado y detalle del día | Todos |
| Mis tareas / Hoy | Lista de tareas del día y próximas del usuario, con acción de completar/desmarcar | Todos |
| Intercambios | Proponer trueque, ver solicitudes recibidas y enviadas, aceptar, rechazar, cancelar; historial | Todos |
| Catálogo de tareas | Crear, renombrar y eliminar tareas del hogar | Administrador |
| Asignaciones | Crear, editar y eliminar reglas recurrentes y puntuales; reasignar o eliminar ocurrencias individuales futuras | Administrador |
| Integrantes | Ver integrantes, compartir/regenerar el código de invitación, expulsar integrantes | Administrador (ver integrantes: todos) |
| Ajustes del hogar | Hora del recordatorio (0–23, por defecto 12) | Administrador |
| Historial | Cumplimiento por integrante y periodo, detalle de tareas completadas y no completadas | Todos |
| Notificaciones | Registro de token push, permisos, recepción y navegación al tocar la notificación | Sistema / Todos |

### 4.3 Módulos del backend (Supabase)

| Componente | Responsabilidad |
|---|---|
| Esquema y restricciones | Tablas, llaves foráneas, restricciones únicas y de integridad (incluida la regla de no duplicados). |
| RLS | Aislamiento por hogar y permisos por rol en todas las tablas. |
| RPC | Operaciones atómicas con validación de reglas: unirse con código, crear/editar asignaciones, completar/desmarcar, proponer/aceptar/rechazar/cancelar intercambios, expulsar integrante, regenerar código, cambiar hora de recordatorio. |
| Edge Function `send-push` | Envío de push inmediatas (intercambios) y del recordatorio diario. |
| Cron horario | Invoca la función de recordatorios y la extensión diaria de la ventana de ocurrencias. |
| Generador de ocurrencias | Materializa las ocurrencias de reglas recurrentes y puntuales en la ventana móvil. |

## 5. Glosario

| Término | Definición |
|---|---|
| **Hogar** | Grupo de personas que comparten tareas. Entidad raíz que agrupa integrantes, tareas, asignaciones y ocurrencias. Tiene zona horaria (`America/Bogota`) y hora de recordatorio. |
| **Administrador** | Integrante con rol `admin`. Único por hogar. Tiene todos los permisos de integrante más los de administración. |
| **Integrante** | Usuario con rol `member` dentro de un hogar. |
| **Tarea** | Quehacer del catálogo del hogar (ej.: Aseo, Cena, Almuerzo). Solo tiene nombre. |
| **Asignación (regla)** | Define que una tarea le corresponde a un integrante. Puede ser **recurrente** (tarea + integrante + día de la semana + fecha de inicio) o **puntual** (tarea + integrante + fecha). |
| **Ocurrencia** | Instancia concreta de una tarea asignada a un responsable en una fecha determinada. Es la unidad sobre la que se completa, se intercambia y se hace historial. |
| **Responsable** | Integrante al que pertenece una ocurrencia en un momento dado (puede cambiar por intercambio, reasignación del admin o expulsión). |
| **Ocurrencia pendiente** | Ocurrencia no completada cuya fecha es hoy o futura. |
| **Ocurrencia vencida** | Ocurrencia no completada cuya fecha ya pasó (estado derivado, no se guarda). |
| **Intercambio (trueque)** | Acuerdo entre dos integrantes para intercambiar dos ocurrencias concretas de la misma tarea: cada uno pasa a ser responsable de la ocurrencia del otro. |
| **Solicitud de intercambio** | Propuesta pendiente de un intercambio, que el destinatario puede aceptar o rechazar. |
| **Código de invitación** | Código aleatorio de 8 caracteres por hogar que permite unirse a él. Regenerable por el administrador. |
| **Ventana de generación** | Rango de fechas para el que existen ocurrencias materializadas: mes calendario actual y los dos meses siguientes. Se extiende automáticamente. |
| **Fecha de negocio** | Fecha calendario en zona horaria `America/Bogota`. Define "hoy", el día válido para completar y la vigencia de ocurrencias e intercambios. |
| **Recordatorio** | Push diario resumen con las tareas pendientes del día de un integrante. |

## 6. Reglas de negocio

Todas las fechas y horas de negocio se evalúan en la zona horaria del hogar (`America/Bogota`). Las validaciones se aplican en el servidor (base de datos); la app solo las refleja.

### 6.1 Hogar y membresía

1. Un usuario autenticado sin hogar puede **crear un hogar** (queda como `admin`) o **unirse con un código** (queda como `member`).
2. Un usuario pertenece a **un solo hogar a la vez** (restricción única sobre `user_id` en la tabla de integrantes).
3. Cada hogar tiene **un solo administrador**, que es quien lo creó. El rol no se transfiere ni se reasigna.
4. **Código de invitación**: 8 caracteres aleatorios únicos, generado al crear el hogar. El administrador puede regenerarlo; el código anterior deja de ser válido de inmediato. Cualquier invitado puede usarlo; si ya pertenece a un hogar, la operación se rechaza con un mensaje claro.
5. **Expulsión de integrante** (solo administrador, nunca a sí mismo):
   - Es inmediata: el acceso al hogar se corta en el siguiente request mediante RLS.
   - Se cancelan automáticamente las solicitudes de intercambio pendientes que involucren al expulsado.
   - Se eliminan sus reglas de asignación (recurrentes y puntuales) y las ocurrencias futuras pendientes derivadas de ellas.
   - Las ocurrencias futuras pendientes que el expulsado tenga por intercambios aceptados **se revierten a su dueño anterior** (la contraparte del último intercambio que las afectó). Si esa reversión violara la regla de no duplicados (la contraparte ya tiene esa misma tarea ese día), la expulsión **se bloquea** con un mensaje que identifica la tarea y la fecha a resolver primero.
   - Las ocurrencias completadas y todo el historial se conservan.
   - El usuario expulsado queda sin hogar y puede crear uno nuevo o unirse a otro con código.
6. El administrador no puede abandonar el hogar ni eliminarlo en v1.

### 6.2 Catálogo de tareas

1. Solo el administrador crea, renombra y elimina tareas. El nombre es obligatorio, de hasta 50 caracteres, único dentro del hogar (comparación sin distinguir mayúsculas ni espacios extremos).
2. **Renombrar** una tarea actualiza su nombre en todas sus ocurrencias, incluidas las del historial.
3. **Eliminar** una tarea requiere confirmación. Al eliminarla: se archiva (deja de estar disponible para nuevas asignaciones), se eliminan sus reglas de asignación y sus ocurrencias futuras pendientes, y se cancelan automáticamente las solicitudes de intercambio pendientes que la involucren (notificando a las partes). Las ocurrencias completadas se conservan en el historial con el nombre que tenía la tarea.

### 6.3 Asignaciones y ocurrencias

1. **Tipos de asignación**:
   - **Recurrente semanal**: tarea + integrante + día de la semana (lunes a domingo) + fecha de inicio (por defecto hoy). Genera una ocurrencia cada semana en ese día desde la fecha de inicio en adelante.
   - **Puntual**: tarea + integrante + fecha concreta. Genera una única ocurrencia.
2. No existen otras periodicidades (quincenal, mensual, etc.).
3. **Regla de no duplicados**: una persona no puede tener la misma tarea asignada dos veces el mismo día. Sí pueden existir dos o más responsables distintos de la misma tarea el mismo día. La regla se refuerza con una restricción única en base de datos sobre `(hogar, tarea, fecha, responsable)` para ocurrencias activas.
4. **Validación de conflictos**: al crear o editar una asignación se consideran todas las ocurrencias vigentes del hogar (provenientes de reglas, asignaciones puntuales, intercambios aceptados o excepciones del admin). Si hay conflicto, la operación se rechaza y se listan las fechas en conflicto. El administrador puede asignarse tareas a sí mismo como a cualquier integrante.
5. **Ventana de generación**: las ocurrencias se materializan para el mes calendario actual y los dos meses siguientes. Un job diario extiende la ventana automáticamente; el comportamiento es equivalente a que las reglas existieran de forma indefinida.
6. **Edición o eliminación de una regla**:
   - Aplica a las ocurrencias **pendientes con fecha igual o posterior a hoy** que sigan vinculadas a la regla.
   - Las ocurrencias completadas no se modifican.
   - Las ocurrencias **desvinculadas** de la regla (por intercambio aceptado o por excepción del administrador) conservan su responsable actual y no se tocan.
   - Si la edición genera conflictos con ocurrencias desvinculadas u otras asignaciones, se rechaza e informa las fechas en conflicto.
7. **Excepciones del administrador**: el administrador puede **reasignar** (a otro integrante del hogar, respetando la regla de no duplicados) o **eliminar** una ocurrencia individual pendiente con fecha igual o posterior a hoy. Si provenía de una regla, esa fecha queda desvinculada de la regla (no se regenera ni la afectan futuros cambios de la regla). Las solicitudes de intercambio pendientes sobre esa ocurrencia se invalidan automáticamente.
8. **Estados de una ocurrencia**: `pendiente` o `completada`. Se considera **vencida** toda ocurrencia pendiente cuya fecha sea anterior a hoy.
9. Las ocurrencias pendientes no tienen fecha de caducidad mientras la ventana cubra su fecha; las vencidas permanecen en el historial como no completadas.

### 6.4 Completado de tareas

1. Solo el **responsable actual** de la ocurrencia puede marcarla como completada.
2. Solo puede marcarse **el mismo día calendario** de la ocurrencia (fecha de negocio en `America/Bogota`), a cualquier hora de ese día. No se puede marcar antes ni después, ni siquiera el administrador.
3. El responsable y el administrador pueden **desmarcar** una ocurrencia completada, únicamente el mismo día de la ocurrencia. Pasado el día, el estado queda bloqueado.
4. No se puede completar una ocurrencia que ya está completada (idempotente) ni una vencida.
5. Se registra `completed_at` (timestamp) y quién realizó la acción. La acción de desmarcar limpia esos datos.
6. Todos los integrantes del hogar pueden ver el estado (pendiente / completada / vencida) de las ocurrencias de todos.
7. La operación es atómica y revalida responsable y fecha en el servidor.
8. **Historial de cumplimiento**: se calcula por integrante y periodo (semana o mes) como ocurrencias completadas sobre ocurrencias cuya fecha ya pasó o es hoy. Incluye el detalle de tareas completadas y no completadas.

### 6.5 Intercambios (trueques)

1. **Definición**: intercambio 1 a 1 de dos ocurrencias concretas de la **misma tarea**. Si el solicitante A pide a B intercambiar la tarea T del día `DA` (de A) por la tarea T del día `DB` (de B), tras aceptar: B pasa a ser responsable de T en `DA` y A pasa a ser responsable de T en `DB`. La regla de recurrencia original no se modifica; solo cambian esas dos fechas.
2. **Requisitos para proponer** (A solicita a B, ambos integrantes del mismo hogar, A ≠ B):
   - La ocurrencia de A (tarea T, fecha `DA`) es pendiente, con fecha hoy o futura, y su responsable actual es A.
   - La ocurrencia de B (misma tarea T, fecha `DB`) es pendiente, con fecha hoy o futura, y su responsable actual es B.
   - `DA` ≠ `DB`.
   - Ninguna de las dos ocurrencias tiene otra solicitud de intercambio pendiente.
   - La regla de no duplicados se cumple tras el intercambio: A no tiene ya la tarea T el día `DB`, y B no tiene ya la tarea T el día `DA` (considerando todas las ocurrencias vigentes del hogar).
   - Las fechas `DA` y `DB` no necesitan relación alguna entre sí (ni misma semana, ni mismo día de la semana, ni proximidad).
3. Las fechas candidatas de B que se muestran a A son únicamente las ocurrencias de B de la misma tarea que cumplen todos los requisitos anteriores. Si B no tiene ninguna, la app lo indica y no permite proponer.
4. Una ocurrencia ya intercambiada puede volver a intercambiarse si sigue pendiente, su fecha no ha pasado y no tiene otra solicitud pendiente. Cada intercambio aceptado queda registrado en el historial de la ocurrencia (cadena de responsables).
5. **Estados de la solicitud**: `pendiente`, `aceptada`, `rechazada`, `cancelada`, `expirada`.
6. **Acciones**:
   - A (solicitante) puede **cancelar** mientras esté pendiente.
   - B (destinatario) puede **aceptar** o **rechazar** mientras esté pendiente.
   - Solo B puede aceptar o rechazar; solo A puede cancelar.
7. **Aceptación atómica y revalidación**: al aceptar se revalidan todos los requisitos del punto 2 con el estado más reciente. Si alguno falla, la solicitud pasa a `expirada` y se informa a B que ya no es válida. Si todo se cumple, en una sola transacción se intercambian los responsables de ambas ocurrencias y la solicitud pasa a `aceptada`.
8. **Expiración automática**: una solicitud pendiente pasa a `expirada` cuando la fecha `DA` o `DB` queda en el pasado (al iniciar el día siguiente en Bogotá), cuando alguna de las ocurrencias se completa, se elimina o cambia de responsable por cualquier vía (intercambio, edición del admin, expulsión), o cuando falla la revalidación al aceptar.
9. **Tras un intercambio aceptado**:
   - El nuevo responsable tiene los mismos derechos y obligaciones sobre la ocurrencia (puede completarla el día que corresponde, desmarcarla y volver a intercambiarla según el punto 4).
   - La ocurrencia queda desvinculada de su regla de asignación original (los cambios futuros de esa regla no la afectan).
   - Todos los integrantes ven el cambio en el calendario.
10. **Visibilidad**: el detalle de las solicitudes solo lo ven las dos partes involucradas. Los cambios de responsabilidad por intercambios aceptados son visibles para todo el hogar a través del calendario y del historial.
11. **Una ocurrencia no puede participar en dos solicitudes pendientes al mismo tiempo.**

### 6.6 Notificaciones push

1. **Recordatorio diario resumen**:
   - Cada integrante recibe como máximo **un push resumen al día** con sus tareas pendientes de hoy (por ejemplo: "Hoy te toca: Cena, Aseo").
   - Se envía a la **hora de recordatorio del hogar**, elegida por el administrador entre las 00:00 y las 23:00 (minutos fijos en `:00`), en hora de Bogotá. Valor por defecto: **12:00 m**.
   - Se omite por completo si el integrante no tiene tareas pendientes hoy o si ya completó todas.
   - Si el administrador cambia la hora, aplica desde ese momento: si la nueva hora aún no ha llegado hoy y no se ha enviado el recordatorio de hoy, se envía hoy a la nueva hora; en caso contrario aplica a partir del día siguiente. Nunca se envían dos recordatorios resumen a la misma persona el mismo día.
   - El envío es idempotente: un registro de envío por integrante y fecha evita duplicados ante reintentos.
2. **Push inmediatas de intercambio** (siempre que el destinatario tenga notificaciones habilitadas):
   - Al proponer: se notifica al destinatario de la nueva solicitud.
   - Al aceptar o rechazar: se notifica al solicitante del resultado.
   - Al cancelar el solicitante: se notifica al destinatario.
   - Al expirar o invalidarse una solicitud por una acción del administrador o expulsión: se notifica a la parte afectada cuando corresponda.
3. **Entrega**: se realiza mediante Expo Push Service (el servidor envía al endpoint de Expo con los tokens registrados). La app no necesita estar abierta para recibirla. Al tocar una notificación, la app abre la pantalla correspondiente (recordatorio → tareas de hoy; intercambio → detalle de la solicitud).
4. **Tokens**: cada dispositivo registra su token de Expo asociado al usuario; un usuario puede tener varios dispositivos. Al cerrar sesión se elimina el token de ese dispositivo. Los tokens inválidos o caducados se depuran según las respuestas de Expo.
5. **Permisos**: en Android 13 o superior se solicita el permiso de notificaciones en un momento contextual (después de entrar al hogar), explicando su utilidad. Si el usuario lo niega, la app sigue siendo 100 % funcional y puede volver a solicitarlo desde ajustes.
6. **Canales Android**: canal de recordatorios y canal de intercambios.
7. El cron de recordatorios se ejecuta cada hora en punto (hora UTC del servidor) y envía solo a los hogares cuya hora local coincida con su hora de recordatorio.

### 6.7 Calendario y visibilidad

1. Todos los integrantes ven las ocurrencias de todo el hogar en vista **semanal** y **mensual**, agrupadas por día, con tarea, responsable y estado (pendiente, completada, vencida, o intercambiada cuando proviene de un intercambio).
2. La pantalla "Hoy" muestra las tareas propias del día con la acción de completar/desmarcar disponible solo cuando corresponde.
3. El calendario muestra el resultado de las reglas y de los intercambios aceptados; las solicitudes pendientes no alteran el calendario hasta ser aceptadas.
4. Las fechas fuera de la ventana de generación se muestran vacías; la navegación se limita a la ventana disponible.

## 7. Autenticación y autorización

### 7.1 Autenticación

- **Único método**: Google Sign-In (OAuth 2.0) a través de Supabase Auth. No hay correo/contraseña ni otros proveedores.
- **Flujo Android**: Google Sign-In nativo obtiene el `id_token` → Supabase `signInWithIdToken` valida y crea la sesión → los tokens de sesión se guardan en `expo-secure-store` y se refrescan automáticamente.
- **Perfil**: al primer inicio de sesión se crea/actualiza un perfil con nombre, correo y foto de Google.
- **Configuración requerida**:
  - Proyecto de Google Cloud con pantalla de consentimiento OAuth (en modo prueba con los correos del hogar como usuarios de prueba, o publicado si se prefiere).
  - Cliente OAuth de Android con el package name de la app y las huellas SHA-1 de los keystores de desarrollo y de producción.
  - Client ID/Secret de Google configurados en Supabase Auth.
- **Cierre de sesión**: elimina la sesión local y el token push del dispositivo.
- **Sesión no autenticada** → pantalla de inicio de sesión. **Autenticada sin hogar** → crear hogar o unirse con código. **Con hogar** → app completa.

### 7.2 Autorización

- **RLS activado en todas las tablas.** Un usuario solo puede leer datos de su propio hogar (integrantes, tareas, asignaciones, ocurrencias, intercambios que le correspondan, tokens propios).
- **Escrituras sensibles solo mediante funciones RPC** `security definer` que validan rol y reglas de negocio dentro de la transacción: crear/editar/eliminar asignaciones, reasignar ocurrencias, completar/desmarcar, proponer/aceptar/rechazar/cancelar intercambios, expulsar integrante, regenerar código, cambiar hora de recordatorio, unirse con código.
- **Matriz de permisos**:

| Acción | Integrante | Administrador |
|---|---|---|
| Ver calendario, tareas, estado e historial del hogar | Sí | Sí |
| Completar sus propias ocurrencias el día correspondiente | Sí | Sí |
| Desmarcar sus propias ocurrencias completadas el mismo día | Sí | Sí |
| Desmarcar ocurrencias completadas de otros el mismo día | No | Sí |
| Proponer, cancelar, aceptar y rechazar sus intercambios | Sí | Sí |
| Crear, renombrar y eliminar tareas | No | Sí |
| Crear, editar y eliminar asignaciones; reasignar/eliminar ocurrencias futuras | No | Sí |
| Ver integrantes y código de invitación; regenerar código | Ver integrantes: sí; código: no | Sí |
| Expulsar integrantes | No | Sí (no a sí mismo) |
| Cambiar hora del recordatorio | No | Sí |
| Ver detalle de solicitudes de intercambio ajenas | No | No |

- **Secretos**: la app usa únicamente la clave pública (`anon`/publishable) protegida por RLS. La clave `service_role` solo existe en Edge Functions y nunca se incluye en la app ni en el repositorio. La Edge Function invocada por el cron se protege con un secreto compartido.

## 8. Entornos y pruebas

### 8.1 Entornos

| Entorno | Uso | Infraestructura |
|---|---|---|
| Desarrollo | Iteración diaria y pruebas | Proyecto Supabase de desarrollo (segundo proyecto gratuito) o Supabase local con Docker; development build de la app (EAS o `expo run:android`); Expo dev server |
| Producción | Uso real del hogar | Proyecto Supabase de producción; APK de producción con EAS Build; distribución por enlace directo |

- Las migraciones SQL se desarrollan en el entorno de desarrollo y se aplican a producción de forma controlada; todo el esquema vive en el repositorio.
- Los datos de prueba se crean con usuarios de prueba del hogar (cuentas Google de prueba) en desarrollo.

### 8.2 Preparación manual requerida (una sola vez)

1. Cuentas: Supabase, Google Cloud, Firebase, Expo/EAS. (Google Play Console no es necesaria.)
2. Configurar OAuth de Google (pantalla de consentimiento, clientes Android/Web) y habilitar Google en Supabase Auth.
3. Crear el proyecto de Firebase, registrar la app Android, descargar `google-services.json` y generar la clave de cuenta de servicio FCM v1; subirla a EAS.
4. Configurar EAS (proyecto, keystore de producción, variables de entorno públicas de Supabase).
5. Entorno local: Node LTS, Git, JDK 17, Android Studio/emulador o teléfono Android físico.

### 8.3 Pruebas

- **Unitarias (Jest)**: lógica de fechas en `America/Bogota`, generación de ocurrencias, detección de conflictos, validaciones de intercambio, formato de recordatorios.
- **Base de datos**: pruebas de RLS (cada rol solo accede a lo suyo), de restricciones únicas y de las funciones RPC (aceptación concurrente de intercambios, revalidación, expulsión con bloqueo, completado fuera de fecha).
- **Manuales E2E en dispositivo Android real** con al menos 3 usuarios (admin y dos integrantes) y 2+ dispositivos: login, crear/unirse, catálogo, asignaciones, calendario, completar/desmarcar, intercambios, expulsión, notificaciones.
- **Casos límite obligatorios**:
  - Cruce de medianoche en Bogotá (completar a las 11:59 p. m. vs. 12:01 a. m.).
  - Cambio de hora del recordatorio antes y después de la hora actual.
  - Intercambio inválido por cambio concurrente (ocurrencia completada, reasignada o expulsión) entre la propuesta y la aceptación.
  - Duplicados por cualquier vía (regla recurrente vs. puntual, intercambio, reasignación del admin).
  - Expulsión con y sin intercambios aceptados y con bloqueo por conflicto.
  - Permiso de notificaciones concedido y denegado; token inválido.
  - Sin conexión o error de red: mensajes claros y reintento; nunca estados inconsistentes.
- **Criterio de aceptación**: todos los flujos de la sección 2.2 funcionan en el APK de producción instalado en dispositivos reales, sin errores conocidos, y el piloto del hogar completa al menos un mes de uso.

## 9. Requisitos no funcionales

- **Usabilidad**: interfaz en español, tema claro, navegación simple (Calendario, Hoy/Mis tareas, Intercambios, Administración/Ajustes según rol). Toda pantalla con estados de carga, vacío y error. Acciones destructivas (eliminar, expulsar, regenerar código) con confirmación. Objetivos táctiles cómodos y diseño legible en teléfonos de 5" a 6,7".
- **Rendimiento**: carga del calendario y de "Hoy" en menos de 2 segundos con la escala del hogar; actualización en tiempo real de cambios del hogar; sin consultas pesadas ni N+1.
- **Seguridad**: RLS en todas las tablas; validación de reglas en servidor; mínimo privilegio; secretos fuera de la app y del repositorio; sesiones en almacenamiento seguro; HTTPS en todo.
- **Privacidad**: solo se almacenan nombre, correo y foto de Google y los datos del hogar. Los datos solo son visibles para integrantes del hogar. Sin analítica ni rastreadores de terceros. No hay eliminación de cuenta en v1.
- **Disponibilidad y dependencias**: la app depende de Supabase, Google Sign-In, Expo Push Service/FCM e internet. Conviene documentar que el proyecto gratuito de Supabase se pausa tras 7 días sin actividad y cómo reactivarlo.
- **Mantenibilidad**: TypeScript estricto, código modular por módulo funcional, migraciones SQL versionadas en Git, README con pasos de configuración y compilación, pruebas de la lógica de negocio.
- **Compatibilidad**: Android 8.0 (API 26) o superior; teléfonos en orientación vertical; zona horaria `America/Bogota`.
- **Escalabilidad**: dimensionado para 6–7 usuarios por hogar dentro de la capa gratuita. El modelo de datos admite múltiples hogares, aunque v1 no lo expone como requisito de uso.
- **Fiabilidad de datos**: operaciones críticas (aceptar intercambio, completar, asignar, expulsar) transaccionales; restricciones de integridad en base de datos; respaldo manual documentado (dump periódico) ante la ausencia de backups automáticos en el plan gratuito.
- **Notificaciones**: el recordatorio puede llegar con algunos minutos de diferencia respecto a la hora exacta (ejecución horaria del cron + entrega de FCM). La app funciona plenamente aunque el usuario rechace las notificaciones.

## 10. Fuera de alcance (versión 1)

- Sistema operativo iOS, versión web o de escritorio.
- Publicación en Google Play Store y actualizaciones OTA (EAS Update).
- Funcionamiento offline o sincronización diferida.
- Múltiples hogares por usuario, múltiples administradores, transferencia o reasignación de rol, abandono o eliminación del hogar, eliminación de cuenta.
- Invitaciones por correo electrónico, enlaces mágicos u otros métodos de autenticación distintos de Google.
- Periodicidades distintas a la semanal (quincenal, mensual, días específicos múltiples en una regla).
- Atributos de tarea adicionales (descripción, hora, duración, prioridad, fotos, evidencia), subtareas, puntos, gamificación, recompensas, comentarios o chat.
- Aprobación del administrador sobre tareas completadas o marcado de tareas por parte del administrador en nombre de otro.
- Intercambios entre tareas distintas, intercambio de días completos, intercambios con fechas pasadas, intercambios grupales.
- Horario de recordatorio por usuario, granularidad de minutos, recordatorios anticipados (día anterior) o múltiples recordatorios al día, sonidos personalizados.
- Tema oscuro, idiomas distintos al español, diseño para tablets u orientación horizontal, relojes inteligentes.
- Backups automáticos, SLA o planes pagos.
