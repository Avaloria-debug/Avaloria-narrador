#!/usr/bin/env node
// Fase 9 (Y9): bots de combate. N combates por rival con 3 políticas (aleatoria, óptima, pacifista). Comprueba: todos
// terminan ≤ rondas_max + 2; sin placeholders; ninguna opción repetida en rondas seguidas; animales sin opciones de
// habla; muertes solo tras quedar grave o ante un rival sin piedad; dinero ≥ 0 tras el desenlace.
// node tools/bots-combate.js [n=2000] → tools/reporte/combate.json (sale con 1 si hay errores)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iniciarCombate, resolverRonda, nivelDe, CFG } from '../narrador/sistemas/combate.js';
import { narrarEventos, aplicarDesenlace } from '../narrador/combate/index.js';
import { crearPartida, contenido } from '../narrador/index.js';
import { cargarAmpliadoNode } from '../narrador/contenidoAmpliado.js';
import { crearRng } from '../narrador/azar.js';

export const POLITICAS = Object.freeze({
  aleatoria: (sub, rng) => Math.floor(rng() * sub.opciones.length),
  optima: (sub) => sub.opciones.map((x, k) => [k, nivelDe(sub.intencion, x.tipo), x.tipo]).filter(([, , t]) => !['entregar', 'rendirse'].includes(t)).sort((a, b) => a[1].localeCompare(b[1]))[0]?.[0] ?? 0,
  pacifista: (sub) => { const i = sub.opciones.findIndex((x) => ['hablar', 'retroceder', 'huir', 'dejar_ir', 'intimidar_animal', 'ofrecer', 'quedarse_quieto'].includes(x.tipo)); return i < 0 ? 0 : i; },
});
const HABLA = ['hablar', 'ofrecer', 'entregar', 'amenazar'];
const PIERDE = new Set(['robado', 'inconsciente', 'muerte', 'huida_fallida']);

export async function correr({ n = 2000, amp = null, narrarCada = 10 } = {}) {
  amp ??= await cargarAmpliadoNode({ cargarPendientes: true });
  const errores = [];
  const tabla = {};
  const base = crearPartida({ semilla: 9 });
  const estado = { ...base, jugador: { ...base.jugador, plata: 4, bronce: 30 }, ext: { semillaBase: 9 } };
  for (const [id, rival] of Object.entries(amp.combate.rivales)) {
    for (const [pol, elegir] of Object.entries(POLITICAS)) {
      const c = {}; const rng = crearRng(`${id}:${pol}`); let rondas = 0;
      for (let s = 0; s < n; s++) {
        let sub = iniciarCombate({ rivalId: id, rival, numero: rival.numero[0], semilla: `${pol}:${s}`, escena: rival.escenas[0], entorno: ['un barril', 'unos cajones'], objeto: 'la bolsa', salida: 'la calle', armaJugador: s % 3 === 0 ? 'el cuchillo' : null, comida: s % 2 === 0, testigos: s % 4 === 0 });
        let prev = null; let r = 0; let fueGrave = false;
        while (!sub.fin) {
          if (sub.opciones.length < 4 || sub.opciones.length > 6) errores.push(`${id}/${pol}#${s}: ${sub.opciones.length} opciones`);
          if (rival.clase === 'animal' && sub.opciones.some((o) => HABLA.includes(o.tipo))) errores.push(`${id}: opción de habla con animal`);
          if (prev && sub.opciones.some((o) => prev.opciones.some((p) => p.texto === o.texto))) errores.push(`${id}/${pol}#${s}: opción repetida en rondas seguidas`);
          if (sub.estadoJugador >= 3) fueGrave = true;
          prev = sub; sub = resolverRonda(sub, elegir(sub, rng)); r++;
          if (s % narrarCada === 0) { const t = narrarEventos(sub, amp, { contenido }); if (/\{\w+\}/.test(t)) errores.push(`${id}: placeholder «${t.slice(0, 60)}»`); }
          if (r > CFG.rondas_max + 2) { errores.push(`${id}/${pol}#${s}: no termina`); break; }
        }
        rondas += r;
        if (sub.fin === 'muerte' && !(fueGrave || (rival.rasgos.piedad ?? 0) === 0)) errores.push(`${id}/${pol}#${s}: muerte sin causa`);
        if (s % narrarCada === 0) {
          const d = aplicarDesenlace({ amp, contenido, estado, sub });
          if (d.estado.jugador.bronce < 0 || d.estado.jugador.plata < 0) errores.push(`${id}: dinero negativo`);
          if (/\{\w+\}/.test(d.texto)) errores.push(`${id}: placeholder en desenlace`);
        }
        c[sub.fin] = (c[sub.fin] ?? 0) + 1;
      }
      const pierde = Object.entries(c).filter(([k]) => PIERDE.has(k)).reduce((a, [, v]) => a + v, 0);
      (tabla[id] ??= {})[pol] = { ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round((v / n) * 1000) / 10])), pierde: Math.round((pierde / n) * 1000) / 10, rondas: Math.round((rondas / n) * 10) / 10 };
    }
  }
  return { n, tabla, errores: [...new Set(errores)] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 2000] = process.argv.slice(2).map(Number);
  const r = await correr({ n });
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'reporte');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'combate.json'), `${JSON.stringify(r, null, 1)}\n`);
  console.log('rival'.padEnd(22), 'aleat.%pierde', 'óptima%pierde', 'pacif.%pierde', 'muerte%(aleat.)');
  for (const [id, p] of Object.entries(r.tabla)) console.log(id.padEnd(22), String(p.aleatoria.pierde).padStart(12), String(p.optima.pierde).padStart(13), String(p.pacifista.pierde).padStart(13), String(p.aleatoria.muerte ?? 0).padStart(10));
  console.log(JSON.stringify({ n: r.n, errores: r.errores.length }));
  r.errores.slice(0, 15).forEach((x) => console.log(x));
  process.exit(r.errores.length ? 1 : 0);
}
