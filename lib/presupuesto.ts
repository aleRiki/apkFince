const centavos = (n: number) => Math.round(n * 100) / 100;

interface Avance { presupuesto: number; porcentajeCumplido?: number; usado?: string | number | null }

/** Lo ya gastado; los presupuestos antiguos solo guardan el porcentaje. */
export const usadoDe = (p: Avance) => (p.usado == null ? centavos(((p.porcentajeCumplido ?? 0) / 100) * p.presupuesto) : Number(p.usado));

/**
 * Lo que la API descontará de la tarjeta al dejar el gasto en `importe`. El gasto lo crea ella: la app no
 * debe crear otro. Si es negativo no se puede guardar, porque ese dinero ya salió.
 */
export const descuentoHasta = (p: Avance, importe: number) => centavos(importe - usadoDe(p));
