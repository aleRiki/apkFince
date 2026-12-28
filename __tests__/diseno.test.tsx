import { act, fireEvent, render, screen } from '@testing-library/react-native';
import '@testing-library/react-native/extend-expect';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Banda, ProveedorBanda, useBanda } from '@/components/Banda';
import { Barra } from '@/components/Barra';
import { Medidor, Partes, TarjetaBanco } from '@/components/ui';
import { Text } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import { alternarReducido, movimientoReducido } from '@/constants/movimiento';
import { fondoDe, SECCIONES, transicion, vecina } from '@/constants/secciones';
import { meses, nombrePeriodo, porCategoria, rango, totales } from '@/lib/analisis';
import { cuando, formatear, monedaDe, porMoneda, saldos } from '@/lib/moneda';

const mockNavegar = jest.fn();
jest.mock('expo-router', () => ({ router: { navigate: (r: string) => mockNavegar(r) } }));
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
beforeEach(() => { mockNavegar.mockClear(); alternarReducido(false); });

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe('colores', () => {
  const { colors: c } = appTheme;
  test('el texto se lee sobre los fondos claros de todas las secciones', () => {
    const fondos = [c.background, c.backgroundCard, c.suave, ...Object.values(SECCIONES).map((s) => fondoDe(s.color))];
    for (const f of fondos) for (const t of [c.text, c.textSecondary, c.primary, c.ingreso, c.gasto, c.success, c.warning, c.error, c.info]) expect(contraste(t, f)).toBeGreaterThanOrEqual(4.5);
  });
  test('el blanco se lee sobre la cabecera de cada sección y sobre las tarjetas', () => {
    for (const s of Object.values(SECCIONES)) expect(contraste('#FFFFFF', s.color)).toBeGreaterThanOrEqual(4.5);
    for (const t of Object.values(appTheme.tarjetas)) expect(contraste('#FFFFFF', t)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('tipografía', () => {
  const familia = (texto: string) => StyleSheet.flatten(screen.getByText(texto).props.style).fontFamily;
  test('el peso elige la familia, y los títulos usan la suya', () => {
    render(<><Text>normal</Text><Text style={{ fontWeight: '600' }}>media</Text><Text style={{ fontWeight: '700', fontSize: 20 }}>título</Text></>);
    expect(familia('normal')).toBe('HankenGrotesk_400Regular');
    expect(familia('media')).toBe('HankenGrotesk_600SemiBold');
    expect(familia('título')).toBe('BricolageGrotesque_700Bold');
  });
  test('un texto dentro de otro hereda la suya', () => {
    render(<Text style={{ fontWeight: '700' }}>fuera <Text>dentro</Text></Text>);
    expect(familia('dentro')).toBeUndefined();
  });
});

describe('barra inferior', () => {
  const abrir = (name: string) => {
    const navigation = { emit: jest.fn(() => ({ defaultPrevented: false })), navigate: jest.fn() };
    render(<Barra state={{ index: 0, routes: [{ key: 'k', name }] } as any} navigation={navigation as any} />);
    return navigation;
  };
  test('las cinco secciones están a la vista y se dice en cuál se está', () => {
    abrir('budgets');
    const pestanas = screen.getAllByRole('tab');
    expect(pestanas.map((p) => p.props.accessibilityLabel)).toEqual(['Inicio', 'Cuentas', 'Planes', 'Análisis', 'Ajustes']);
    expect(pestanas.map((p) => p.props.accessibilityState.selected)).toEqual([false, false, true, false, false]);
  });
  test.each([['sumbank', 'Ajustes'], ['tasacambio', 'Análisis']])('%s cuenta como %s', (ruta, seccion) => {
    abrir(ruta);
    expect(screen.getByRole('tab', { selected: true }).props.accessibilityLabel).toBe(seccion);
  });
  test('pulsar lleva a la sección; pulsar la actual no hace nada', () => {
    const n = abrir('index');
    fireEvent.press(screen.getByLabelText('Análisis'));
    expect(n.navigate).toHaveBeenCalledWith('analytics');
    fireEvent.press(screen.getByLabelText('Inicio'));
    expect(n.navigate).toHaveBeenCalledTimes(1);
  });
});

test('deslizar pasa a la de al lado, y desde Bancos o Tasas solo vuelve', () => {
  expect([vecina('index', 1), vecina('index', -1), vecina('settings', 1), vecina('analytics', 1)]).toEqual(['accounts', null, null, 'settings']);
  expect([vecina('sumbank', -1), vecina('sumbank', 1), vecina('tasacambio', -1)]).toEqual(['settings', null, 'analytics']);
});

describe('cabecera', () => {
  const Pantalla = ({ s, cifra }: { s: string; cifra: string }) => { useBanda(s, { rotulo: 'Tienes', cifra, nota: 'y más' }); return null; };
  test('enseña la cifra de la sección actual, no la de otra ya abierta', () => {
    const vista = (actual: string) => <ProveedorBanda><Banda seccion={actual} /><Pantalla s="index" cifra="10 €" /><Pantalla s="accounts" cifra="20 €" /></ProveedorBanda>;
    const { rerender } = render(vista('index'));
    expect(screen.getByText('10 €')).toBeTruthy();
    expect(screen.queryByText('20 €')).toBeNull();
    rerender(vista('accounts'));
    expect(screen.getByText('20 €')).toBeTruthy();
    expect(screen.queryByLabelText(/Volver/)).toBeNull();
  });
  test('Bancos y Tasas vuelven a su sección', () => {
    render(<ProveedorBanda><Banda seccion="sumbank" /></ProveedorBanda>);
    fireEvent.press(screen.getByLabelText('Volver a Ajustes'));
    expect(mockNavegar).toHaveBeenCalledWith('/(tabs)/settings');
  });
});

describe('movimiento', () => {
  const en = (progress: number) => {
    const interpolate = ({ inputRange, outputRange }: any) => outputRange[inputRange.indexOf(progress)];
    return transicion({ current: { progress: { interpolate } } } as any).sceneStyle as any;
  };
  test('la sección que entra viene del lado hacia el que se avanza', () => {
    expect(en(1).transform[0].translateX).toBeGreaterThan(0);
    expect(en(-1).transform[0].translateX).toBeLessThan(0);
    expect(en(0)).toMatchObject({ opacity: 1, transform: [{ translateX: 0 }] });
  });
  test('la que sale ya no se ve cuando la otra empieza a verse', () => {
    expect(en(0.5).opacity).toBe(0);
    expect(en(-0.5).opacity).toBe(0);
  });
  test('si el teléfono pide menos movimiento, el medidor aparece ya en su sitio', () => {
    act(() => alternarReducido(true));
    expect(movimientoReducido()).toBe(true);
    render(<Medidor valor={0.4} etiqueta="Comida" />);
    expect(StyleSheet.flatten(screen.getByTestId('medidor-relleno').props.style).width).toBe('40%');
  });
  test('el medidor dice su valor y nunca se sale', () => {
    render(<Medidor valor={1.7} etiqueta="Comida" />);
    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
  });
});

test('las partes marcan la elegida y avisan al cambiar', () => {
  const cambiar = jest.fn();
  render(<Partes opciones={[['a', 'Mes'], ['b', 'Año']]} valor="a" onCambio={cambiar} />);
  expect(screen.getByRole('button', { selected: true })).toHaveTextContent('Mes');
  fireEvent.press(screen.getByText('Año'));
  expect(cambiar).toHaveBeenCalledWith('b');
});

test('la tarjeta enseña marca, cuatro cifras y saldo, y nada inventado', () => {
  render(<TarjetaBanco tarjeta={{ id: 7, number: '9876', marca: 'visa', balance: '3419.15', account: { id: 1, name: 'Diaria', type: 'EUR' } }} />);
  for (const t of ['Diaria', 'VISA', '3.419,15\u00a0€', 'Termina en 9876']) expect(screen.getByText(t)).toBeTruthy();
  expect(screen.queryByText(/12\/28/)).toBeNull();
});

describe('monedas', () => {
  test('se escriben con separador de miles y su símbolo', () => {
    expect(formatear(3419.15)).toBe('3.419,15\u00a0€');
    expect(formatear(5200, 'USD')).toBe('5.200,00\u00a0US$');
    expect(formatear(-1234567.891, 'CUP')).toBe('−1.234.567,89\u00a0CUP');
    expect(formatear(-0.001)).toBe('0,00\u00a0€');
    expect(formatear(NaN)).toBe('0,00\u00a0€');
    expect(formatear(0.0025, 'USD', 4)).toBe('0,0025\u00a0US$');
    expect(formatear(1, 'CRYPTO')).toBe('1,00\u00a0CRYPTO');
  });
  test('cada moneda se suma aparte, primero los euros', () => {
    expect(porMoneda([{ currency: 'USD', balance: 5200 }, { currency: 'EUR', balance: 0.1 }, { currency: 'EUR', balance: 0.2 }])).toEqual([['EUR', 0.3], ['USD', 5200]]);
    expect(saldos([['EUR', 1], ['USD', 2], ['CUP', 3]])).toEqual({ cifra: '1,00\u00a0€', nota: 'y 2,00\u00a0US$, 3,00\u00a0CUP' });
    expect(saldos([])).toEqual({ cifra: '0,00\u00a0€', nota: '' });
  });
  test('la moneda sale de la cuenta', () => {
    expect(monedaDe({ type: 'usd' })).toBe('USD');
    expect(monedaDe({ type: 'ahorros', name: 'Mis dólares USD' })).toBe('USD');
    expect(monedaDe({ type: 'ahorros', name: 'En pesos' })).toBe('CUP');
    expect(monedaDe({ type: 'ahorros', name: 'Elizabeth' })).toBe('EUR');
    expect(monedaDe(undefined)).toBe('EUR');
  });
  test('las fechas cercanas se dicen con palabras', () => {
    const hoy = new Date(2026, 0, 1, 9);
    expect(cuando(new Date(2026, 0, 1, 1), hoy)).toBe('Hoy');
    expect(cuando(new Date(2025, 11, 31, 23), hoy)).toBe('Ayer');
    expect(cuando(new Date(2025, 11, 5), hoy)).toMatch(/5 dic/);
  });
});

describe('análisis', () => {
  const m = (id: number, amount: number, tipo: 'ingreso' | 'gasto', categoria: string, fecha: Date, moneda = 'EUR') => ({ id, amount, tipo, categoria, fecha, moneda });
  test('los periodos empiezan y acaban donde toca, también desde un día 31', () => {
    const dias = (p: any, f: Date) => { const { inicio, fin } = rango(p, f); return [inicio, fin].map((d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`); };
    expect(dias('mes', new Date(2026, 0, 31))).toEqual(['2026-1-1', '2026-1-31']);
    expect(dias('trimestre', new Date(2026, 7, 31))).toEqual(['2026-7-1', '2026-9-30']);
    expect(dias('anio', new Date(2026, 1, 28))).toEqual(['2026-1-1', '2026-12-31']);
  });
  test('cada periodo se nombra como se dice', () => {
    const hoy = new Date(2026, 11, 28);
    expect(nombrePeriodo('mes', new Date(2026, 11, 1), hoy)).toBe('diciembre');
    expect(nombrePeriodo('mes', new Date(2025, 0, 1), hoy)).toBe('enero de 2025');
    expect(nombrePeriodo('trimestre', new Date(2026, 6, 1), hoy)).toBe('el tercer trimestre');
    expect(nombrePeriodo('anio', new Date(2026, 0, 1), hoy)).toBe('2026');
  });
  const lista = [m(1, 100, 'ingreso', 'salary', new Date(2026, 11, 1)), m(2, 0.1, 'gasto', 'rent', new Date(2026, 11, 2)), m(3, 0.2, 'gasto', 'rent', new Date(2026, 11, 3)), m(4, 5, 'gasto', 'shopping', new Date(2026, 10, 3))];
  test('los totales no arrastran decimales', () => expect(totales(lista.slice(0, 3))).toEqual({ ingresos: 100, gastos: 0.3 }));
  test('las categorías van de mayor a menor y con nombre', () => expect(porCategoria(lista, 'gasto')).toEqual([['Compras', 5], ['Alquiler', 0.3]]));
  test('los seis últimos meses, aunque hoy sea 31', () => {
    const s = meses(lista, new Date(2026, 11, 31));
    expect(s).toHaveLength(6);
    expect(s.at(-1)).toMatchObject({ ingresos: 100, gastos: 0.3 });
    expect(s.at(-2)).toMatchObject({ ingresos: 0, gastos: 5 });
  });
});

