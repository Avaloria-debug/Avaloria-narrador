import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hechoDeLey, aplicarDesenlace } from './index.js';
import { iniciarCombate, probabilidad, CFG } from '../sistemas/combate.js';
import { crearPartida, narrar, contenido } from '../index.js';
import { cargarAmpliadoNode } from '../contenidoAmpliado.js';

const amp = await cargarAmpliadoNode({ cargarPendientes: true });
test('práctica: sube por combate real y tiene tope', () => {
  const r = amp.combate.rivales.borracho;
  const a = iniciarCombate({ rivalId: 'borracho', rival: r, semilla: 1, practica: 0 });
  const b = iniciarCombate({ rivalId: 'borracho', rival: r, semilla: 1, practica: 1000 });
  const t = a.opciones[0].tipo;
  assert.ok(Math.abs(probabilidad(b, t) - probabilidad(a, t) - CFG.ajustes.practica_max) < 1e-9 || probabilidad(b, t) === 0.95);
  const e = crearPartida({ semilla: 4 });
  const x = aplicarDesenlace({ amp, contenido, estado: { ...e, ext: { practica: 3 } }, sub: { ...a, fin: 'cansado' } });
  assert.equal(x.ext.practica, 4);
});
test('atacar con testigos en la ciudad marca buscado; sin testigos solo el hecho', () => {
  const e = crearPartida({ semilla: 4 });
  const con = hechoDeLey(e, contenido, { verbo: 'atacó', npcId: 'serel_panadero', testigos: true });
  assert.equal(con.ley.buscado.escena_mercado_circular, 1);
  const sin = hechoDeLey(e, contenido, { verbo: 'atacó', testigos: false });
  assert.ok(!sin.ley.buscado); assert.equal(sin.ley.hechos.length, 1);
  const camino = { ...e, jugador: { ...e.jugador, escenaId: 'escena_camino_norte' } };
  assert.ok(!hechoDeLey(camino, contenido, { verbo: 'atacó', testigos: true }).ley.buscado);
});
test('narrar: pegarle a Serel en el mercado deja el gancho de ley', async () => {
  const r = await narrar(crearPartida({ semilla: 4 }), { tipo: 'texto', texto: 'le pego a Serel' }, { ampliado: amp, ahora: () => 0 });
  assert.equal(r.estado.ext.ley.hechos[0].verbo, 'atacó');
});
