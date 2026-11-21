import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iniciarCombate, resolverRonda, nivelDe } from './combate.js';
import { rellenar, conArticulo } from './combateOpciones.js';
import t42 from '../../data/contenido/ampliado/t42-combate.json' with { type: 'json' };

const nuevo = (id, s, extra = {}) => iniciarCombate({ rivalId: id, rival: t42.rivales[id], numero: t42.rivales[id].numero[0], semilla: s, entorno: ['un barril', 'un puesto'], objeto: 'la bolsa', salida: 'el callejón', armaJugador: 'el cuchillo', comida: true, ...extra });
function* rondas() {
  for (const id of Object.keys(t42.rivales)) for (let s = 0; s < 25; s++) {
    let sub = nuevo(id, s, { testigos: s % 2 === 0 });
    let prev = null;
    while (!sub.fin) { yield { id, sub, prev }; prev = sub; sub = resolverRonda(sub, (s + sub.ronda) % sub.opciones.length); }
  }
}
test('4–6 opciones, mezcla A/B y C/D, sin placeholders', () => {
  let sinMezcla = 0; let total = 0;
  for (const { sub } of rondas()) {
    total++;
    assert.ok(sub.opciones.length >= 4 && sub.opciones.length <= 6, `${sub.rivalId}: ${sub.opciones.length}`);
    for (const o of sub.opciones) assert.ok(!/\{\w+\}/.test(o.texto), o.texto);
    const n = sub.opciones.map((o) => nivelDe(sub.intencion, o.tipo));
    if (!(n.some((x) => x === 'A' || x === 'B') && n.some((x) => x === 'C' || x === 'D'))) sinMezcla++;
  }
  assert.equal(sinMezcla, 0, `${sinMezcla}/${total}`);
});
test('nunca el mismo conjunto ni la misma frase dos rondas seguidas', () => {
  for (const { sub, prev } of rondas()) {
    if (!prev) continue;
    const a = new Set(prev.opciones.map((o) => o.tipo)); const b = sub.opciones.map((o) => o.tipo);
    assert.ok(!(a.size === b.length && b.every((t) => a.has(t))), sub.rivalId);
    for (const o of sub.opciones) assert.ok(!prev.opciones.some((p) => p.texto === o.texto), o.texto);
  }
});
test('animales sin habla ni dinero; gritar solo con testigos o ciudad de día', () => {
  for (const { sub } of rondas()) {
    const tipos = sub.opciones.map((o) => o.tipo);
    if (sub.rival.clase === 'animal') for (const t of ['hablar', 'ofrecer', 'entregar', 'amenazar']) assert.ok(!tipos.includes(t), `${sub.rivalId} ${t}`);
    else assert.ok(!tipos.includes('intimidar_animal'));
    if (!sub.testigos && !sub.ciudadDia) assert.ok(!tipos.includes('gritar'));
  }
});
test('relleno: artículo y contracciones', () => {
  assert.equal(rellenar('Te metés debajo del brazo de {rival}.', { rival: conArticulo('lobo') }), 'Te metés debajo del brazo del lobo.');
  assert.equal(conArticulo('jauría'), 'la jauría');
});
