import { api, mensajeDe } from '@/services/api';

const responder = (status: number, cuerpo: unknown = '') =>
  ({ ok: status < 400, status, text: async () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) }) as Response;
const fetchFalso = jest.fn();
const caducar = jest.fn();
let soltar: () => void;
beforeEach(() => {
  fetchFalso.mockReset(); caducar.mockReset();
  global.fetch = fetchFalso as typeof fetch;
  api.setToken('ficha');
  soltar = api.alCaducar(caducar);
});
afterEach(() => { soltar(); jest.useRealTimers(); });

const fallo = (p: Promise<unknown>) => p.then(() => { throw new Error('debía fallar'); }, (e) => e);

test('envía la sesión y el cuerpo', async () => {
  fetchFalso.mockResolvedValue(responder(201, { id: 1 }));
  await expect(api.post('/x', { a: 1 })).resolves.toEqual({ id: 1 });
  const [url, op] = fetchFalso.mock.calls[0];
  expect(url).toMatch(/\/x$/);
  expect(op).toMatchObject({ method: 'POST', body: '{"a":1}', headers: { Authorization: 'Bearer ficha' } });
});

describe.each(['get', 'post', 'patch', 'delete'] as const)('%s', (metodo) => {
  const pedir = () => (metodo === 'get' || metodo === 'delete' ? api[metodo]('/x') : api[metodo]('/x', {}));

  test('dice el motivo que da la API', async () => {
    fetchFalso.mockResolvedValue(responder(400, { message: 'La contraseña actual no es correcta' }));
    expect(mensajeDe(await fallo(pedir()), 'nada')).toBe('La contraseña actual no es correcta');
    fetchFalso.mockResolvedValue(responder(400, { message: ['uno', 'dos'] }));
    expect(mensajeDe(await fallo(pedir()), 'nada')).toBe('uno. dos');
  });

  test('una sesión rechazada se cierra una sola vez', async () => {
    fetchFalso.mockResolvedValue(responder(401, { message: 'Unauthorized' }));
    const errores = await Promise.all([fallo(pedir()), fallo(pedir())]);
    expect(caducar).toHaveBeenCalledTimes(1);
    expect(errores[0].message).toMatch(/sesión ha caducado/);
  });

  test('un corte de red se explica', async () => {
    fetchFalso.mockRejectedValue(new TypeError('Network request failed'));
    const { type, message } = await fallo(pedir());
    expect(type).toBe('NETWORK');
    // Al guardar no se sabe si llegó: repetirlo podría duplicar dinero.
    if (metodo === 'get') expect(message).not.toMatch(/antes de repetir/);
    else expect(message).toMatch(/antes de repetir/);
  });

  test('no espera para siempre', async () => {
    jest.useFakeTimers();
    fetchFalso.mockReturnValue(new Promise(() => {}));
    const p = fallo(pedir());
    jest.advanceTimersByTime(60_000);
    expect((await p).type).toBe('TIMEOUT');
  });
});

test('traduce los motivos que la API da en inglés', async () => {
  fetchFalso.mockResolvedValue(responder(400, { message: 'Insufficient funds on the card.' }));
  expect((await fallo(api.post('/x', {}))).message).toBe('No hay saldo suficiente en la tarjeta.');
});

test('un 401 al entrar no es una sesión caducada', async () => {
  api.setToken(null);
  fetchFalso.mockResolvedValue(responder(401, { message: 'Email o contraseña incorrectos' }));
  expect((await fallo(api.post('/auth/login', {}))).message).toBe('Email o contraseña incorrectos');
  expect(caducar).not.toHaveBeenCalled();
});

test('un 401 de la sesión anterior no cierra la nueva', async () => {
  let contestar!: (r: Response) => void;
  fetchFalso.mockReturnValue(new Promise((si) => { contestar = si; }));
  const p = fallo(api.get('/x'));
  api.setToken('otra');
  contestar(responder(401));
  await p;
  expect(caducar).not.toHaveBeenCalled();
});

test('los fallos del servidor no enseñan detalles internos', async () => {
  fetchFalso.mockResolvedValue(responder(500, '<html>stack</html>'));
  const e = await fallo(api.get('/x'));
  expect(e.type).toBe('SERVER');
  expect(e.message).not.toMatch(/html|stack/);
});

test('borrar admite una respuesta vacía', async () => {
  fetchFalso.mockResolvedValue(responder(200));
  await expect(api.delete('/x')).resolves.toBeNull();
});
