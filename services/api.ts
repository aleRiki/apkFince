import { API_URL } from '../constants/config';

// Render apaga el servidor gratuito cuando no se usa: despertarlo puede tardar cerca de un minuto.
const ESPERA_MS = 60_000;

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export class ApiError extends Error {
  constructor(
    message: string,
    public type: 'NETWORK' | 'TIMEOUT' | 'SERVER' | 'CLIENT' | 'UNKNOWN',
    public statusCode?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Motivos que la API da en inglés. */
const TRADUCCION: Record<string, string> = {
  'Insufficient funds on the card.': 'No hay saldo suficiente en la tarjeta.',
  'Email already exists': 'Ese correo ya tiene una cuenta.',
  'Task is already completed': 'Esta tarea ya está completada.',
  'This task has no associated budget': 'Esta tarea no tiene un presupuesto asociado.',
  'Must provide a valid spent amount': 'Indica un importe mayor que cero.',
  'No access to this card.': 'No tienes acceso a esa tarjeta.',
  'No access to this account.': 'No tienes acceso a esa cuenta.',
  'Card not found.': 'Esa tarjeta ya no existe.',
  'Not your task': 'Esa tarea no es tuya.',
  'Bank not found.': 'Ese banco ya no existe.',
  'One or more users do not exist': 'Alguna de las personas elegidas ya no existe.',
  'User not found.': 'Esa persona ya no existe.',
  'Creator not found': 'Tu usuario ya no existe.',
  'The budget associated with this task has no card': 'El presupuesto de esta tarea no tiene tarjeta.',
  'email must be an email': 'Escribe un correo válido.',
};

let authToken: string | null = null;
let alCaducarSesion: (() => void) | null = null;

/** Lo que se le puede enseñar a la persona. */
export const mensajeDe = (error: unknown, generico: string) => (error instanceof ApiError ? error.message : generico);

function motivo(texto: string): string | null {
  try {
    const { message } = JSON.parse(texto);
    const partes = [message].flat().filter((m): m is string => typeof m === 'string' && m !== '');
    return partes.map((m) => TRADUCCION[m] ?? m).join('. ') || null;
  } catch {
    return null;
  }
}

async function pedir(metodo: Metodo, ruta: string, cuerpo?: unknown) {
  const ficha = authToken;
  const headers: Record<string, string> = {};
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (ficha) headers['Authorization'] = `Bearer ${ficha}`;
  // Si se corta al guardar, no se sabe si llegó: repetirlo a ciegas podría cobrar dos veces.
  const cautela = metodo === 'GET' ? 'Inténtalo de nuevo.' : 'Comprueba si se guardó antes de repetir.';

  let reloj: ReturnType<typeof setTimeout> | undefined;
  const respuesta = await Promise.race([
    fetch(`${API_URL}${ruta}`, { method: metodo, headers, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) })
      .then(async (r) => ({ ok: r.ok, status: r.status, texto: await r.text() })),
    new Promise<never>((_, rechazar) => {
      reloj = setTimeout(() => rechazar(new ApiError(`El servidor tarda demasiado en responder. ${cautela}`, 'TIMEOUT')), ESPERA_MS);
    }),
  ])
    .catch((error) => {
      throw error instanceof ApiError ? error : new ApiError(`No hay conexión con el servidor. ${cautela}`, 'NETWORK');
    })
    .finally(() => clearTimeout(reloj));

  const { ok, status, texto } = respuesta;
  if (ok) {
    if (!texto && metodo === 'DELETE') return null;
    try {
      return JSON.parse(texto);
    } catch {
      throw new ApiError('El servidor dio una respuesta que no se entiende.', 'SERVER', status);
    }
  }
  if (status === 401 && ficha) {
    // Solo si sigue siendo la sesión actual: una respuesta tardía no debe cerrar otra nueva.
    if (ficha === authToken) {
      authToken = null;
      alCaducarSesion?.();
    }
    throw new ApiError('Tu sesión ha caducado. Vuelve a entrar.', 'CLIENT', status);
  }
  if (status >= 500) throw new ApiError('El servidor ha fallado. Inténtalo más tarde.', 'SERVER', status);
  if (status === 429) throw new ApiError('Demasiados intentos. Espera un minuto.', 'CLIENT', status);
  throw new ApiError(motivo(texto) ?? 'El servidor ha rechazado la petición.', 'CLIENT', status);
}

export const api = {
  setToken: (token: string | null) => {
    authToken = token;
  },
  /** Avisa cuando la API rechaza la sesión. Devuelve cómo dejar de escuchar. */
  alCaducar: (avisar: () => void) => {
    alCaducarSesion = avisar;
    return () => {
      if (alCaducarSesion === avisar) alCaducarSesion = null;
    };
  },
  get: (ruta: string) => pedir('GET', ruta),
  post: (ruta: string, cuerpo: unknown) => pedir('POST', ruta, cuerpo),
  patch: (ruta: string, cuerpo: unknown) => pedir('PATCH', ruta, cuerpo),
  delete: (ruta: string) => pedir('DELETE', ruta),
};
