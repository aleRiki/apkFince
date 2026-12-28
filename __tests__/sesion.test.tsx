import { act, renderHook } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';

const base64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const ficha = (o: object) => `x.${base64(o)}.y`;
const TOKEN = ficha({ id: 42, name: 'Íñigo', email: 'i@example.test', role: 'user' });

type Llamada = { ruta: string; metodo: string; cuerpo: any; sesion?: string };
let llamadas: Llamada[];
let contestar: (l: Llamada) => [number, unknown];
beforeEach(() => {
  llamadas = [];
  api.setToken(null);
  global.fetch = jest.fn(async (url: string, op: any) => {
    const l = { ruta: url.split('/api/v1')[1], metodo: op.method, cuerpo: op.body && JSON.parse(op.body), sesion: op.headers.Authorization };
    llamadas.push(l);
    const [status, cuerpo] = contestar(l);
    return { ok: status < 400, status, text: async () => JSON.stringify(cuerpo) };
  }) as any;
  contestar = ({ ruta }) => ruta === '/auth/login' ? [200, { token: TOKEN, email: 'i@example.test' }] : [201, { message: 'usuario creado' }];
});
let vistas: boolean[];
const montar = () => {
  vistas = [];
  return renderHook(() => {
    const sesion = useAuth();
    vistas.push(sesion.isAuthenticated);
    return sesion;
  }, { wrapper: AuthProvider }).result;
};

test('entrar deja la sesión del usuario real', async () => {
  const s = montar();
  await act(async () => { expect(await s.current.login('i@example.test', 'Clave-Buena-1')).toEqual({ success: true }); });
  expect(s.current.user).toMatchObject({ id: '42', name: 'Íñigo' });
  await api.get('/api/v1/accounts');
  expect(llamadas.at(-1)!.sesion).toBe(`Bearer ${TOKEN}`);
});

test('registrarse entra con una sesión válida', async () => {
  const s = montar();
  await act(async () => { expect(await s.current.register('Íñigo', 'i@example.test', 'Clave-Buena-1')).toEqual({ success: true }); });
  expect(llamadas.map((l) => l.ruta)).toEqual(['/auth/register', '/auth/login']);
  expect(s.current.user?.id).toBe('42');
});

test('si el registro falla, no hay sesión y se dice por qué', async () => {
  contestar = () => [400, { message: 'Email already exists' }];
  const s = montar();
  await act(async () => { expect(await s.current.register('a', 'b@example.test', 'Clave-Buena-1')).toEqual({ success: false, error: 'Ese correo ya tiene una cuenta.' }); });
  expect(s.current.isAuthenticated).toBe(false);
  expect(llamadas).toHaveLength(1);
});

test('si la cuenta se crea pero no se puede entrar, se explica', async () => {
  contestar = ({ ruta }) => ruta === '/auth/login' ? [500, {}] : [201, { message: 'ok' }];
  const s = montar();
  let r: any;
  await act(async () => { r = await s.current.register('a', 'b@example.test', 'Clave-Buena-1'); });
  expect(r.error).toMatch(/cuenta está creada/);
  expect(s.current.isAuthenticated).toBe(false);
});

test.each([[200, {}], [200, { token: 'roto' }], [200, { token: ficha({ name: 'sin id' }) }]])('sin una sesión legible no se entra (%#)', async (estado, cuerpo) => {
  contestar = () => [estado as number, cuerpo];
  const s = montar();
  await act(async () => { expect((await s.current.login('a@example.test', 'Clave-Buena-1')).success).toBe(false); });
  expect(s.current.isAuthenticated).toBe(false);
  await api.get('/api/v1/x');
  expect(llamadas.at(-1)!.sesion).toBeUndefined();
});

test('una sesión caducada se cierra y se explica hasta volver a entrar', async () => {
  const s = montar();
  await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
  const antes = contestar;
  contestar = () => [401, { message: 'Unauthorized' }];
  await act(async () => { await api.get('/api/v1/accounts').catch(() => {}); });
  expect(s.current.isAuthenticated).toBe(false);
  expect(s.current.aviso).toMatch(/caducado/);
  contestar = antes;
  await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
  expect(s.current.aviso).toBeNull();
});

test('cambiar la contraseña envía la actual y renueva la sesión', async () => {
  const s = montar();
  await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
  await act(async () => { expect(await s.current.cambiarClave('Clave-Buena-1', 'Clave-Nueva-2')).toEqual({ success: true }); });
  expect(llamadas[1]).toMatchObject({ ruta: '/users/42', metodo: 'PATCH', cuerpo: { password: 'Clave-Nueva-2', passwordActual: 'Clave-Buena-1' } });
  expect(llamadas[2]).toMatchObject({ ruta: '/auth/login', cuerpo: { password: 'Clave-Nueva-2' } });
  expect(s.current.isAuthenticated).toBe(true);
});

test('si la contraseña actual no vale, la sesión sigue y se dice', async () => {
  const s = montar();
  await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
  contestar = () => [400, { message: 'La contraseña actual no es correcta' }];
  await act(async () => { expect(await s.current.cambiarClave('mal', 'Clave-Nueva-2')).toEqual({ success: false, error: 'La contraseña actual no es correcta' }); });
  expect(s.current.isAuthenticated).toBe(true);
});

test('una petición de fondo durante el cambio no cierra la sesión', async () => {
  const s = montar();
  await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
  const cerradas: boolean[] = [];
  vistas = [];
  const antes = contestar;
  // La petición sale con el token viejo y su 401 llega cuando la clave ya ha cambiado.
  const red = global.fetch;
  let responder401!: () => void;
  global.fetch = jest.fn((url: string, op: any) => url.endsWith('/accounts')
    ? new Promise((si) => { responder401 = () => si({ ok: false, status: 401, text: async () => '{}' }); })
    : red(url, op).then(async (r) => { await new Promise((si) => setTimeout(si, 10)); return r; })) as any;
  void api.get('/api/v1/accounts').catch(() => cerradas.push(true));
  contestar = (l) => {
    if (l.ruta === '/auth/login') responder401();
    return antes(l);
  };
  await act(async () => { expect(await s.current.cambiarClave('Clave-Buena-1', 'Clave-Nueva-2')).toEqual({ success: true }); });
  expect(cerradas).toEqual([true]);
  // Ni un instante: bastaría para que las pestañas saltaran al acceso.
  expect(vistas).not.toContain(false);
  expect(s.current.aviso).toBeNull();
  expect(s.current.isAuthenticated).toBe(true);
});

describe('respuestas que llegan después de salir', () => {
  const retener = (final: string) => {
    const red = global.fetch;
    let soltar!: () => void;
    global.fetch = jest.fn((url: string, op: any) => url.endsWith(final) ? new Promise((si) => { soltar = () => si(red(url, op)); }) : red(url, op)) as any;
    return () => soltar();
  };

  test('cambiar la contraseña no reabre la sesión', async () => {
    const s = montar();
    await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
    const soltar = retener('/users/42');
    let r!: Promise<unknown>;
    act(() => { r = s.current.cambiarClave('Clave-Buena-1', 'Clave-Nueva-2'); });
    act(() => s.current.logout());
    await act(async () => { soltar(); await r; });
    expect(s.current.isAuthenticated).toBe(false);
    expect(llamadas.filter((l) => l.ruta === '/auth/login')).toHaveLength(1);
  });

  test('los datos de otra persona no sustituyen a la actual', async () => {
    const s = montar();
    act(() => s.current.updateUser({ id: '7', name: 'X', email: 'x@example.test' }));
    expect(s.current.isAuthenticated).toBe(false);
    await act(async () => { await s.current.login('i@example.test', 'Clave-Buena-1'); });
    act(() => s.current.updateUser({ id: '7', name: 'X', email: 'x@example.test' }));
    expect(s.current.user?.id).toBe('42');
    act(() => s.current.updateUser({ id: '42', name: 'Iñaki', email: 'i@example.test' }));
    expect(s.current.user?.name).toBe('Iñaki');
  });
});
