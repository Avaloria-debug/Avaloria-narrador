#!/usr/bin/env node
// Fase 9 (Y1): verifica t42-combate.json contra data/config/combate.json y el contenido.
// node tools/verificar-combate.mjs → 0 si no hay errores.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => JSON.parse(fs.readFileSync(path.join(RAIZ, r), 'utf8'));
export const DESENLACES = Object.freeze(['robado', 'herido', 'inconsciente', 'despertar', 'victoria', 'huida_exitosa', 'huida_fallida', 'negociado', 'muerte']);

export function verificarCombate(t42, cfg, contenido) {
  const errores = [];
  const E = (m) => errores.push(m);
  const escenas = new Set(contenido.escenas.map((e) => e.id));
  const tiposUsados = new Set(Object.values(cfg.efectividad).flatMap((n) => Object.values(n).flat()));
  for (const [id, r] of Object.entries(t42.rivales ?? {})) {
    if (!Array.isArray(r.aparicion) || r.aparicion.length < 2) E(`rival ${id}: aparicion < 2`);
    const ints = Object.keys(r.intenciones ?? {});
    if (ints.length < 3) E(`rival ${id}: intenciones < 3`);
    for (const k of ints) if (!cfg.efectividad[k]) E(`rival ${id}: intención ${k} sin efectividad`);
    for (const e of r.escenas ?? []) if (!escenas.has(e)) E(`rival ${id}: escena inválida ${e}`);
    if (r.npc && !contenido.npcs.some((n) => n.id === r.npc)) E(`rival ${id}: npc inválido ${r.npc}`);
    if (r.clase === 'animal' && (r.dialogo ?? []).length) E(`rival ${id}: animal con diálogo`);
    if (!(r.arma in cfg.daño)) E(`rival ${id}: arma sin daño ${r.arma}`);
    for (const k of ['huye', 'muere']) // rinde es opcional (la víbora no se rinde)
     if (!(r[k] ?? []).length) E(`rival ${id}: falta ${k}`);
  }
  for (const t of tiposUsados) if (!((t42.opciones ?? {})[t]?.length >= 2)) E(`opción ${t}: < 2 variantes en t42`);
  for (const d of DESENLACES) if (!(t42.desenlaces?.[d] ?? []).length) E(`desenlace ${d}: falta`);
  return errores;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const e = verificarCombate(leer('data/contenido/ampliado/t42-combate.json'), leer('data/config/combate.json'), leer('data/contenido/contenido-v3.json'));
  console.log(`combate: ${e.length} errores`);
  e.slice(0, 20).forEach((x) => console.log('ERROR ' + x));
  process.exit(e.length ? 1 : 0);
}
