import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tickSalud, turnoDeSalud, conCura, diasCura } from './salud.js';
import { crearPartida, narrar, contenido } from '../index.js';
import { cargarAmpliadoNode } from '../contenidoAmpliado.js';
import { crearRng } from '../azar.js';
import { iniciarCombate, probabilidad } from '../sistemas/combate.js';
import cfg from '../../data/config/combate.json' with { type: 'json' };

const amp = await cargarAmpliadoNode({ cargarPendientes: true });
const op = { ampliado: amp, ahora: () => 0 };
const con = (salud, extra = {}) => { const e = crearPartida({ semilla: 4 }); return { ...e, jugador: { ...e.jugador, plata: 20 }, ext: { semillaBase: 4, salud }, ...extra }; };

test('días de cura según combate.json', () => {
  assert.equal(diasCura('magullado', crearRng(1)), 1);
  const h = diasCura('herido', crearRng(1)); assert.ok(h >= cfg.curacion_dias.herido[0] && h <= cfg.curacion_dias.herido[1]);
});
test('cura por tiempo: herido baja a magullado y después a ileso', () => {
  const e = con({ estado: 'herido', dia: 1 });
  const s = conCura(e.ext.salud, 1, 4);
  const tarde = { ...e, reloj: { dia: s.curaDia, hora: '09:00' } };
  const r = tickSalud({ amp, contenido, antes: e, estado: tarde, ext: { ...e.ext, salud: s } });
  assert.equal(r.ext.salud.estado, 'magullado');
  const r2 = tickSalud({ amp, contenido, antes: tarde, estado: { ...e, reloj: { dia: s.curaDia + 2, hora: '09:00' } }, ext: r.ext });
  assert.equal(r2.ext.salud, null);
  assert.ok(r2.lineas.some((l) => amp.combate.curacion.recuperado.includes(l)));
});
test('al empezar el día se menciona la herida; Naela reacciona', () => {
  const e = con({ estado: 'herido', dia: 1, curaDia: 9 }, { });
  const taberna = { ...e, jugador: { ...e.jugador, escenaId: 'escena_taberna_lareth' } };
  const r = tickSalud({ amp, contenido, antes: { ...taberna, reloj: { dia: 1, hora: '22:00' } }, estado: { ...taberna, reloj: { dia: 2, hora: '09:00' } }, ext: taberna.ext });
  assert.ok(r.lineas.some((l) => amp.combate.estados.jugador.herido.includes(l)));
});
test('curandero en la taberna: cobra y cura un nivel; fuera de ahí no hay', async () => {
  const t = con({ estado: 'grave', dia: 1 });
  const taberna = { ...t, jugador: { ...t.jugador, escenaId: 'escena_taberna_lareth' } };
  const r = await narrar(taberna, { tipo: 'texto', texto: 'busco un curandero' }, op);
  assert.equal(r.estado.ext.salud.estado, 'herido');
  assert.ok(r.estado.jugador.plata < 20);
  const lago = { ...t, jugador: { ...t.jugador, escenaId: 'escena_lago_espejos' } };
  const r2 = turnoDeSalud({ amp, contenido, partida: lago, texto: 'busco un curandero' });
  assert.match(r2.texto, /taberna/);
});
test('medicina adelanta la cura; sin heridas no hay nada que curar', async () => {
  const t = con({ estado: 'herido', dia: 1, curaDia: 6 });
  const r = turnoDeSalud({ amp, contenido, partida: t, texto: 'compro medicina' });
  assert.equal(r.extFocos.salud.curaDia, 4);
  assert.ok(turnoDeSalud({ amp, contenido, partida: con(null), texto: 'me curo' }).texto.length > 0);
});
test('herido/grave empeoran la probabilidad en combate; grave no consigue trabajo', async () => {
  const r = amp.combate.rivales.ladron_callejero;
  const a = iniciarCombate({ rivalId: 'ladron_callejero', rival: r, semilla: 1 });
  const b = iniciarCombate({ rivalId: 'ladron_callejero', rival: r, semilla: 1, estadoJugador: 'grave' });
  for (const o of a.opciones) assert.ok(probabilidad(b, o.tipo) <= probabilidad(a, o.tipo));
  assert.ok(a.opciones.some((o) => probabilidad(b, o.tipo) < probabilidad(a, o.tipo)));
  const g = con({ estado: 'grave', dia: 1, curaDia: 20 });
  const camino = { ...g, jugador: { ...g.jugador, escenaId: 'escena_camino_norte' } };
  const x = await narrar(camino, { tipo: 'texto', texto: 'busco trabajo' }, op);
  assert.ok(!x.estado.ext.sistema);
  assert.match(x.texto, /Curate/);
});
