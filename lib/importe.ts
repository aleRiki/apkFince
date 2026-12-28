/**
 * Importe escrito a mano: «12,50», «12.50», «1.234,56». `null` si no se entiende.
 * «1.234» se rechaza: puede ser mil doscientos o uno con dos, y con dinero no se adivina.
 */
export function leerImporte(texto: string): number | null {
  const t = texto.trim();
  if (/^\d+([.,]\d{1,2})?$/.test(t)) return Number(t.replace(',', '.'));
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t) || /^\d{1,3}(\.\d{3}){2,}$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t) || /^\d{1,3}(,\d{3}){2,}$/.test(t)) return Number(t.replace(/,/g, ''));
  return null;
}

export const AVISO_IMPORTE = 'No entiendo ese importe. Escríbelo así: 1250 o 12,50';

/** Sin símbolo: la app no siempre sabe la moneda de la tarjeta. */
export const numero = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
