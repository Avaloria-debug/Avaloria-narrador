import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correr } from './bots-combate.js';

test('bots de combate (corto): sin errores y con tabla por rival', async () => {
  const r = await correr({ n: 20, narrarCada: 2 });
  assert.deepEqual(r.errores, []);
  assert.ok(Object.keys(r.tabla).length >= 30);
});
