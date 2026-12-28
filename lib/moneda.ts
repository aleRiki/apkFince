const SIMBOLO: Record<string, string> = { EUR: '€', USD: 'US$' };
const CONOCIDAS = ['EUR', 'USD', 'CUP', 'CRYPTO', 'USDT', 'BTC', 'ETH'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const centavos = (n: number) => Math.round(n * 100) / 100;

/** «3.419,15 €». A mano, porque Android y la web no agrupan los miles igual ni conocen todas las monedas. */
export function formatear(importe: number, moneda = 'EUR', cifras = 2): string {
  const n = Number((Number.isFinite(importe) ? importe : 0).toFixed(cifras)) || 0;
  const [entero, decimales] = Math.abs(n).toFixed(cifras).split('.');
  return `${n < 0 ? '−' : ''}${entero.replace(/\B(?=(\d{3})+$)/g, '.')},${decimales}\u00a0${SIMBOLO[moneda] ?? moneda}`;
}

/** La API guarda la moneda en `type`; las cuentas antiguas solo la llevan en el nombre. */
export function monedaDe(cuenta?: { type?: string; name?: string } | null): string {
  const tipo = (cuenta?.type ?? '').toUpperCase();
  if (CONOCIDAS.includes(tipo)) return tipo;
  const palabras = (cuenta?.name ?? '').toUpperCase().split(/[^A-ZÁÉÍÓÚÑ]+/);
  const dice = CONOCIDAS.find((m) => palabras.includes(m));
  if (dice) return dice;
  return palabras.some((p) => /^D[OÓ]LAR|^DOLLAR/.test(p)) ? 'USD' : palabras.some((p) => /^PESOS?$/.test(p)) ? 'CUP' : 'EUR';
}

const orden = (m: string) => { const i = CONOCIDAS.indexOf(m); return i < 0 ? CONOCIDAS.length : i; };

/** Cada moneda por su lado: sumarlas juntas daría una cifra que no existe. */
export function porMoneda(cuentas: { currency: string; balance: number }[]): [string, number][] {
  const total = new Map<string, number>();
  for (const c of cuentas) total.set(c.currency, centavos((total.get(c.currency) ?? 0) + c.balance));
  return [...total].sort(([a], [b]) => orden(a) - orden(b));
}

/** La primera moneda en grande y las demás en la nota. */
export const saldos = ([primera, ...resto]: [string, number][]) => ({
  cifra: formatear(primera?.[1] ?? 0, primera?.[0]),
  nota: resto.length ? `y ${resto.map(([m, n]) => formatear(n, m)).join(', ')}` : '',
});

export function cuando(fecha: Date, hoy = new Date()): string {
  const dia = (d: Date, menos = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - menos).getTime();
  if (dia(fecha) === dia(hoy)) return 'Hoy';
  if (dia(fecha) === dia(hoy, 1)) return 'Ayer';
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]}${fecha.getFullYear() === hoy.getFullYear() ? '' : ` ${fecha.getFullYear()}`}`;
}

export const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const mesCorto = (d: Date) => MESES[d.getMonth()];
