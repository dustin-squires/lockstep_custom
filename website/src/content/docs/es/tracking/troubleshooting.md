---
title: Solución de problemas
description: Qué significa la línea de estado del seguimiento automático y qué hacer.
sidebar:
  order: 6
---

La página de ajustes (**Ajustes → Seguimiento automático desde el juego**) muestra una línea de estado por jugador.

| Estado | Qué hacer |
|---|---|
| Sin respuesta de RetroArch | Los comandos de red están desactivados (consulta [RetroArch](../retroarch/)), está puesto el puerto de juego en red en vez de `55355`, la dirección o el puerto son incorrectos o un cortafuegos bloquea UDP 55355. |
| El script del emulador no está conectado | Carga el script en el emulador. La dirección debe ser una IP de tu red local o de Tailscale (no un nombre de dominio). TCP 55356 debe estar abierto y publicado si usas Docker. Con BizHawk: ábrelo con el lanzador y deja abierta la Lua Console. |
| No hay ningún juego en marcha en RetroArch | Carga el juego en el emulador. |
| El seguimiento automático no conoce este juego | Solo se admiten juegos de 3.ª y 4.ª generación y los hacks del [resumen](../overview/). Para GBA en RetroArch, usa el núcleo mGBA. |
| Otro juego distinto al de este run | El juego del emulador no coincide con el run. Abre el run correcto o carga el juego correcto. Otro run consultando al mismo RetroArch también muestra esto; quita la conexión allí. |
| No se encontró el equipo en memoria | Juega hasta tener tu primer Pokémon propio; antes no hay equipo. |

## La medalla no se marca

Las medallas llegan en menos de un minuto, sin necesidad de guardar. En Oro HeartGold y Plata SoulSilver solo se reconocen las ocho medallas de Johto; los gimnasios de Kanto siguen siendo manuales. Con **Medallas: solo como sugerencia**, aparece en su lugar un aviso para marcarla.

## El script no encuentra Lockstep

- La dirección del script es un nombre (como la dirección con la que abres Lockstep en el navegador, a través de Cloudflare): introduce la **dirección IP** del ordenador con Lockstep en la página de ajustes y vuelve a descargar el script.
- Se cargó un archivo antiguo con otro código: el código va en el nombre del archivo (`lockstep-mgba-<CODE>.lua`) y debe coincidir con el de la página de ajustes.
- BizHawk dice «BizHawk was started without Lockstep's settings»: abre BizHawk con `lockstep-bizhawk-start.bat`.

Un script sin conexión espera más tras cada intento, hasta un minuto; el juego corre con normalidad entretanto.

## Algo está en la ruta equivocada

Cámbialo en la pestaña Encuentros como cualquier otra entrada. Aparece un aviso con selector de ruta cuando un lugar tiene varias rutas, la ruta ya está ocupada o anotaste a mano el mismo Pokémon en otra ruta; elige allí la correcta o descártalo.

## Un Pokémon se debilitó y fue revivido

El aviso de muerte desaparece solo en cuanto recupera PS. Un Pokémon solo se marca como muerto cuando confirmas el aviso, salvo que esté activado **Muertes: automáticamente**.

## Un aviso no debería volver a salir

Lockstep recuerda **Descartar**. El mismo aviso solo vuelve cuando algo cambia, por ejemplo si un Pokémon vuelve a caer a 0 PS después de haberlo revivido.

## He cargado una partida anterior

No se borra nada. Los Pokémon que ya no existen en el juego siguen en Lockstep; quítalos a mano si hace falta.

## Desactivarlo

En RetroArch, desmarca **Seguir** o pulsa **Quitar** en la página de ajustes. Los distintos tipos de cambios se desactivan en **Qué se adopta**. Quien ejecuta Lockstep puede apagar el seguimiento automático en toda la instalación con `LOCKSTEP_SYNC=off`.
