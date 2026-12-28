import { MES_LARGO, mesCorto, monedaDe } from '@/lib/moneda';

export type Periodo = 'mes' | 'trimestre' | 'anio';
export interface Movimiento {
  id: number;
  amount: number;
  tipo: 'ingreso' | 'gasto';
  categoria: string;
  descripcion?: string;
  cuenta?: string;
  fecha: Date;
  moneda: string;
}

const NOMBRES: Record<string, string> = {
  salary: 'Salario', investment: 'Inversiones', bonus: 'Bonos', rent: 'Alquiler', food_groceries: 'Comida', entertainment: 'Ocio',
  transportation: 'Transporte', utilities_internet: 'Internet', utilities_electricity: 'Luz', utilities_phone: 'Teléfono',
  shopping: 'Compras', health_care: 'Salud', debt_payment: 'Deudas', other_expense: 'Otros gastos', other_income: 'Otros ingresos',
};
const centavos = (n: number) => Math.round(n * 100) / 100;
export const nombreCategoria = (c: string) => NOMBRES[c] ?? c;

/** Los movimientos tal como los usa la app. La moneda es la de la cuenta de su tarjeta. */
export const leerMovimientos = (datos: any[]): Movimiento[] =>
  datos.filter((t) => t?.id && t.amount != null).map((t) => {
    const ingreso = String(t.transactionType).toLowerCase() === 'deposit';
    return {
      id: t.id,
      amount: Math.abs(Number(t.amount)) || 0,
      tipo: ingreso ? 'ingreso' as const : 'gasto' as const,
      categoria: t.category || (ingreso ? 'other_income' : 'other_expense'),
      descripcion: t.description || undefined,
      cuenta: t.card?.account?.name,
      fecha: new Date(t.createAt ?? t.createdAt ?? t.date ?? Date.now()),
      moneda: monedaDe(t.card?.account),
    };
  }).sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

/** `salto` -1 es el periodo anterior y 1, el siguiente. */
export function rango(periodo: Periodo, fecha: Date, salto = 0) {
  const a = fecha.getFullYear();
  const m = fecha.getMonth();
  const [desde, largo] = periodo === 'mes' ? [m, 1] : periodo === 'trimestre' ? [m - (m % 3), 3] : [0, 12];
  // Siempre desde el día 1: sumar meses a un día 31 se salta los meses cortos.
  const inicio = new Date(a, desde + salto * largo, 1);
  const fin = new Date(inicio.getFullYear(), inicio.getMonth() + largo, 0, 23, 59, 59, 999);
  return { inicio, fin };
}

/** «diciembre», «enero de 2025», «el tercer trimestre», «2026». */
export function nombrePeriodo(periodo: Periodo, inicio: Date, hoy = new Date()): string {
  const a = inicio.getFullYear();
  const cola = a === hoy.getFullYear() ? '' : ` de ${a}`;
  if (periodo === 'anio') return String(a);
  if (periodo === 'mes') return MES_LARGO[inicio.getMonth()] + cola;
  return `el ${['primer', 'segundo', 'tercer', 'cuarto'][inicio.getMonth() / 3]} trimestre${cola}`;
}

export const dentro = (lista: Movimiento[], { inicio, fin }: { inicio: Date; fin: Date }) =>
  lista.filter((t) => t.fecha >= inicio && t.fecha <= fin);

export function totales(lista: Movimiento[]) {
  const suma = (tipo: Movimiento['tipo']) => centavos(lista.filter((t) => t.tipo === tipo).reduce((s, t) => s + t.amount, 0));
  return { ingresos: suma('ingreso'), gastos: suma('gasto') };
}

export function porCategoria(lista: Movimiento[], tipo: Movimiento['tipo']): [string, number][] {
  const total = new Map<string, number>();
  for (const t of lista) if (t.tipo === tipo) total.set(nombreCategoria(t.categoria), centavos((total.get(nombreCategoria(t.categoria)) ?? 0) + t.amount));
  return [...total].sort((a, b) => b[1] - a[1]);
}

/** Los seis últimos meses, con el de `hoy` al final. */
export const meses = (lista: Movimiento[], hoy = new Date()) =>
  [5, 4, 3, 2, 1, 0].map((n) => {
    const r = rango('mes', new Date(hoy.getFullYear(), hoy.getMonth() - n, 1));
    return { mes: mesCorto(r.inicio), nombre: MES_LARGO[r.inicio.getMonth()], ...totales(dentro(lista, r)) };
  });
