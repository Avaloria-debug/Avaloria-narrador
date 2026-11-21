# INFORME AUTO9 — combate realista y neutral
Rama `claude/quirky-keller-fn77dr`. Todos los pasos Y1–Y10 están hechos; ninguno quedó bloqueado.

Compuertas en verde:
- `npm test` pasa 2159/0.
- Comprensión 99,9 %, 999 casos y 0 falsos positivos. Las categorías combate y economía están al 100 %.
- verificar partes, focos, producción y combate con 0 errores. Barrido sin hallazgos.
- Bots sin errores: juego (6000 turnos, 16 muertes legítimas), economía, combate (30 rivales × 3 políticas × 2000) y humo.

Por paso:
- **Y1. Carga y verificación:** t42 y `combate.json` cargados (`amp.combate`) y `tools/verificar-combate.mjs` con prueba negativa. La víbora no tiene `rinde`; lo tomé como opcional.
- **Y2. Motor:** `narrador/sistemas/combate.js`. La probabilidad sale de la efectividad (A–D) más los ajustes, y nunca del historial de resultados. Test de 10 000 combates contra el ladrón: con política aleatoria el jugador pierde la mayoría y con la óptima gana o evita.
- **Y3. Opciones:** 4–6 por ronda, con al menos una A/B y una C/D, sin repetir conjunto ni frase. Los animales no tienen opciones de habla. En la página, el combate deja solo botones. El texto libre cuenta como quedarse quieto, salvo una palabra clara («huyo», «grito»).
- **Y4. Encuentros:** por escena, franja, `atencion_ladrones` y «buscar problemas». Hay rivales que nacen de hechos: matón por deuda, duelista por insulto, guardia si estás buscado. También se puede pelear con un NPC presente («le pego a Serel»).
- **Y5. Desenlaces:** robado, inconsciente, herido, negociado y huida. Los NPC muertos son permanentes. La muerte cierra la partida con la crónica final y solo acepta «nueva partida».
- **Y6. Salud:** ileso → magullado → herido → grave. Cura por tiempo, descanso, medicina o curandero. Afecta al combate y a los trabajos, y Naela y Oren reaccionan.
- **Y7. Robos:** pistas, información pagada y el ladrón en su escena (hablar, pagar, amenazar, denunciar o pelear). El botín se gasta con los días y el robo caduca a los 30.
- **Y8. Práctica y ley:** práctica por combate real. Ganchos de ley en `ext.ley`: hechos, `buscado` por escena y denuncias.
- **Y9. Bots y corpus:** bots de combate y +40 frases al corpus.

Equilibrio (% de combates perdidos con política aleatoria / óptima / pacifista; detalle en `tools/reporte/combate.json`):
- Ladrón: 65 / 30 / 56. Borracho: 63 / 11 / 51. Bandido: 70 / 34 / 58.
- Mercenario: 93 / 61 / 89. Oso: 93 / 62 / 90. Manada de lobos: 90 / 67 / 81.
- Perro: 10 / 0 / 5. Lobo: 13 / 2 / 8. Carterista: 84 / 74 / 88 (casi siempre se escapa con la bolsa).
- Ganso: 0 / 0 / 0 (sus picotazos no pasan de magullado).
- Muerte con política aleatoria: mercenario 27 %, manada de lobos 29 %, oso 23 %.

A APROBAR:
- t42, `data/config/combate.json` y los textos `prov`: `TEXTOS_COMBATE`, `TEXTOS_CRONICA`, `TEXTOS_SALUD`, `TEXTOS_ROBO` y `TEXTO_DUDA`.
- Esquema del registro: no agregué campos. Para registrar muerte y combate harían falta, por ejemplo, `combate {rival, fin, rondas}` y `muerte {dia, escena, causa}`.

Sin ampliado, la salida es idéntica a la de antes.

Sin verificar: navegador (fila de botones de combate, input desactivado), Groq real e IA local.
