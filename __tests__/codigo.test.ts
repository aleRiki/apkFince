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

test('no queda ningún color del tema anterior ni texto sin la tipografía propia', () => {
  const viejos = /#(0EA5A4|0D8F8E|10B981|059669|0F172A|1E293B|94A3B8|64748B|6366F1|8B5CF6|F59E0B|EF4444|3B82F6|334155|F97316|0A1A1A)|rgba\(\s*(14|148|16|239|51|30|56|99|15)\s*,/i;
  expect(fuentes.filter((f) => viejos.test(leer(f)))).toEqual([]);
  const importa = /import\s*\{[^}]*\b(Text|TextInput|Modal)\b[^}]*\}\s*from 'react-native'/;
  expect(fuentes.filter((f) => importa.test(leer(f)) && !/(Texto|Hoja)\.tsx$/.test(f))).toEqual([]);
});
