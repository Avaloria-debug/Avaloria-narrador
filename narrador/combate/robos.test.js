import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tickRobos, turnoDeRobo, recuperable, DIAS_CADUCA } from './robos.js';
import { aplicarDesenlace } from './index.js';
import { iniciarCombate } from '../sistemas/combate.js';
import { crearPartida, narrar, contenido } from '../index.js';
import { cargarAmpliadoNode } from '../contenidoAmpliado.js';

const amp = await cargarAmpliadoNode({ cargarPendientes: true });
const total = (j) => j.bronce + j.plata * 100;
const robo = (extra = {}) => ({ id: 'r1', rivalId: 'ladron_callejero', nombre: 'ladrón de callejón', escenaBase: 'escena_mercado_circular', monto: 300, objetos: [], dia: 1, hora: '09:00', estado: 'activo', pistas: 0, ...extra });
const partida = (r, extra = {}) => { const e = crearPartida({ semilla: 4 }); return { ...e, jugador: { ...e.jugador, plata: 5, bronce: 0 }, ext: { semillaBase: 4, robos: [r], turno: 1 }, ...extra }; };

test('lo robado se gasta con los días (tope 80 %); caduca a los 30', () => {
  assert.equal(recuperable(robo(), 1), 300);
  assert.equal(recuperable(robo(), 4), 210);
  assert.equal(recuperable(robo(), 20), 60);
  const e = partida(robo());
  const r = tickRobos({ amp, contenido, estado: { ...e, reloj: { dia: 1 + DIAS_CADUCA, hora: '09:00' } }, ext: e.ext });
  assert.equal(r.ext.robos[0].estado, 'caducado');
});
test('pistas en el mercado o con Naela/Sarin; con pistas aparece el ladrón en su escena y franja', () => {
  let pistas = 0; let visto = 0;
  for (let t = 0; t < 60; t++) {
    const e = partida(robo({ pistas: t % 2 }));
    const r = tickRobos({ amp, contenido, estado: e, ext: { ...e.ext, turno: t } });
    if (r.ext.robos[0].pistas > (t % 2)) pistas++;
    if (r.ext.roboEncontrado) visto++;
  }
  assert.ok(pistas > 0 && visto > 0, `${pistas} ${visto}`);
});
test('pagar por información suma pistas y cobra', () => {
  const e = partida(robo());
  const r = turnoDeRobo({ amp, contenido, partida: e, texto: '¿quién me robó?' });
  assert.equal(r.ext.robos[0].pistas, 2); assert.ok(total(r.estado.jugador) < 500);
});
test('frente al ladrón: pagar recupera; denunciar deja gancho de ley; pelear abre combate', async () => {
  const e = { ...partida(robo({ pistas: 1 })), ext: { semillaBase: 4, robos: [robo({ pistas: 1 })], roboEncontrado: 'r1' } };
  const p = turnoDeRobo({ amp, contenido, partida: e, texto: 'le pago' });
  assert.equal(p.ext.robos[0].estado, 'recuperado'); assert.ok(total(p.estado.jugador) > 500);
  const d = turnoDeRobo({ amp, contenido, partida: e, texto: 'lo denuncio' });
  assert.equal(d.ext.robos[0].estado, 'denunciado'); assert.equal(d.ext.ley.denuncias.length, 1);
  const c = await narrar(e, { tipo: 'texto', texto: 'peleo' }, { ampliado: amp, ahora: () => 0 });
  assert.equal(c.estado.ext.sistema.id, 'combate'); assert.equal(c.estado.ext.sistema.sub.roboId, 'r1');
});
test('ganarle al ladrón devuelve lo que queda', () => {
  const e = partida(robo());
  const sub = { ...iniciarCombate({ rivalId: 'ladron_callejero', rival: amp.combate.rivales.ladron_callejero, semilla: 1, escena: 'escena_mercado_circular' }), fin: 'victoria', roboId: 'r1' };
  const r = aplicarDesenlace({ amp, contenido, estado: e, sub });
  assert.equal(total(r.estado.jugador), 800); assert.equal(r.ext.robos[0].estado, 'recuperado');
});
