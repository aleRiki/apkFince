import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const raiz = join(__dirname, '..');
const fuentes = ['app', 'components', 'constants', 'contexts', 'hooks', 'lib', 'services', 'i18n'].flatMap((d) =>
  (readdirSync(join(raiz, d), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f)));
const leer = (f: string) => readFileSync(join(raiz, f), 'utf8');

test('nada se escribe en el registro del dispositivo', () => {
  expect(fuentes.length).toBeGreaterThan(40);
  expect(fuentes.filter((f) => /\bconsole\s*(\?\.|[.[])/.test(leer(f)))).toEqual([]);
});

test('ningún formulario lee importes con parseFloat, que ignora lo que va tras la coma', () => {
  // Solo se admite para números que ya vienen de la API: esos llegan como propiedad (`tx.amount`), no como variable suelta.
  const dudosos = fuentes.flatMap((f) => leer(f).split('\n').filter((l) => /(parseFloat|Number\.parseFloat)\((?!rawBalance)(\w+|new\w+\.\w+)\)/.test(l)).map((l) => `${f}: ${l.trim()}`));
  expect(dudosos).toEqual([]);
});
