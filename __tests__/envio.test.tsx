import { act, renderHook } from '@testing-library/react-native';
import { useEnvio } from '@/hooks/useEnvio';
import { ApiError } from '@/services/api';

const avisos: string[] = [];
beforeEach(() => { avisos.length = 0; (global as any).alert = (m: string) => avisos.push(m); });

test('dos pulsaciones seguidas, sin tiempo a dibujar el botón, envían una vez', async () => {
  const { result } = renderHook(() => useEnvio());
  const accion = jest.fn(async () => {});
  await act(async () => {
    const { enviar } = result.current;
    await Promise.all([enviar(accion), enviar(accion)]);
  });
  expect(accion).toHaveBeenCalledTimes(1);
  // Terminado el primero, se puede volver a enviar.
  await act(async () => { await result.current.enviar(accion); });
  expect(accion).toHaveBeenCalledTimes(2);
});

test('un fallo se cuenta con su motivo y deja reintentar', async () => {
  const { result } = renderHook(() => useEnvio());
  await act(async () => { await result.current.enviar(async () => { throw new ApiError('No hay saldo', 'CLIENT', 400); }); });
  await act(async () => { await result.current.enviar(async () => { throw new TypeError('x is undefined'); }); });
  expect(avisos).toEqual(['No hay saldo', 'No se pudo guardar. Inténtalo de nuevo.']);
  expect(result.current.enviando).toBe(false);
});
