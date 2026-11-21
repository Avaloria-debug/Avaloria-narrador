import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verificarCombate } from './verificar-combate.mjs';

const leer = (r) => JSON.parse(fs.readFileSync(new URL(`../${r}`, import.meta.url), 'utf8'));
const t42 = leer('data/contenido/ampliado/t42-combate.json'); const cfg = leer('data/config/combate.json'); const c = leer('data/contenido/contenido-v3.json');

test('t42 y combate.json coherentes', () => assert.deepEqual(verificarCombate(t42, cfg, c), []));
test('prueba negativa: detecta errores', () => {
  const m = structuredClone(t42);
  const [id] = Object.keys(m.rivales);
  m.rivales[id].aparicion = ['x']; m.rivales[id].intenciones.inventada = ['x']; m.rivales[id].escenas.push('escena_falsa');
  m.rivales.perro_callejero.dialogo = ['«guau»']; delete m.opciones.esquivar; delete m.desenlaces.muerte;
  const e = verificarCombate(m, cfg, c).join('\n');
  for (const s of ['aparicion < 2', 'inventada', 'escena_falsa', 'animal con diálogo', 'opción esquivar', 'desenlace muerte']) assert.ok(e.includes(s), s);
});
