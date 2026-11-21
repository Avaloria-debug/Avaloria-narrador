import { test } from 'node:test';
import assert from 'node:assert/strict';
import { probEncuentro, elegirRival, iniciaCombate, buscaProblemas, encuentroDelTurno, rivalDeNpc } from './index.js';
import { crearPartida, narrar, contenido } from '../index.js';
import { cargarAmpliadoNode } from '../contenidoAmpliado.js';
import { crearRng } from '../azar.js';
import cfg from '../../data/config/combate.json' with { type: 'json' };

const amp = await cargarAmpliadoNode({ cargarPendientes: true });
const op = { ampliado: amp, ahora: () => 0 };

test('probabilidad de encuentro según combate.json', () => {
  assert.equal(probEncuentro({ busca: true }), cfg.disparo.busca_problemas);
  assert.equal(probEncuentro({ camino: true, franja: 'noche' }), cfg.disparo.noche_camino);
  assert.equal(probEncuentro({ urbana: true, franja: 'noche', atencion: 1 }), cfg.disparo.noche_ciudad_exhibido);
  assert.equal(probEncuentro({ urbana: true, franja: 'tarde', atencion: 2 }), cfg.disparo.exhibido_dia);
  assert.equal(probEncuentro({ urbana: true, franja: 'tarde', atencion: 0 }), cfg.disparo.base);
});
test('rival por escena y franja (o ninguno)', () => {
  const r = crearRng(1);
  for (let i = 0; i < 50; i++) {
    const id = elegirRival(amp, { escena: 'escena_camino_norte', franja: 'noche', rng: r });
    if (id) { assert.ok(amp.combate.rivales[id].escenas.includes('escena_camino_norte')); assert.ok(amp.combate.rivales[id].franjas.includes('noche')); }
  }
  assert.equal(elegirRival(amp, { escena: 'escena_inexistente', franja: 'noche', rng: r }), null);
});
test('frases que inician combate y que no', () => {
  for (const f of ['le pego a Serel', 'lo empujo', 'saco el cuchillo', 'me defiendo']) assert.ok(iniciaCombate(f), f);
  for (const f of ['le doy la mano', 'golpeo la puerta', 'empujo la puerta']) assert.ok(!iniciaCombate(f), f);
  assert.ok(buscaProblemas('me meto en el callejón')); assert.ok(!buscaProblemas('miro el pan'));
});
test('buscar problemas suele traer un encuentro; sin ampliado nunca', () => {
  let n = 0;
  for (let t = 0; t < 40; t++) {
    const e = crearPartida({ semilla: t });
    const noche = { ...e, reloj: { dia: 1, hora: '22:00' }, jugador: { ...e.jugador, escenaId: 'escena_mercado_circular' } };
    const r = encuentroDelTurno({ amp, contenido, estado: noche, ext: { semillaBase: t, turno: t }, texto: 'me meto en el callejón' });
    if (r.ext.sistema?.id === 'combate') { n++; assert.ok(r.texto.length > 10); }
  }
  assert.ok(n > 20, String(n));
  assert.deepEqual(encuentroDelTurno({ amp: null, contenido, estado: crearPartida({ semilla: 1 }), ext: {} }).texto, '');
});
test('le pego a Serel: combate contra el NPC presente, relación −2; Darío es guardia', async () => {
  const r = await narrar(crearPartida({ semilla: 4 }), { tipo: 'texto', texto: 'le pego a Serel' }, op);
  assert.equal(r.estado.ext.sistema.id, 'combate');
  assert.equal(r.estado.ext.sistema.sub.npcId, 'serel_panadero');
  assert.equal(r.estado.npcs.serel_panadero.relacion, -2);
  assert.ok(r.estado.ext.sistema.sub.opciones.length >= 4);
  assert.equal(rivalDeNpc(contenido.npcs.find((n) => n.id === 'dario_guardia'), amp).arma, amp.combate.rivales.guardia_honesto.arma);
  const sin = await narrar(crearPartida({ semilla: 4 }), { tipo: 'texto', texto: 'le pego a Serel' });
  assert.ok(!sin.estado.ext?.sistema);
});
test('durante el combate: elegir por número avanza la ronda', async () => {
  let r = await narrar(crearPartida({ semilla: 4 }), { tipo: 'texto', texto: 'le pego a Serel' }, op);
  const ronda = r.estado.ext.sistema.sub.ronda;
  r = await narrar(r.estado, { tipo: 'texto', texto: '1' }, op);
  assert.ok(!r.estado.ext.sistema || r.estado.ext.sistema.sub.ronda === ronda + 1);
  assert.ok(!/\{\w+\}/.test(r.texto));
});
