import type { MessageParams } from '@/types/i18n.types';

export function formatMessage(template: string, params: MessageParams = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function formatPlural(
  count: number,
  singular: string,
  plural: string,
  params: MessageParams = {},
): string {
  return formatMessage(count === 1 ? singular : plural, { count, ...params });
}

export const es = {
  appName: 'Sin Excusas',
  common: {
    ok: 'Aceptar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    retry: 'Reintentar',
    close: 'Cerrar',
    back: 'Volver',
    save: 'Guardar',
    loading: 'Cargando…',
    comingSoon: 'Próximamente',
    genericErrorTitle: 'Algo salió mal',
    genericError: 'No se pudo completar la acción. Intenta de nuevo.',
    offline: 'No hay conexión a internet. Revisa tu red e intenta de nuevo.',
    notFoundTitle: 'Página no encontrada',
    notFoundDescription: 'No pudimos encontrar lo que buscabas.',
    goHome: 'Ir al inicio',
    status: {
      pending: 'Pendiente',
      completed: 'Completada',
      overdue: 'Vencida',
      swapped: 'Intercambiada',
      canceled: 'Cancelada',
      rejected: 'Rechazada',
      accepted: 'Aceptada',
      expired: 'Expirada',
    },
    role: {
      admin: 'Administrador',
      member: 'Integrante',
    },
  },
  navigation: {
    today: 'Hoy',
    calendar: 'Calendario',
    swaps: 'Intercambios',
    admin: 'Administrar',
    settings: 'Ajustes',
  },
  auth: {
    login: {
      title: 'Sin Excusas',
      tagline: 'Organiza las tareas del hogar y cumple sin excusas.',
      googleButton: 'Continuar con Google',
      googleLoading: 'Conectando con Google…',
      googleOnlyNote: 'Solo admitimos cuentas de Google.',
    },
    errors: {
      testUser:
        'Tu cuenta de Google no está autorizada todavía. Pide que la agreguen como usuario de prueba.',
      redirect: 'No se pudo volver a la aplicación. Revisa la configuración del inicio de sesión.',
      network: 'No hay conexión a internet. Revisa tu red e intenta de nuevo.',
      invalidCallback: 'La respuesta de Google no es válida. Intenta de nuevo.',
      generic: 'No se pudo iniciar sesión con Google. Intenta de nuevo.',
      signOut: 'No se pudo cerrar la sesión. Intenta de nuevo.',
    },
  },
  onboarding: {
    welcome: {
      accountLabel: 'Cuenta de Google',
      title: 'Bienvenido a Sin Excusas',
      subtitle:
        'Crea un hogar para empezar a organizar las tareas de la casa, o únete con el código que te compartió el administrador.',
      createButton: 'Crear un hogar',
      joinButton: 'Unirme con un código',
      signOut: 'Cerrar sesión',
    },
    create: {
      title: 'Crear un hogar',
      subtitle: 'Serás el administrador y podrás invitar a los demás integrantes.',
      nameLabel: 'Nombre del hogar',
      namePlaceholder: 'Ej.: Casa Gómez',
      nameHelper: 'Entre 1 y 50 caracteres.',
      submit: 'Crear hogar',
      submitting: 'Creando hogar…',
      nameRequired: 'Escribe un nombre para el hogar.',
      nameTooLong: 'El nombre del hogar no puede superar los 50 caracteres.',
    },
    join: {
      title: 'Unirme con un código',
      subtitle: 'Pide al administrador el código de invitación de 8 caracteres.',
      codeLabel: 'Código de invitación',
      codePlaceholder: 'ABCD2345',
      codeHelper: '8 caracteres, sin espacios. Puedes escribirlo en minúsculas.',
      submit: 'Unirme al hogar',
      submitting: 'Uniéndome…',
      invalidCode: 'El código debe tener 8 caracteres válidos (letras y números).',
      keyboardDone: 'Listo',
    },
  },
  today: {
    title: 'Hoy',
    comingSoonDescription: 'Aquí verás tus tareas del día y podrás marcarlas como completadas.',
  },
  calendar: {
    title: 'Calendario',
    comingSoonDescription: 'Aquí verás las tareas de todo el hogar en vista semanal y mensual.',
  },
  tasks: {
    comingSoonDescription: 'Aquí el administrador podrá crear, renombrar y eliminar tareas.',
  },
  assignments: {
    comingSoonDescription: 'Aquí el administrador podrá crear y editar asignaciones.',
  },
  occurrences: {
    statusLabels: {
      pending: 'Pendiente',
      completed: 'Completada',
      overdue: 'Vencida',
      swapped: 'Intercambiada',
    },
  },
  swaps: {
    title: 'Intercambios',
    comingSoonDescription:
      'Aquí podrás proponer intercambios y responder las solicitudes que recibas.',
  },
  members: {
    comingSoonDescription: 'Aquí verás a los integrantes del hogar.',
  },
  settings: {
    title: 'Ajustes',
    profileSection: 'Tu perfil',
    householdSection: 'Hogar',
    householdNameLabel: 'Nombre del hogar',
    emailLabel: 'Correo',
    roleLabel: 'Rol',
    nameFallback: 'Integrante',
    signOut: 'Cerrar sesión',
    signOutConfirmTitle: 'Cerrar sesión',
    signOutConfirmMessage: '¿Seguro que quieres cerrar tu sesión en este dispositivo?',
    signOutConfirm: 'Cerrar sesión',
    signOutCancel: 'Cancelar',
    signingOut: 'Cerrando sesión…',
    accountError: 'No se pudo cargar tu perfil.',
    householdError: 'No se pudo cargar la información del hogar.',
    loading: 'Cargando tu perfil…',
  },
  history: {
    comingSoonDescription: 'Aquí verás el cumplimiento de cada integrante por periodo.',
  },
  notifications: {
    remindersChannel: 'Recordatorios',
    swapsChannel: 'Intercambios',
  },
  admin: {
    title: 'Administrar',
    comingSoonDescription: 'Aquí verás las herramientas de administración del hogar.',
  },
  errors: {
    generic: 'Ocurrió un error inesperado. Intenta de nuevo.',
    network: 'No hay conexión a internet. Revisa tu red e intenta de nuevo.',
    unknown: 'Ocurrió un error inesperado. Intenta de nuevo.',
    codes: {
      ALREADY_IN_HOUSEHOLD: 'Ya perteneces a un hogar.',
      ASSIGNMENT_IN_PAST: 'No puedes modificar una asignación que ya pasó.',
      ASSIGNMENT_NOT_FOUND: 'La asignación ya no existe.',
      CANNOT_EXPEL_SELF: 'No puedes expulsarte a ti mismo.',
      CONFLICT_DATES: 'Ya hay una tarea igual asignada en estas fechas: {dates}.',
      DATE_IN_PAST: 'La fecha seleccionada ya pasó.',
      DATE_PASSED: 'La fecha del intercambio ya pasó.',
      DATE_RANGE_TOO_LARGE: 'El rango de fechas es demasiado largo.',
      DIFFERENT_TASK: 'Solo puedes intercambiar tareas de la misma clase.',
      DUPLICATE_TASK: 'Esa persona ya tiene esta tarea asignada en esa fecha.',
      EXPULSION_CONFLICT:
        'No se puede expulsar al integrante porque tiene intercambios que crearían duplicados: {details}.',
      INVALID_DATE: 'La fecha no es válida.',
      INVALID_DATE_RANGE: 'El rango de fechas no es válido.',
      INVALID_HOUSEHOLD_NAME: 'El nombre del hogar debe tener entre 1 y 50 caracteres.',
      INVALID_INPUT: 'Los datos enviados no son válidos.',
      INVALID_INVITE_CODE: 'El código de invitación no es válido.',
      INVALID_PUSH_TOKEN: 'No se pudo registrar las notificaciones en este dispositivo.',
      INVALID_REMINDER_HOUR: 'La hora del recordatorio debe estar entre 0 y 23.',
      INVALID_TASK_NAME: 'El nombre de la tarea debe tener entre 1 y 50 caracteres.',
      INVALID_WEEKDAY: 'El día de la semana no es válido.',
      INVITE_CODE_GENERATION_FAILED:
        'No se pudo generar el código de invitación. Intenta de nuevo.',
      MEMBER_NOT_IN_HOUSEHOLD: 'Alguno de los integrantes ya no pertenece al hogar.',
      NOT_ADMIN: 'Solo el administrador puede realizar esta acción.',
      NOT_ALLOWED: 'No tienes permiso para realizar esta acción.',
      NOT_ASSIGNEE: 'Solo la persona responsable puede realizar esta acción.',
      NOT_AUTHENTICATED: 'Debes iniciar sesión para continuar.',
      NOT_COMPLETED: 'La tarea aún no está completada.',
      NOT_IN_HOUSEHOLD: 'No perteneces a ningún hogar.',
      NOT_MEMBER: 'La persona no es integrante de este hogar.',
      NOT_TODAY: 'Solo puedes hacer esto el día que corresponde a la tarea.',
      OCCURRENCE_CHANGED: 'Una de las tareas cambió, por lo que el intercambio ya no es válido.',
      OCCURRENCE_MISSING: 'Una de las tareas intercambiadas ya no existe.',
      OCCURRENCE_NOT_FOUND: 'La tarea asignada ya no existe.',
      OCCURRENCE_NOT_PENDING: 'La tarea ya está completada o ya no está pendiente.',
      REQUEST_NOT_FOUND: 'La solicitud de intercambio ya no existe.',
      REQUEST_NOT_PENDING: 'La solicitud de intercambio ya no está pendiente.',
      SAME_DATE: 'Debes elegir una fecha diferente para el intercambio.',
      SAME_OCCURRENCE: 'Debes elegir dos tareas diferentes para el intercambio.',
      SAME_USER: 'Debes intercambiar con otro integrante.',
      SWAP_IN_PROGRESS: 'Una de las tareas ya tiene una solicitud de intercambio pendiente.',
      TASK_ALREADY_ARCHIVED: 'La tarea ya fue eliminada.',
      TASK_ARCHIVED: 'La tarea fue eliminada y ya no está disponible.',
      TASK_NAME_EXISTS: 'Ya existe una tarea con ese nombre.',
      TASK_NOT_FOUND: 'La tarea ya no existe.',
    },
  },
} as const;

