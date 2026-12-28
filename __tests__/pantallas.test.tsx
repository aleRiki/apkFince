import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import '@testing-library/react-native/extend-expect';
import React from 'react';
import { Alert } from 'react-native';
import AccountsScreen from '@/app/(tabs)/accounts';
import BudgetsScreen from '@/app/(tabs)/budgets';
import BankManagementScreen from '@/app/(tabs)/sumbank';
import TabLayout from '@/app/(tabs)/_layout';
import LoginScreen from '@/app/auth/login';
import RegisterScreen from '@/app/auth/register';
import CambiarClaveModal from '@/components/CambiarClaveModal';
import { TaskDetailModal } from '@/components/TaskDetailModal';
import { AuthProvider } from '@/contexts/AuthContext';
import { api } from '@/services/api';

let mockAlVolver: () => void;
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Tabs = Object.assign(() => <Text>dentro</Text>, { Screen: () => null });
  return { router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useSegments: () => [], useFocusEffect: (f: () => void) => { mockAlVolver = f; jest.requireActual('react').useEffect(f, [f]); }, Tabs, Redirect: ({ href }: any) => <Text>{`va a ${href}`}</Text> };
});
jest.mock('@expo/vector-icons', () => ({ Feather: () => null, Ionicons: () => null, MaterialIcons: () => null, MaterialCommunityIcons: () => null }));

const TOKEN = `x.${Buffer.from(JSON.stringify({ id: 42, name: 'Ana', email: 'a@example.test' })).toString('base64url')}.y`;
const TARJETA = { id: 7, number: '1234', balance: '100.00', marca: 'visa', account: { id: 3, name: 'Principal', type: 'EUR' } };
const PRESUPUESTO = { id: 5, name: 'Comida', description: 'Mercado', presupuesto: 200, porcentajeCumplido: 25, usado: '50.00', card: TARJETA, users: [], metas: [] };
let datos: Record<string, unknown>;
let envios: { metodo: string; ruta: string; cuerpo: any }[];
let rechazo: [number, unknown] | null;
let avisos: string[];

beforeEach(() => {
  envios = []; rechazo = null; avisos = [];
  datos = {
    '/presupuesto': [PRESUPUESTO], '/metas': [], '/taskt': [], '/card': [TARJETA], '/users': [], '/task-type': [], '/tasa-cambio': [],
    '/accounts': [{ id: 3, name: 'Principal', type: 'EUR', balance: '100', bank: { id: 1, name: 'Banco Uno' } }], '/bank': [{ id: 1, name: 'Banco Uno', address: 'x' }],
    '/taskt/9': { id: 9, title: 'Pan', type: 'compras', description: '', isCompleted: false, spentAmount: 0, presupuesto: PRESUPUESTO, users: [] },
  };
  global.fetch = jest.fn(async (url: string, op: any) => {
    const ruta = url.split('/api/v1')[1];
    const r = (status: number, c: unknown) => ({ ok: status < 400, status, text: async () => JSON.stringify(c) });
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
    expect(envios).toEqual([{ metodo: 'PATCH', ruta: '/presupuesto/5', cuerpo: { porcentajeCumplido: 50 } }]);
  });

  test('empieza por lo gastado de verdad y entiende la coma', async () => {
    await abrir();
    expect(screen.getByDisplayValue('50,00')).toBeTruthy();
    fireEvent.changeText(screen.getByDisplayValue('50,00'), '101,00');
    expect(screen.getByDisplayValue('51')).toBeTruthy();
    expect(screen.getByText(/Se descontarán 52,00/)).toBeTruthy();
  });

  test('bajar el progreso no descuenta y lo dice', async () => {
    await abrir();
    fireEvent.press(screen.getByText('0%'));
    expect(screen.getByText(/No se descontará nada/)).toBeTruthy();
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
    fireEvent.changeText(screen.getByPlaceholderText('Nombre de la cuenta'), 'Otra');
    fireEvent.changeText(screen.getByTestId('banco-cuenta-saldo'), 'doce');
    fireEvent.press(screen.getAllByText('Banco Uno')[0]);
    await pulsarDosVeces(screen.getByText('Crear Cuenta'));
    expect(envios).toEqual([]);
    fireEvent.changeText(screen.getByTestId('banco-cuenta-saldo'), '12,50');
    await pulsarDosVeces(screen.getByText('Crear Cuenta'));
    expect(envios).toMatchObject([{ ruta: '/accounts', cuerpo: { balance: 12.5 } }]);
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
    fireEvent.changeText(screen.getByPlaceholderText('Correo electrónico'), 'a@example.test');
    fireEvent.changeText(screen.getByPlaceholderText('Contraseña'), 'Clave-Buena-1');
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
