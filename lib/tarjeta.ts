export type Marca = 'visa' | 'mastercard' | 'amex' | 'discover' | 'diners' | 'jcb' | 'unionpay' | 'maestro' | 'cubana';

export const NOMBRE_MARCA: Record<Marca, string> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', discover: 'Discover', diners: 'Diners Club',
  jcb: 'JCB', unionpay: 'UnionPay', maestro: 'Maestro', cubana: 'Tarjeta cubana',
};

/** Primeras cifras de cada red. La misma tabla que `src/card/marca.ts` en la API. */
const PREFIJOS: [Marca, RegExp][] = [
  ['visa', /^4/],
  ['mastercard', /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/],
  ['amex', /^3[47]/],
  ['discover', /^(6011|64[4-9]|65)/],
  ['diners', /^(30[0-5]|309|36|38|39)/],
  ['jcb', /^35(2[89]|[3-8]\d)/],
  ['unionpay', /^62/],
  ['maestro', /^(5018|5020|5038|5893|6304|639|67)/],
  ['cubana', /^(9204|9205|9225|9235)/],
];

export const soloCifras = (texto: string) => texto.replace(/\D/g, '');

export const marcaDe = (numero: string): Marca | null => PREFIJOS.find(([, prefijo]) => prefijo.test(numero))?.[0] ?? null;

/** Lo único que sale del teléfono: el número completo no se envía ni se guarda. */
export const datosTarjeta = (numero: string) => {
  const cifras = soloCifras(numero);
  return { number: cifras.slice(-4), marca: marcaDe(cifras) };
};

/** `null` si el número se puede usar. */
export const problemaTarjeta = (numero: string) =>
  /^\d{4,19}$/.test(numero.replace(/[\s-]/g, '')) ? null : 'El número de tarjeta debe tener entre 4 y 19 cifras.';
