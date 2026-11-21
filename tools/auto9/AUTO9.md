# AUTO9 — Combate realista y neutral (Claude Code, Opus 5.5, esfuerzo medio)

Orden: trabajá todo solo y decidí solo. No preguntes, no saludes. Sin mensajes intermedios: solo herramientas. Único texto al usuario: el cierre (Y10, máx. 8 líneas).

## Rama
- `git fetch --all`; rama remota más reciente (esperado `claude/quirky-keller-fn77dr`). Si la sesión solo permite otra, usar esa y anotarlo. No tocar main, no mergear, sin push forzado.

## Economía de tokens
- Leer solo: CLAUDE.md, docs/pasos9/Y0.md, PLAN.json y el Yn en curso. Código por grep o Read con rango; salidas `| tail -20`. JSON: solo `nota` y claves (`node -e`).
- Archivos nuevos completos; existentes por Edit. Documentación: solo LOG.md, SUPUESTOS-v3.md (1 línea) e INFORME-AUTO9.md.

## Bucle
1. Paso = primero `pendiente` con dependencias `hecho`. Ninguno → Y10.
2. Implementar según Y0 + Yn. Compuerta de Y0. Falla → 3 vueltas leyendo solo el error → revertir y `bloqueado`; dependientes `omitido`.
3. Pasa → `hecho`, commit de 1 línea, 1 línea en tools/auto9/LOG.md.

## Autorrevisión (cada 2 pasos hechos y al cierre)
- Todas las compuertas + regresión + bots + barrido. Buscar: imports rotos, TODO, console.log, combates que no terminan, opciones repetidas en rondas seguidas, placeholders sin resolver, sesgo a favor del jugador, estados imposibles (muerto que sigue jugando), dinero negativo.
- Arreglar (máx. 3 vueltas, commit `fix: ...`) o revertir. 1 línea en LOG.

## Decisiones
- Ambigüedad → lo más simple, 1 línea en SUPUESTOS. Sin dependencias npm. Textos nuevos `prov`. Verde solo si corriste el comando.
- Canon: mundo neutral. Ni código ni azar ni IA favorecen al jugador: sin dificultad adaptativa, sin rescates oportunos, sin «última oportunidad» regalada. La guardia llega solo si es lógico (cerca, de día, con gritos, testigos).
