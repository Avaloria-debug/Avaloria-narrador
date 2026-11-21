import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iniciarCombate, resolverRonda, nivelDe, probabilidad, opcionElegida, CFG } from './combate.js';
import t42 from '../../data/contenido/ampliado/t42-combate.json' with { type: 'json' };
import { crearRng } from '../azar.js';

const PIERDE = new Set(['robado', 'inconsciente', 'muerte', 'huida_fallida']);
const nuevo = (rivalId, s, extra = {}) => iniciarCombate({ rivalId, rival: t42.rivales[rivalId], numero: t42.rivales[rivalId].numero[0], semilla: s, entorno: ['un barril'], objeto: 'la bolsa', salida: 'el callejón', ...extra });
function simular(rivalId, politica, n) {
  const c = {}; const prng = crearRng(11);
  for (let s = 0; s < n; s++) {
    let sub = nuevo(rivalId, s);
    while (!sub.fin) {
      const o = sub.opciones;
      const i = politica === 'aleatoria' ? Math.floor(prng() * o.length)
        : o.map((x, k) => [k, nivelDe(sub.intencion, x.tipo), x.tipo]).filter(([, , t]) => !['entregar', 'rendirse'].includes(t)).sort((a, b) => a[1].localeCompare(b[1]))[0][0];
      sub = resolverRonda(sub, i);
      assert.ok(sub.ronda <= CFG.rondas_max);
    }
    c[sub.fin] = (c[sub.fin] ?? 0) + 1;
  }
  return c;
}
const perdidas = (c) => Object.entries(c).filter(([k]) => PIERDE.has(k)).reduce((s, [, v]) => s + v, 0);

test('neutral: 10 000 combates aleatorios contra un ladrón armado → el jugador pierde la mayoría', () => {
  const c = simular('ladron_callejero', 'aleatoria', 10000);
  assert.ok(perdidas(c) > 5000, JSON.stringify(c));
});
test('neutral: política óptima (siempre la mejor) → gana o evita la mayoría', () => {
  const c = simular('ladron_callejero', 'optima', 10000);
  assert.ok(perdidas(c) < 5000, JSON.stringify(c));
});
test('la probabilidad no depende del historial de resultados', () => {
  const a = nuevo('ladron_callejero', 1);
  const b = { ...a, historialOpciones: Array.from({ length: 10 }, () => ({ tipo: 'golpear', ok: false })) };
  for (const o of a.opciones) assert.equal(probabilidad(a, o.tipo), probabilidad(b, o.tipo));
});
test('determinista con semilla; elegir por número o texto', () => {
  const a = nuevo('lobo', 5); const b = nuevo('lobo', 5);
  assert.deepEqual(a, b);
  assert.equal(opcionElegida(a, { texto: '2' }), 1);
  assert.equal(opcionElegida(a, { texto: a.opciones[0].texto }), 0);
  assert.equal(opcionElegida(a, { texto: 'bailo' }), -1);
  assert.deepEqual(resolverRonda(a, 0), resolverRonda(b, 0));
});
test('todo combate termina (todos los rivales)', () => {
  for (const id of Object.keys(t42.rivales)) {
    for (let s = 0; s < 30; s++) { let sub = nuevo(id, s); let r = 0; while (!sub.fin) { sub = resolverRonda(sub, s % sub.opciones.length); r++; } assert.ok(r <= CFG.rondas_max, id); }
  }
});
