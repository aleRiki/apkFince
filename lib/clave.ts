export const REGLAS_CLAVE = 'La contraseña necesita al menos 8 caracteres, con una mayúscula, una minúscula y un número.';

/** Las mismas reglas que `Clave()` en la API. `null` si la contraseña sirve. */
export function problemaClave(texto: string): string | null {
  const clave = texto.trim();
  let bytes: number;
  try {
    bytes = encodeURIComponent(clave).replace(/%../g, 'x').length;
  } catch {
    return 'La contraseña tiene caracteres no válidos.';
  }
  if (bytes > 72) return 'La contraseña es demasiado larga.';
  return clave.length >= 8 && /[A-Z]/.test(clave) && /[a-z]/.test(clave) && /\d/.test(clave) ? null : REGLAS_CLAVE;
}
