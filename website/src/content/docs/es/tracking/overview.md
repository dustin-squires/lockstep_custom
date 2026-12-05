---
title: Seguimiento automático desde el juego
description: Lockstep lee el juego en tu emulador y rellena el run por sí solo.
sidebar:
  order: 1
---

En un Lockstep autoalojado, la app puede leer el juego que ejecutas en **RetroArch**, **mGBA**, **BizHawk** o **DeSmuME** y anotar por sí sola lo que ocurre: capturas, evoluciones, motes, el equipo, medallas y, si quieres, muertes. Qué anota sola y qué solo sugiere lo eliges por run.

Para el equipo lee además los **datos de combate** de cada Pokémon (movimientos, objeto equipado, naturaleza, habilidad, IV y EV, Gen 3–5), que usa la exportación a la calculadora de daño de la pestaña Equipo.

## Juegos

- **Generación 3:** Rubí, Zafiro, Esmeralda, Rojo Fuego, Verde Hoja.
- **Generación 4:** Diamante, Perla, Platino, Oro HeartGold, Plata SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver.
- **Generación 5** (comprobada con Blanco en RetroArch; Negro 2, Blanco 2 y los hacks aún no): Negro, Blanco, Negro 2, Blanco 2, Blaze Black, Volt White, Blaze Black 2 / Volt White 2 Redux.

Sirve cualquier edición occidental: Lockstep localiza el equipo por sus sumas de comprobación en lugar de direcciones fijas.

:::note[Probado con juegos reales]
Rojo Fuego (inglés), Esmeralda, Oro HeartGold (también con randomizer) y Platino (alemán), mediante RetroArch, mGBA y BizHawk. Los demás juegos comparten la misma técnica, pero aún no se han jugado enteros; esto se aplica sobre todo a las medallas de Rubí, Zafiro y Esmeralda, a Diamante/Perla y a los hacks. Si algo falla, por favor [abre un issue](https://github.com/smiei/lockstep/issues).
:::

## Cómo configurarlo

Elige la página de tu emulador; cada una lleva unos cinco minutos:

- [RetroArch](../retroarch/): Gen 3 a 5, sin script.
- [mGBA](../mgba/): Gen 3, con el script Lua.
- [BizHawk](../bizhawk/): Gen 3 a 5, con el script Lua.
- [DeSmuME](../desmume/): Gen 4 y 5 en Windows, con el script Lua y LuaSocket (experimental).

Si algo no funciona: [Solución de problemas](../troubleshooting/).

## Con amigos por internet

Lockstep y los emuladores tienen que alcanzarse directamente: RetroArch por el puerto UDP **55355** y los scripts Lua por el puerto TCP **55356**. Solo se permiten direcciones de este ordenador, de la red local y de **Tailscale**.

Si no jugáis en la misma red local, [Tailscale](https://tailscale.com/) es el camino fácil: cada jugador se une a tu tailnet y luego introduces su dirección de Tailscale (`100.x.x.x`), o su script recibe la dirección de Tailscale del ordenador con Lockstep. Acceder por Cloudflare u otro dominio no basta: reenvía la página web, no esos puertos.

## Qué se adopta

En **Ajustes → Seguimiento automático desde el juego** eliges, para todo el run, qué ocurre con cada tipo de cambio:

| | Automáticamente | Solo como sugerencia | Nada |
|---|---|---|---|
| **Capturas, evoluciones y motes** (por defecto: automáticamente) | se anotan | una nueva captura aparece como aviso con su ruta preseleccionada; las evoluciones y motes de los Pokémon ya anotados siguen al juego | nada |
| **Medallas** (por defecto: automáticamente) | el combate se marca en la Aventura | un aviso para marcarlo | nada |
| **Muertes** (por defecto: solo como sugerencia) | el vínculo muere al instante | un aviso con un campo para la causa de la muerte | nada |

Anotar muertes automáticamente es posible, pero entonces un Pokémon con 0 PS cuenta como muerto al momento, incluso si lo revives después o cargas una partida anterior.

## Qué ocurre

- Una **captura** cuyo lugar encaja con una única ruta libre se anota sola. Si un lugar tiene varias rutas o la ruta ya está ocupada, un aviso sobre las páginas del run pregunta en qué ruta fue. En un juego aleatorizado pasa más a menudo, porque la especie ya no dice a cuál de las entradas del lugar corresponde.
- Tu **primer Pokémon** va a la ruta del inicial; los legendarios errantes, regalos, fósiles y huevos de regalo van a su propio lugar estático.
- Las **evoluciones** siguen al juego, y los **motes** también, salvo que hayas escrito uno tú mismo en Lockstep.
- Una **medalla** marca su combate en la Aventura, sin necesidad de guardar antes. En la 3.ª generación, los combates ganados contra **rivales, villanos y la Liga** también se marcan solos (siguen el ajuste de *Medallas*).
- Un **combate en curso** aparece en [Combate y captura](../../app/battle/): especie, nivel, PS y estado del rival, listo para usar con un clic.
- Un Pokémon con **0 PS** genera un aviso: *Marcar como muerto* (con causa opcional) o *Descartar*.
- Lo que **depositas en el PC** sale del equipo en Lockstep; lo que sacas entra en él. En un **SoulLink**, el equipo compartido sigue a los juegos en cuanto todos los jugadores conectados llevan los mismos vínculos en su equipo.
- Un **aviso descartado** queda descartado. Una muerte solo vuelve a avisarse si el Pokémon recuperó PS entretanto.
- Nunca se borra nada, ni siquiera al cargar una partida anterior.

**Activarlo a mitad de un run:** lo que anotaste a mano antes se empareja con los Pokémon del juego en vez de duplicarse, y tus motes se conservan. Si tienes un Pokémon en una ruta distinta a la que indica el juego, aparece un aviso en lugar de una segunda entrada.

Sigue siendo manual: encuentros huidos y derrotados, en 4.ª generación los rivales, villanos y la Liga, y en Oro HeartGold/Plata SoulSilver los ocho gimnasios de Kanto.

Más detalles y la variable de entorno para desactivarlo están en la [documentación de seguimiento automático](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md).
