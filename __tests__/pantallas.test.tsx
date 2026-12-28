import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import '@testing-library/react-native/extend-expect';
import React from 'react';
import { Alert } from 'react-native';
import AccountsScreen from '@/app/(tabs)/accounts';
import BudgetsScreen from '@/app/(tabs)/budgets';
import AnalyticsScreen from '@/app/(tabs)/analytics';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import BankManagementScreen from '@/app/(tabs)/sumbank';
import TabLayout from '@/app/(tabs)/_layout';
import LoginScreen from '@/app/auth/login';
import RegisterScreen from '@/app/auth/register';
import AddCardModal from '@/components/AddCardModal';
import { AddTaskModal } from '@/components/AddTaskModal';
import { Banda, ProveedorBanda } from '@/components/Banda';
import CambiarClaveModal from '@/components/CambiarClaveModal';
import GoalModal from '@/components/GoalModal';
import { TaskDetailModal } from '@/components/TaskDetailModal';
import { AuthProvider } from '@/contexts/AuthContext';
import { api } from '@/services/api';

let mockAlVolver: () => void;
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Tabs = Object.assign(() => <Text>dentro</Text>, { Screen: () => null });
  return { router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), navigate: jest.fn(), canGoBack: () => true }, useSegments: () => [], useFocusEffect: (f: () => void) => { mockAlVolver = f; jest.requireActual('react').useEffect(f, [f]); }, Tabs, Redirect: ({ href }: any) => <Text>{`va a ${href}`}</Text> };
});
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@expo/vector-icons', () => ({ Feather: () => null, Ionicons: () => null, MaterialIcons: () => null, MaterialCommunityIcons: () => null }));

const TOKEN = `x.${Buffer.from(JSON.stringify({ id: 42, name: 'Ana', email: 'a@example.test' })).toString('base64url')}.y`;
const TARJETA = { id: 7, number: '1234', balance: '100.00', marca: 'visa', account: { id: 3, name: 'Principal', type: 'EUR' } };
const PRESUPUESTO = { id: 5, name: 'Comida', description: 'Mercado', presupuesto: 200, porcentajeCumplido: 25, usado: '50.00', card: TARJETA, users: [], metas: [] };
let datos: Record<string, unknown>;
let envios: { metodo: string; ruta: string; cuerpo: any }[];
let rechazo: [number, unknown] | null;
let avisos: string[];
let caidas: string[];

beforeEach(() => {
  envios = []; rechazo = null; avisos = []; caidas = [];
  datos = {
    '/presupuesto': [PRESUPUESTO], '/metas': [], '/taskt': [], '/card': [TARJETA], '/users': [], '/task-type': [], '/tasa-cambio': [],
    '/accounts': [{ id: 3, name: 'Principal', type: 'EUR', balance: '100', bank: { id: 1, name: 'Banco Uno' } }], '/bank': [{ id: 1, name: 'Banco Uno', address: 'x' }],
    '/taskt/9': { id: 9, title: 'Pan', type: 'compras', description: '', isCompleted: false, spentAmount: 0, presupuesto: PRESUPUESTO, users: [] },
  };
  global.fetch = jest.fn(async (url: string, op: any) => {
    const ruta = url.split('/api/v1')[1];
    const r = (status: number, c: unknown) => ({ ok: status < 400, status, text: async () => JSON.stringify(c) });
    if (op.method === 'GET' && caidas.includes(ruta)) return r(500, {});
    if (op.method === 'GET') return r(200, datos[ruta] ?? []);
    if (ruta === '/auth/login') return r(200, { token: TOKEN });
    envios.push({ metodo: op.method, ruta, cuerpo: op.body && JSON.parse(op.body) });
    // Deja pasar un turno, como la red: así una segunda pulsación llega con la primera en curso.
    await new Promise((si) => setTimeout(si, 20));
    return rechazo ? r(...rechazo) : r(200, { ...PRESUPUESTO, id: 99 });
  }) as any;
  (global as any).alert = (m: string) => avisos.push(m);
  jest.spyOn(Alert, 'alert').mockImplementation((t, m) => { avisos.push(`${t}: ${m}`); });
  api.setToken('ficha');
});
afterEach(() => jest.restoreAllMocks());

const reposar = () => act(async () => { await new Promise((si) => setTimeout(si, 60)); });
const pulsarDosVeces = async (boton: any) => { fireEvent.press(boton); fireEvent.press(boton); await reposar(); };
const ultimo = (texto: string | RegExp) => screen.getAllByText(texto).at(-1)!;

describe('progreso de un presupuesto', () => {
  const abrir = async () => {
    render(<BudgetsScreen />);
    fireEvent.press(await screen.findByText('Comida'));
  };

  test('un avance es una sola petición, sin crear otro gasto, y antes dice cuánto descuenta', async () => {
    await abrir();
    fireEvent.press(screen.getByText('50%'));
    expect(screen.getByText(/Se descontarán 50,00 de la tarjeta/)).toBeTruthy();
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toEqual([{ metodo: 'PATCH', ruta: '/presupuesto/5', cuerpo: { usado: 100 } }]);
  });

  test('empieza por lo gastado de verdad y entiende la coma', async () => {
    await abrir();
    expect(screen.getByDisplayValue('50,00')).toBeTruthy();
    fireEvent.changeText(screen.getByDisplayValue('50,00'), '101,00');
    expect(screen.getByDisplayValue('51')).toBeTruthy();
    expect(screen.getByText(/Se descontarán 51,00/)).toBeTruthy();
  });

  test('bajar el progreso no se envía y se explica', async () => {
    await abrir();
    fireEvent.press(screen.getByText('0%'));
    expect(screen.getByText(/Ya se descontaron 50,00/)).toBeTruthy();
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/no puede bajar/);
  });

  test('se cobra el importe escrito, no el del porcentaje redondeado', async () => {
    await abrir();
    fireEvent.changeText(screen.getByDisplayValue('50,00'), '62,55');
    expect(screen.getByText(/Se descontarán 12,55/)).toBeTruthy();
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toMatchObject([{ cuerpo: { usado: 62.55 } }]);
  });

  test('la lista y el análisis enseñan el gasto exacto, no el del porcentaje', async () => {
    datos['/presupuesto'] = [{ ...PRESUPUESTO, usado: '51.35', porcentajeCumplido: 26 }];
    render(<BudgetsScreen />);
    expect(await screen.findByText(/51,35.€ gastados/)).toBeTruthy();
    expect(screen.queryByText(/52,00/)).toBeNull();
    render(<AnalyticsScreen />);
    await reposar();
    expect(screen.queryByText(/52,00/)).toBeNull();
  });

  test('más que el presupuesto no se envía', async () => {
    await abrir();
    fireEvent.changeText(screen.getByDisplayValue('50,00'), '200,01');
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/supera el presupuesto/);
  });

  test('un porcentaje con decimales se explica como porcentaje', async () => {
    await abrir();
    fireEvent.changeText(screen.getByDisplayValue('25'), '30,5');
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/porcentaje debe ser un número entero/);
  });

  test('tras avanzar una meta, parte de lo que ya se cobró', async () => {
    datos['/metas'] = [{ id: 4, name: 'Cenas', description: '', type: 'gasto', amount: 200, progreso: 0, presupuesto: PRESUPUESTO }];
    render(<BudgetsScreen />);
    await screen.findByText('Comida');
    fireEvent.press(screen.getByText('Metas'));
    fireEvent.press(await screen.findByText('Cenas'));
    fireEvent.press(screen.getByText('50%'));
    datos['/presupuesto'] = [{ ...PRESUPUESTO, porcentajeCumplido: 50, usado: '100.00' }];
    await pulsarDosVeces(ultimo('Guardar Progreso'));
    expect(envios).toMatchObject([{ ruta: '/metas/4', cuerpo: { progreso: 50 } }]);
    fireEvent.press(screen.getAllByText('Presupuestos').at(-1)!);
    fireEvent.press(await screen.findByText('Comida'));
    fireEvent.press(screen.getByText('75%'));
    expect(screen.getByText(/Se descontarán 50,00/)).toBeTruthy();
  });

  test('un importe que no se entiende no se envía', async () => {
    await abrir();
    fireEvent.changeText(screen.getByDisplayValue('50,00'), '1.234');
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/No entiendo ese importe/);
  });

  test('sin saldo se dice el motivo y el formulario sigue abierto', async () => {
    rechazo = [400, { message: 'Insufficient funds on the card.' }];
    await abrir();
    fireEvent.press(screen.getByText('75%'));
    await pulsarDosVeces(ultimo('Actualizar Progreso'));
    expect(avisos.join()).toMatch(/No hay saldo suficiente/);
    expect(screen.getByText(/Se descontarán 100,00/)).toBeTruthy();
  });
});

describe('crear un presupuesto', () => {
  const rellenar = async (importe: string) => {
    render(<BudgetsScreen />);
    await screen.findByText('Comida');
    fireEvent.press(screen.getByTestId('crear'));
    fireEvent.changeText(screen.getByTestId('presupuesto-nombre'), 'Ocio');
    fireEvent.changeText(screen.getByTestId('presupuesto-descripcion'), 'Cine');
    fireEvent.changeText(screen.getByTestId('presupuesto-importe'), importe);
    await waitFor(() => screen.getByTestId('presupuesto-tarjeta-7'));
    fireEvent.press(screen.getByTestId('presupuesto-tarjeta-7'));
    await pulsarDosVeces(screen.getByTestId('presupuesto-guardar'));
  };
  test('con decimales se rechaza y se explica', async () => {
    await rellenar('99,50');
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/no admiten decimales/);
  });
  test('sin decimales se crea una vez', async () => {
    await rellenar('99,00');
    expect(envios).toMatchObject([{ metodo: 'POST', ruta: '/presupuesto', cuerpo: { presupuesto: 99, cardId: 7 } }]);
  });
});

describe('cuentas y tarjetas', () => {
  test('la cuenta guarda los céntimos y solo ofrece tipos que la API acepta', async () => {
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByTestId('nueva-cuenta'));
    expect(screen.queryByText('Empresarial')).toBeNull();
    expect(screen.queryByText('Ahorros')).toBeNull();
    fireEvent.changeText(screen.getByTestId('cuenta-nombre'), 'Diaria');
    fireEvent.changeText(screen.getByTestId('cuenta-saldo'), '12,50');
    fireEvent.press(screen.getByText('Familiar'));
    fireEvent.press(screen.getByTestId('cuenta-banco'));
    await reposar();
    fireEvent.press(ultimo('Banco Uno'));
    await pulsarDosVeces(screen.getByTestId('cuenta-guardar'));
    expect(envios).toMatchObject([{ ruta: '/accounts', cuerpo: { balance: 12.5, typeAccount: 'familiar', bankId: 1 } }]);
  });

  test('de la tarjeta solo salen cuatro cifras y la marca', async () => {
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Tarjetas'));
    fireEvent.press(screen.getByTestId('nueva-tarjeta'));
    fireEvent.changeText(screen.getByTestId('tarjeta-numero'), '4111 1111 1111 9876');
    fireEvent.press(screen.getByText('Selecciona una cuenta'));
    fireEvent.press(ultimo('Principal'));
    await pulsarDosVeces(screen.getByTestId('tarjeta-guardar'));
    expect(envios).toEqual([{ metodo: 'POST', ruta: '/card', cuerpo: { number: '9876', marca: 'visa', account: 3 } }]);
  });

  test('al volver a la pantalla se ve el saldo ya cobrado', async () => {
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Tarjetas'));
    expect(screen.getByText(/100,00/)).toBeTruthy();
    datos['/card'] = [{ ...TARJETA, balance: '40.00' }];
    await act(async () => { mockAlVolver(); });
    await reposar();
    expect(screen.getByText(/40,00/)).toBeTruthy();
  });

  test('una cuenta recién creada se puede elegir para la tarjeta', async () => {
    render(<AccountsScreen />);
    await reposar();
    datos['/accounts'] = [{ id: 8, name: 'Recién creada', type: 'EUR', balance: '1', bank: { id: 1, name: 'Banco Uno' } }];
    fireEvent.press(screen.getByText('Tarjetas'));
    fireEvent.press(screen.getByTestId('nueva-tarjeta'));
    await reposar();
    fireEvent.press(screen.getByText('Selecciona una cuenta'));
    expect(screen.getByText('Recién creada')).toBeTruthy();
  });

  test('un ingreso con coma se guarda entero y una sola vez', async () => {
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Tarjetas'));
    fireEvent.press(screen.getAllByTestId('tarjeta-7')[0]);
    fireEvent.changeText(screen.getByTestId('ingreso-importe'), '1.234,56');
    fireEvent.changeText(screen.getByTestId('ingreso-descripcion'), 'Nómina');
    await pulsarDosVeces(screen.getByTestId('ingreso-guardar'));
    expect(envios).toMatchObject([{ ruta: '/transaction', cuerpo: { amount: 1234.56, cardId: 7, transactionType: 'deposit' } }]);
  });

  test('en Bancos, un saldo que no se entiende no crea una cuenta a cero', async () => {
    render(<BankManagementScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Nueva Cuenta'));
    fireEvent.changeText(screen.getByLabelText('Nombre de la cuenta'), 'Otra');
    fireEvent.changeText(screen.getByTestId('banco-cuenta-saldo'), 'doce');
    fireEvent.press(screen.getAllByText('Banco Uno')[0]);
    await pulsarDosVeces(screen.getByText('Crear Cuenta'));
    expect(envios).toEqual([]);
    fireEvent.changeText(screen.getByTestId('banco-cuenta-saldo'), '12,50');
    fireEvent.press(screen.getByText('Familiar'));
    await pulsarDosVeces(screen.getByText('Crear Cuenta'));
    expect(envios).toMatchObject([{ ruta: '/accounts', cuerpo: { balance: 12.5, typeAccount: 'familiar' } }]);
  });
});

test('completar una tarea paga lo escrito, una vez', async () => {
  render(<TaskDetailModal visible taskId="9" onClose={() => {}} />);
  fireEvent.changeText(await screen.findByTestId('tarea-importe'), '12,50');
  await pulsarDosVeces(screen.getByTestId('tarea-completar'));
  expect(envios).toEqual([{ metodo: 'PATCH', ruta: '/taskt/9/completed', cuerpo: { amount: 12.5 } }]);
});

test('una meta con coma guarda los céntimos', async () => {
  render(<BudgetsScreen />);
  await screen.findByText('Comida');
  fireEvent.press(screen.getByText('Metas'));
  fireEvent.press(screen.getByTestId('crear'));
  await reposar();
  fireEvent.changeText(screen.getByTestId('meta-nombre'), 'Viaje');
  fireEvent.changeText(screen.getByTestId('meta-importe'), '300,25');
  fireEvent.press(screen.getByTestId('meta-elegir-presupuesto'));
  fireEvent.press(screen.getByTestId('meta-presupuesto-5'));
  await pulsarDosVeces(screen.getByTestId('meta-guardar'));
  expect(envios).toMatchObject([{ ruta: '/metas', cuerpo: { amount: 300.25, type: 'gasto', presupuestoId: 5 } }]);
});

test('la respuesta tardía de una tarea no se enseña como si fuera otra', async () => {
  const red = global.fetch;
  let llega!: () => void;
  global.fetch = jest.fn((url: string, op: any) => (url.endsWith('/taskt/9') ? new Promise((si) => { llega = () => si(red(url, op)); }) : red(url, op))) as any;
  datos['/taskt/10'] = { ...(datos['/taskt/9'] as object), id: 10, title: 'Luz' };
  const { rerender } = render(<TaskDetailModal visible taskId="9" onClose={() => {}} />);
  // Mientras no se sabe qué tarea es, no se puede pagar.
  expect(screen.queryByTestId('tarea-completar')).toBeNull();
  rerender(<TaskDetailModal visible taskId="10" onClose={() => {}} />);
  expect(await screen.findByText('Luz')).toBeTruthy();
  await act(async () => { llega(); });
  await reposar();
  expect(screen.queryByText('Pan')).toBeNull();
  expect(screen.getByText('Luz')).toBeTruthy();
});

describe('si algo no se puede cargar, se dice', () => {
  const FALLO = /El servidor ha fallado/;
  const nada = async () => {};
  test.each<[string, string[], () => React.ReactElement]>([
    ['Bancos, sus bancos', ['/bank'], () => <BankManagementScreen />],
    ['Bancos, sus cuentas', ['/accounts'], () => <BankManagementScreen />],
    ['Inicio', ['/transaction'], () => <HomeScreen />],
    ['Análisis', ['/transaction'], () => <AnalyticsScreen />],
    ['Análisis, los presupuestos', ['/presupuesto'], () => <AnalyticsScreen />],
    ['una meta, sus tarjetas', ['/card'], () => <GoalModal visible onClose={nada} onSubmit={nada} />],
    ['una meta, sus personas', ['/users'], () => <GoalModal visible onClose={nada} onSubmit={nada} />],
    ['una tarea, sus tipos', ['/task-type'], () => <AddTaskModal visible onClose={nada} onSubmit={nada} />],
    ['una tarjeta, sus cuentas', ['/accounts'], () => <AddCardModal visible onClose={nada} onSubmit={nada} />],
  ])('%s', async (_, rutas, pantalla) => {
    caidas = rutas;
    render(<AuthProvider>{pantalla()}</AuthProvider>);
    await reposar();
    expect(screen.getAllByText(FALLO).length).toBeGreaterThan(0);
    expect(screen.queryByText(rutas[0] === '/bank' ? 'No hay bancos registrados' : 'No hay cuentas registradas')).toBeNull();
  });

  test('al recuperarse, el aviso desaparece', async () => {
    caidas = ['/card'];
    render(<BudgetsScreen />);
    await reposar();
    fireEvent.press(screen.getByTestId('crear'));
    await reposar();
    expect(screen.getByText(FALLO)).toBeTruthy();
    caidas = [];
    fireEvent.press(screen.getByText('Reintentar'));
    await reposar();
    expect(screen.getByTestId('presupuesto-tarjeta-7')).toBeTruthy();
  });
});

describe('si la API rechaza algo, no se da por hecho', () => {
  test('un ingreso', async () => {
    rechazo = [400, { message: 'El saldo superaría el máximo admitido.' }];
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Tarjetas'));
    fireEvent.press(screen.getAllByTestId('tarjeta-7')[0]);
    fireEvent.changeText(screen.getByTestId('ingreso-importe'), '5');
    fireEvent.changeText(screen.getByTestId('ingreso-descripcion'), 'Nómina');
    await pulsarDosVeces(screen.getByTestId('ingreso-guardar'));
    expect(avisos).toEqual(['El saldo superaría el máximo admitido.']);
    expect(screen.getByTestId('ingreso-importe')).toBeTruthy();
  });

  test('una meta', async () => {
    rechazo = [400, { message: 'One or more users do not exist' }];
    render(<BudgetsScreen />);
    await screen.findByText('Comida');
    fireEvent.press(screen.getByText('Metas'));
    fireEvent.press(screen.getByTestId('crear'));
    await reposar();
    fireEvent.changeText(screen.getByTestId('meta-nombre'), 'Viaje');
    fireEvent.changeText(screen.getByTestId('meta-importe'), '300');
    fireEvent.press(screen.getByTestId('meta-elegir-presupuesto'));
    fireEvent.press(screen.getByTestId('meta-presupuesto-5'));
    await pulsarDosVeces(screen.getByTestId('meta-guardar'));
    expect(avisos).toEqual(['Alguna de las personas elegidas ya no existe.']);
    expect(screen.getByTestId('meta-nombre')).toBeTruthy();
  });
});

describe('Ajustes', () => {
  const abrir = async () => {
    datos['/users/42'] = { id: 42, name: 'Ana', email: 'a@example.test', role: 'user' };
    render(<AuthProvider><LoginScreen /><SettingsScreen /></AuthProvider>);
    fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'a@example.test');
    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Clave-Buena-1');
    await pulsarDosVeces(screen.getByText('Iniciar Sesión'));
  };

  test('cambiar la contraseña llega a la API', async () => {
    await abrir();
    fireEvent.press(screen.getByText('Cambiar contraseña'));
    fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'Clave-Buena-1');
    fireEvent.changeText(screen.getByLabelText('Contraseña nueva'), 'Clave-Nueva-2');
    fireEvent.changeText(screen.getByLabelText('Repite la contraseña nueva'), 'Clave-Nueva-2');
    await pulsarDosVeces(screen.getAllByRole('button', { name: 'Cambiar contraseña' }).at(-1));
    expect(envios).toEqual([{ metodo: 'PATCH', ruta: '/users/42', cuerpo: { password: 'Clave-Nueva-2', passwordActual: 'Clave-Buena-1' } }]);
    expect(avisos).toEqual(['Contraseña cambiada']);
  });

  test('cambiar el correo pide la contraseña; cambiar el nombre, no', async () => {
    await abrir();
    fireEvent.press(screen.getByLabelText('Editar perfil'));
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana María');
    expect(screen.queryByLabelText('Contraseña actual')).toBeNull();
    fireEvent.changeText(screen.getAllByLabelText('Correo electrónico').at(-1)!, 'otra@example.test');
    await pulsarDosVeces(screen.getByText('Guardar'));
    expect(envios).toEqual([]);
    expect(avisos.join()).toMatch(/Escribe tu contraseña actual/);
    fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'Clave-Buena-1');
    await pulsarDosVeces(screen.getByText('Guardar'));
    expect(envios).toMatchObject([{ ruta: '/users/42', cuerpo: { name: 'Ana María', email: 'otra@example.test', passwordActual: 'Clave-Buena-1' } }]);
  });
});

describe('contraseñas', () => {
  test('el registro no envía una contraseña que la API rechazaría', async () => {
    render(<AuthProvider><RegisterScreen /></AuthProvider>);
    const escribir = (clave: string) => {
      fireEvent.changeText(screen.getByTestId('registro-nombre'), 'Ana');
      fireEvent.changeText(screen.getByTestId('registro-correo'), 'a@example.test');
      fireEvent.changeText(screen.getByTestId('registro-clave'), clave);
      fireEvent.changeText(screen.getByTestId('registro-repetir'), clave);
    };
    escribir('abcdef');
    await pulsarDosVeces(screen.getByTestId('registro-enviar'));
    expect(envios).toEqual([]);
    expect(screen.getAllByText(/al menos 8 caracteres/).length).toBeGreaterThan(0);
    escribir('Clave-Buena-1');
    await pulsarDosVeces(screen.getByTestId('registro-enviar'));
    expect(envios).toEqual([{ metodo: 'POST', ruta: '/auth/register', cuerpo: { name: 'Ana', email: 'a@example.test', password: 'Clave-Buena-1' } }]);
  });

  test('cambiarla pide la actual, comprueba la nueva y enseña el motivo del rechazo', async () => {
    const cambiar = jest.fn(async (): Promise<{ success: boolean; error?: string }> => ({ success: false, error: 'La contraseña actual no es correcta' }));
    const cerrar = jest.fn();
    render(<CambiarClaveModal visible onClose={cerrar} onCambiar={cambiar} />);
    const poner = (a: string, n: string, r: string) => {
      fireEvent.changeText(screen.getByLabelText('Contraseña actual'), a);
      fireEvent.changeText(screen.getByLabelText('Contraseña nueva'), n);
      fireEvent.changeText(screen.getByLabelText('Repite la contraseña nueva'), r);
    };
    const guardar = () => pulsarDosVeces(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    for (const [a, n, r, dice] of [
      ['', 'Clave-Nueva-2', 'Clave-Nueva-2', /Escribe tu contraseña actual/], ['x', 'corta', 'corta', /8 caracteres/],
      ['x', 'Clave-Nueva-2', 'Clave-Nueva-3', /no coinciden/], ['Clave-Nueva-2', 'Clave-Nueva-2', 'Clave-Nueva-2', /distinta/],
    ] as const) {
      poner(a, n, r); await guardar();
      expect(screen.getByRole('alert')).toHaveTextContent(dice);
    }
    expect(cambiar).not.toHaveBeenCalled();
    poner('Clave-Buena-1', 'Clave-Nueva-2', 'Clave-Nueva-2'); await guardar();
    expect(cambiar).toHaveBeenCalledTimes(1);
    expect(cambiar).toHaveBeenCalledWith('Clave-Buena-1', 'Clave-Nueva-2');
    expect(screen.getByRole('alert')).toHaveTextContent(/actual no es correcta/);
    expect(cerrar).not.toHaveBeenCalled();
    cambiar.mockResolvedValue({ success: true }); await guardar();
    expect(cerrar).toHaveBeenCalledTimes(1);
  });
});

describe('acceso', () => {
  // Las dos pantallas a la vez: así se ve qué enseña cada una con la misma sesión.
  const entrar = async () => {
    render(<AuthProvider><TabLayout /><LoginScreen /></AuthProvider>);
    fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'a@example.test');
    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Clave-Buena-1');
    await pulsarDosVeces(screen.getByText('Iniciar Sesión'));
  };

  test('sin sesión no se entra a las pestañas', () => {
    render(<AuthProvider><TabLayout /></AuthProvider>);
    expect(screen.getByText('va a /auth/login')).toBeTruthy();
  });

  test('una sesión caducada lleva al acceso y lo explica', async () => {
    await entrar();
    expect(screen.getByText('dentro')).toBeTruthy();
    global.fetch = jest.fn(async () => ({ ok: false, status: 401, text: async () => '{}' })) as any;
    await act(async () => { await api.get('/api/v1/accounts').catch(() => {}); });
    expect(screen.getByText('va a /auth/login')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent(/sesión ha caducado/);
  });
});

describe('lo que enseñan las pantallas', () => {
  test('Inicio no suma monedas distintas y enseña las tarjetas de verdad', async () => {
    datos['/accounts'] = [{ id: 3, name: 'Diaria', type: 'EUR', balance: '3419.15' }, { id: 4, name: 'Ahorro', type: 'USD', balance: '5200' }];
    datos['/transaction'] = [{ id: 1, amount: '20.50', transactionType: 'withdraw', description: 'Café', createAt: new Date().toISOString(), card: { account: { name: 'Ahorro', type: 'USD' } } }];
    render(<ProveedorBanda><Banda seccion="index" /><HomeScreen /></ProveedorBanda>);
    await reposar();
    for (const t of ['Tienes en euros', '3.419,15\u00a0€', 'y 5.200,00\u00a0US$', 'Termina en 1234', 'VISA', 'Café', '−20,50\u00a0US$', '150,00\u00a0€']) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.queryByText(/8\.619,15|12\/28/)).toBeNull();
  });

  test('el análisis mira cada moneda aparte', async () => {
    const hoy = new Date().toISOString();
    const mov = (id: number, amount: string, transactionType: string, category: string, type: string) => ({ id, amount, transactionType, category, createAt: hoy, card: { account: { name: 'C', type } } });
    datos['/transaction'] = [mov(1, '100', 'deposit', 'salary', 'EUR'), mov(2, '30', 'withdraw', 'rent', 'EUR'), mov(3, '7', 'withdraw', 'shopping', 'USD')];
    render(<ProveedorBanda><Banda seccion="analytics" /><AnalyticsScreen /></ProveedorBanda>);
    await reposar();
    expect(screen.getByText('70,00\u00a0€')).toBeTruthy();
    expect(screen.getByText('Alquiler')).toBeTruthy();
    expect(screen.queryByText('Compras')).toBeNull();
    fireEvent.press(screen.getByText('USD'));
    expect(screen.getByText(/^Gastado de más en/)).toBeTruthy();
    expect(screen.getByText('Compras')).toBeTruthy();
  });

  test('borrar una tarjeta se pregunta antes', async () => {
    render(<AccountsScreen />);
    await reposar();
    fireEvent.press(screen.getByText('Tarjetas'));
    fireEvent.press(screen.getByLabelText('Eliminar la tarjeta que termina en 1234'));
    await reposar();
    expect(envios).toEqual([]);
    const [, , botones] = (Alert.alert as jest.Mock).mock.calls.at(-1);
    await act(async () => { botones.find((b: any) => b.text === 'Eliminar').onPress(); });
    await reposar();
    expect(envios).toMatchObject([{ metodo: 'DELETE', ruta: '/card/7' }]);
  });

  test('desde Ajustes se sale de la sesión', async () => {
    datos['/users/42'] = { id: 42, name: 'Ana', email: 'a@example.test', role: 'user' };
    render(<AuthProvider><TabLayout /><LoginScreen /><SettingsScreen /></AuthProvider>);
    fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'a@example.test');
    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'Clave-Buena-1');
    await pulsarDosVeces(screen.getByText('Iniciar Sesión'));
    expect(screen.getByText('dentro')).toBeTruthy();
    fireEvent.press(screen.getByText('Cerrar sesión'));
    await reposar();
    expect(screen.getByText('va a /auth/login')).toBeTruthy();
  });
});
