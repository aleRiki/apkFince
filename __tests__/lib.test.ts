import { problemaClave } from '@/lib/clave';
import { leerImporte, numero } from '@/lib/importe';
import { descuentoHasta } from '@/lib/presupuesto';
import { datosTarjeta, problemaTarjeta } from '@/lib/tarjeta';

describe('leerImporte', () => {
  test.each([
    ['12,50', 12.5], ['12.50', 12.5], ['12,5', 12.5], [' 12 ', 12], ['0', 0], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['1.234.567', 1234567], ['0,07', 0.07],
  ])('%s se lee como %d', (texto, valor) => expect(leerImporte(texto)).toBe(valor));

  // «1.234» puede ser mil doscientos o uno con dos: se pregunta en vez de adivinar.
  test.each(['', '   ', 'abc', '12a', '-5', '1.234', '1,234', '12,345', '1.23,45', '12,', ',5', '1,2,3', '1e3', 'NaN', '0x10'])('«%s» no se acepta', (texto) => expect(leerImporte(texto)).toBeNull());

  test('escribe los importes con coma y dos decimales', () => expect(numero(1234.5)).toMatch(/^1\.?234,50$/));
});

describe('descuentoHasta', () => {
  const p = { presupuesto: 200, porcentajeCumplido: 25 };
  test('solo cuenta lo que falta por gastar', () => expect(descuentoHasta(p, 100)).toBe(50));
  test('repetir lo ya gastado no descuenta', () => expect(descuentoHasta(p, 50)).toBe(0));
  test('parte del dinero realmente usado, que llega como texto', () => expect(descuentoHasta({ ...p, usado: '80.50' }, 100)).toBe(19.5));
  test('por debajo de lo gastado es negativo: no se puede guardar', () => expect(descuentoHasta({ ...p, usado: '120.00' }, 100)).toBe(-20));
  test('redondea a céntimos', () => expect(descuentoHasta({ presupuesto: 1, usado: '0.10' }, 0.3)).toBe(0.2));
});

describe('problemaClave', () => {
  test.each(['Abcdefg1', 'Contraseña2026', ' Abcdefg1 '])('«%s» sirve', (c) => expect(problemaClave(c)).toBeNull());
  test.each(['Abcdef1', 'abcdefg1', 'ABCDEFG1', 'Abcdefgh', '      ', 'Ñandúes1'])('«%s» no sirve', (c) => expect(problemaClave(c)).toMatch(/8 caracteres/));
  test('avisa si no cabe en los 72 bytes que admite la API', () => {
    expect(problemaClave('Aa1' + 'x'.repeat(69))).toBeNull();
    expect(problemaClave('Aa1' + 'x'.repeat(70))).toMatch(/larga/);
    expect(problemaClave('Aa1' + 'ñ'.repeat(35))).toMatch(/larga/);
    expect(problemaClave('Abcdefg1\ud800')).toMatch(/no válidos/);
  });
});

describe('datosTarjeta', () => {
  test('solo salen las cuatro últimas cifras y la marca', () => {
    expect(datosTarjeta('4111 1111 1111 1234')).toEqual({ number: '1234', marca: 'visa' });
    expect(datosTarjeta('9225-0000-0000-4321')).toEqual({ number: '4321', marca: 'cubana' });
    expect(datosTarjeta('1234')).toEqual({ number: '1234', marca: null });
  });
  test('exige entre 4 y 19 cifras', () => {
    expect(problemaTarjeta('123')).toMatch(/entre 4 y 19/);
    expect(problemaTarjeta('1'.repeat(20))).toMatch(/entre 4 y 19/);
    expect(problemaTarjeta('4111 1111 1111 1234')).toBeNull();
    expect(problemaTarjeta('4111x1111')).toMatch(/entre 4 y 19/);
  });
});
