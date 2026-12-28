import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import { Bloque, Cargando, Fila, Pagina, Seccion, Vacio } from '@/components/ui';
import { useTasasCambio } from '@/hooks/useTasasCambio';
import { formatear } from '@/lib/moneda';
import React from 'react';

// El peso cubano vale milésimas de dólar: con dos decimales saldría cero.
const enDolares = (n: number) => formatear(n, 'USD', 4);

export default function TasaCambioScreen() {
  const { rates, loading, error, refetch } = useTasasCambio();
  const destacada = rates.find((r) => r.currency === 'EUR') ?? rates[0];
  useBanda('tasacambio', destacada ? { rotulo: `1 ${destacada.currency} vale`, cifra: enDolares(destacada.rate), nota: 'Se actualiza cada 30 segundos' } : null);

  return (
    <Pagina alRefrescar={refetch}>
      {error ? <AvisoCarga motivo={error} onReintentar={refetch} /> : null}
      <Seccion titulo="Cuánto vale en dólares">
        {rates.length > 0 ? (
          <Bloque>
            {rates.map((r, i) => <Fila key={r.currency} primera={i === 0} titulo={r.name} nota={`1 ${r.currency}`} valor={enDolares(r.rate)} />)}
          </Bloque>
        ) : loading ? <Cargando /> : error ? null : <Vacio>No hay tasas de cambio publicadas.</Vacio>}
      </Seccion>
    </Pagina>
  );
}
