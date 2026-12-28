import { mensajeDe } from '@/services/api';
import { useRef, useState } from 'react';

/**
 * Envío que no se puede lanzar dos veces: una doble pulsación crearía dos movimientos.
 * El candado es un ref porque el estado no cambia hasta el siguiente dibujado.
 */
export function useEnvio() {
  const ocupado = useRef(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (accion: () => Promise<unknown>) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      await accion();
    } catch (error) {
      alert(mensajeDe(error, 'No se pudo guardar. Inténtalo de nuevo.'));
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  };

  return { enviando, enviar };
}
