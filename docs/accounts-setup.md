# Preparación de cuentas — Sin Excusas

Checklist de configuración manual (una sola vez). Ningún paso requiere tarjeta de crédito.

## 0. Decisiones previas

| Dato                                | Valor                           |
| ----------------------------------- | ------------------------------- |
| Nombre visible de la app            | Sin Excusas                     |
| Package / Application ID de Android | `com.sinexcusas.app`            |
| URL scheme (deep links)             | `sinexcusas`                    |
| Cuenta Google propietaria de todo   | _(la cuenta del administrador)_ |
| Zona horaria del hogar              | `America/Bogota`                |

Usa **la misma cuenta de Google** para Firebase, Google Cloud y (si quieres) Expo/Supabase.

> El package `com.sinexcusas.app` queda grabado en Firebase y en la configuración de la app; si prefieres otro (p. ej. `com.tuapellido.sinexcusas`), definirlo antes de crear el proyecto de Firebase.

---

## 1. Supabase (backend)

- [ ] Entrar a https://supabase.com/dashboard → **New project**.
- [ ] Nombre: `sin-excusas-dev`. (El proyecto de producción se crea después, al publicar; la capa gratuita permite 2 proyectos activos.)
- [ ] Región: **East US (N. Virginia)** (buena latencia desde Bogotá; también sirve São Paulo).
- [ ] Guardar la contraseña de la base de datos en un gestor de contraseñas.
- [ ] Esperar a que el proyecto esté listo (~2 min).
- [ ] Anotar el **Project ref** (está en la URL del dashboard: `https://supabase.com/dashboard/project/vzabsukvdkbctyefyygs`).
- [ ] Abrir el botón **Connect** (arriba en el dashboard del proyecto): muestra el **Project URL** y la **publishable key** (clave pública, empieza por `sb_publishable_`). También están en **Project Settings → API Keys** (ahí aparece como *Publishable key*; la clave `anon` antigua es la versión "legacy" y solo se usa si no hay publishable key; si no existe, se crea en esa misma página).
  - Project URL → `EXPO_PUBLIC_SUPABASE_URL`
  - Publishable key (o `anon` legacy si es la única disponible) → `EXPO_PUBLIC_SUPABASE_ANON_KEY`
  - **Nunca** usar la *secret key* / `service_role` en la app ni en `.env`.
- [ ] Ir a **Authentication → URL Configuration** y agregar en **Redirect URLs**: `sinexcusas://auth-callback`.
- [ ] (Se completa en el paso 4) **Authentication → Sign In / Providers → Google**.

## 2. Firebase (solo para notificaciones push / FCM)

- [ ] Entrar a https://console.firebase.google.com → **Agregar proyecto** → nombre `sin-excusas`. Google Analytics es opcional (se puede desactivar).
- [ ] En el proyecto: ⚙️ **Configuración del proyecto → General → Tus apps → Android**.
  - Nombre del paquete Android: `com.sinexcusas.app`
  - Apodo: `Sin Excusas Android`
  - SHA-1: dejar vacío por ahora (no se necesita para el flujo de login elegido).
- [ ] **Registrar app** → descargar `google-services.json` (guardarlo, se ubicará en la raíz del proyecto de la app).
- [ ] En ⚙️ **Configuración del proyecto → Cuentas de servicio** → **Generar nueva clave privada** → descargar el JSON.
  - Ese JSON es la **clave FCM v1**. Se subirá a EAS más adelante.
  - **No compartirlo, no enviarlo por chat, no subirlo al repositorio.** Guardarlo en un lugar seguro (p. ej. `~/secretos/sin-excusas-fcm.json` fuera del proyecto).
- [ ] Confirmar que Cloud Messaging está activo (lo está por defecto). No se necesita el "server key" antiguo.

## 3. Google Cloud (OAuth para el login con Google)

Trabajar dentro del proyecto **sin-excusas** que Firebase creó automáticamente en Google Cloud.

- [ ] Entrar a https://console.cloud.google.com con la misma cuenta y seleccionar el proyecto `sin-excusas` (arriba a la izquierda).
- [ ] **APIs y servicios → Pantalla de consentimiento de OAuth** (Google Auth Platform) → **Comenzar**:
  - Nombre de la app: `Sin Excusas`
  - Correo de asistencia y de contacto: tu correo
  - Público (Audience): **Externo**
  - Finalizar. No se necesitan scopes adicionales (los básicos `openid`, `email`, `profile` ya vienen).
- [ ] **Público / Usuarios de prueba**: agregar los correos de Google de las 6–7 personas del hogar mientras la app esté en modo **Prueba**. (Más adelante se puede usar "Publicar app" para permitir cualquier cuenta; con scopes básicos no requiere verificación.)
- [ ] **Clientes / Credenciales → Crear credenciales → ID de cliente de OAuth**:
  - Tipo: **Aplicación web**
  - Nombre: `Sin Excusas – Supabase`
  - URI de redireccionamiento autorizado: `https://<REF>.supabase.co/auth/v1/callback` (usar el Project ref del paso 1)
  - Crear y copiar **Client ID** y **Client secret**.
- [ ] No se necesita cliente OAuth de Android ni huellas SHA-1: el login usa el cliente Web con retorno por el scheme `sinexcusas://`.

## 4. Conectar Google con Supabase

- [ ] En Supabase: **Authentication → Sign In / Providers → Google** → activar.
- [ ] Pegar **Client ID** y **Client Secret** del paso 3 → **Save**.
- [ ] Verificar que la "Callback URL" que muestra Supabase coincide con el redirect URI registrado en Google (`https://<REF>.supabase.co/auth/v1/callback`).

## 5. Expo / EAS (compilación y distribución del APK)

- [ ] Crear cuenta gratuita en https://expo.dev (con la misma cuenta de Google o con correo) y verificar el correo.
- [ ] Anotar el **nombre de usuario** de Expo.
- [ ] En la terminal del proyecto (lo hacemos al iniciar el código): `eas login` (pide usuario y contraseña de Expo; no compartir la contraseña).

## 6. Valores que deben quedar disponibles para el desarrollo

Crear el archivo `.env` en la raíz del proyecto (no se versiona en Git):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<REF>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<clave anon o publishable>
```

| Archivo / secreto                   | Dónde va                                                      | ¿Se versiona en Git?                   |
| ----------------------------------- | ------------------------------------------------------------- | -------------------------------------- |
| `google-services.json`              | Raíz local del proyecto (ignorado por Git; se suministra a EAS fuera del repo) | **No** (ignorado por Git) |
| Clave de servicio FCM v1 (JSON)     | Se sube a EAS Credentials (FCM V1) y se guarda fuera del repo | **No**                                 |
| Google Client Secret                | Solo en el panel de Supabase                                  | **No**                                 |
| `.env` (URL y anon key de Supabase) | Raíz del proyecto                                             | **No**                                 |
| Contraseña de la base de datos      | Gestor de contraseñas                                         | **No**                                 |

## 7. Entorno local

Verificado en este equipo:

- [x] Node.js v24 y npm 11
- [x] Git
- [x] Docker (no se necesita para empezar)
- [ ] EAS CLI: `npm install -g eas-cli` (se puede hacer al iniciar el código)
- [ ] JDK 17 y Android Studio: **no son necesarios** si compilamos en la nube con EAS y probamos en teléfonos físicos. Solo hacen falta si se quiere usar un emulador o compilar localmente.
- [ ] Teléfono Android físico (Android 8.0 o superior) con permiso para instalar apps de origen desconocido.
- [ ] Al menos 2 cuentas Google de prueba para el piloto (administrador + 2 integrantes), agregadas como usuarios de prueba en el paso 3.

## 8. Al terminar, avisar con

1. `.env` creado con la URL y la anon key de Supabase.
2. Confirmación de Google habilitado en Supabase.
3. `google-services.json` descargado.
4. Clave FCM v1 guardada fuera del proyecto.
5. Usuario de Expo creado.

Con eso se inicia el esqueleto de la app: `eas init`, configuración de `app.json`, login con Google en un development build y primer despliegue del esquema en Supabase.
