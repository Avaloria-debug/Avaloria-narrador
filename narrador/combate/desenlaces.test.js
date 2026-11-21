import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicarDesenlace, cronicaFinal } from './index.js';
import { iniciarCombate } from '../sistemas/combate.js';
import { crearPartida, narrar, contenido } from '../index.js';
import { cargarAmpliadoNode } from '../contenidoAmpliado.js';
import { crearRng } from '../azar.js';

const amp = await cargarAmpliadoNode({ cargarPendientes: true });
const base = () => { const e = crearPartida({ semilla: 4 }); return { ...e, jugador: { ...e.jugador, plata: 3, bronce: 50 }, ext: { semillaBase: 4 } }; };
const sub = (rivalId, fin, extra = {}) => ({ ...iniciarCombate({ rivalId, rival: amp.combate.rivales[rivalId], semilla: 1, escena: 'escena_mercado_circular' }), fin, ...extra });
const total = (j) => j.bronce + j.plata * 100;

test('robado: pierde dinero y queda un robo con ladrón identificable', () => {
  const r = aplicarDesenlace({ amp, contenido, estado: base(), sub: sub('ladron_callejero', 'robado') });
  assert.ok(total(r.estado.jugador) < 350);
  assert.equal(r.ext.robos.length, 1);
  assert.equal(r.ext.robos[0].rivalId, 'ladron_callejero'); assert.equal(r.ext.robos[0].escenaBase, 'escena_mercado_circular');
});
test('inconsciente: avanza el reloj, despierta, robado si codicia ≥ 2, queda grave', () => {
  const e = base();
  const r = aplicarDesenlace({ amp, contenido, estado: e, sub: sub('bandido_camino', 'inconsciente', { estadoJugador: 4 }) });
  assert.ok(r.estado.reloj.hora !== e.reloj.hora || r.estado.reloj.dia > e.reloj.dia);
  assert.equal(r.ext.salud.estado, 'grave');
  if ((amp.combate.rivales.bandido_camino.rasgos.codicia ?? 0) >= 2) assert.ok(r.ext.robos?.length === 1);
  assert.ok(r.texto.length > 10 && !/\{\w+\}/.test(r.texto));
});
test('herido persiste; huida exitosa cambia de escena; negociado paga parte', () => {
  const h = aplicarDesenlace({ amp, contenido, estado: base(), sub: sub('borracho', 'victoria', { estadoJugador: 2 }) });
  assert.equal(h.ext.salud.estado, 'herido');
  const f = aplicarDesenlace({ amp, contenido, estado: base(), sub: sub('lobo', 'huida_exitosa') });
  assert.notEqual(f.estado.jugador.escenaId, 'escena_mercado_circular');
  const n = aplicarDesenlace({ amp, contenido, estado: base(), sub: sub('maton_cobrador', 'negociado') });
  assert.ok(total(n.estado.jugador) < 350 && total(n.estado.jugador) > 0);
});
test('NPC muerto: permanente, fuera de escena, deja hecho', async () => {
  const e = base();
  const r = aplicarDesenlace({ amp, contenido, estado: e, sub: sub('borracho', 'victoria', { rivalMuerto: true, npcId: 'serel_panadero', rival: { ...sub('borracho').rival, nombre: 'Serel', propio: true } }) });
  assert.deepEqual(r.ext.npcsMuertos, ['serel_panadero']);
  assert.ok(r.ext.hechosSistema['mato:serel_panadero']);
  const sig = await narrar({ ...e, ext: { ...e.ext, npcsMuertos: ['serel_panadero'] } }, { tipo: 'texto', texto: 'hola serel' }, { ampliado: amp, ahora: () => 0 });
  assert.ok(!/«[^»]*»,? (dice|gruñe) Serel/.test(sig.texto), sig.texto);
});
test('muerte: crónica final y partida cerrada salvo «nueva partida»', async () => {
  const e = base();
  const r = aplicarDesenlace({ amp, contenido, estado: e, sub: sub('oso', 'muerte', { estadoJugador: 5 }) });
  assert.ok(r.ext.muerto);
  for (const k of ['inicio', 'cierre']) assert.ok(amp.combate.cronica[k].some((l) => r.texto.includes(l.replace(/\{\w+\}/g, '').slice(0, 10))));
  assert.ok(!/\{\w+\}/.test(r.texto));
  const muerta = { ...e, ext: { ...e.ext, muerto: r.ext.muerto } };
  for (const f of ['miro alrededor', 'le pego a Serel', 'compro pan']) {
    const x = await narrar(muerta, { tipo: 'texto', texto: f }, { ampliado: amp, ahora: () => 0 });
    assert.deepEqual(x.estado.ext.muerto, muerta.ext.muerto); assert.equal(x.estado.reloj.hora, muerta.reloj.hora); assert.match(x.texto, /nueva partida/);
  }
  const nueva = await narrar(muerta, { tipo: 'texto', texto: 'nueva partida' }, { ampliado: amp });
  assert.ok(!nueva.estado.ext?.muerto); assert.equal(nueva.estado.reloj.dia, 1);
});
test('crónica: días, lugar y causa', () => {
  const t = cronicaFinal({ amp, contenido, estado: { ...base(), reloj: { dia: 12, hora: '10:00' } }, lugar: 'Lago de los Espejos', causa: 'a manos del oso pardo', rng: crearRng(2) });
  assert.match(t, /12/); assert.match(t, /Lago de los Espejos/);
});
