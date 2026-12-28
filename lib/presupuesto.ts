const centavos = (n: number) => Math.round(n * 100) / 100;

interface Avance { presupuesto: number; porcentajeCumplido?: number; usado?: string | number | null }

/** Lo ya gastado; los presupuestos antiguos solo guardan el porcentaje. */
export const usadoDe = (p: Avance) => (p.usado == null ? centavos(((p.porcentajeCumplido ?? 0) / 100) * p.presupuesto) : Number(p.usado));

/** Lo que la API descontará de la tarjeta al subir el progreso. El gasto lo crea ella: la app no debe crear otro. */
export const descuentoDeAvance = (p: Avance, porcentaje: number) =>
  porcentaje === (p.porcentajeCumplido ?? 0) ? 0 : Math.max(0, centavos(centavos((porcentaje / 100) * p.presupuesto) - usadoDe(p)));
