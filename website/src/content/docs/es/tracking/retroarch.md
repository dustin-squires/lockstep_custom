---
title: RetroArch
description: Conectar RetroArch a Lockstep, paso a paso (Gen 3 y Gen 4).
sidebar:
  order: 2
---

RetroArch no necesita ningún script: Lockstep lee la memoria del juego a través de sus **comandos de red**.

## 1. Instala el núcleo

En RetroArch: **Menú principal → Actualizador en línea → Descargador de núcleos**, y elige

- **Nintendo - Game Boy Advance (mGBA)** para Rubí, Zafiro, Esmeralda, Rojo Fuego y Verde Hoja,
- **Nintendo - DS (melonDS DS)** para Diamante, Perla, Platino, Oro HeartGold, Plata SoulSilver, Negro, Blanco, Negro 2, Blanco 2 y sus hacks. Ejecútalo en modo DS (opción del núcleo *Console Mode*: DS), no en modo DSi, también con un archivo de juego marcado «NDSi Enhanced».

## 2. Activa los comandos de red

1. **Ajustes → Interfaz de usuario → Mostrar ajustes avanzados**: activado. Sin esto, los comandos de red no salen en el menú.
2. **Ajustes → Red**: baja del todo; debajo de los ajustes de juego en red están **Comandos de red**: activado, y **Puerto de comandos de red**: `55355`.
3. Reinicia RetroArch una vez para que el cambio surta efecto.

:::caution[No es el puerto de juego en red]
Más arriba en el mismo menú hay un **Puerto TCP/UDP de juego en red** (`55435`). Ese sirve para jugar juntos en red y no es el que se usa aquí.
:::

## 3. Carga el juego

**Cargar núcleo** con el núcleo del paso 1 y luego **Cargar contenido** con tu juego.

## 4. Conecta Lockstep

1. En Lockstep abre el run y entra en **Ajustes → Seguimiento automático desde el juego**.
2. Elige **RetroArch** para tu jugador.
3. Introduce la dirección del dispositivo que ejecuta RetroArch: `127.0.0.1` si es el mismo ordenador que Lockstep, o su dirección en tu red local (por ejemplo `192.168.1.30`) o en Tailscale. Puerto `55355`. Lockstep en Docker en el mismo ordenador: `host.docker.internal` en lugar de `127.0.0.1`, que sería el propio contenedor.
4. Pulsa **Probar conexión**. La respuesta indica tu juego, por ejemplo «Rojo Fuego/Verde Hoja (EN)». Funciona ya desde la pantalla de título.
5. **Guardar**. La línea de abajo muestra cuándo se leyó el juego por última vez.

A partir de ahora basta con abrir RetroArch con el juego; Lockstep consulta cada pocos segundos. En un SoulLink, cada jugador hace esto para su propio dispositivo.

:::note[Docker]
Lockstep en Docker llega a RetroArch por UDP. Un dispositivo de tu red local funciona así; si RetroArch corre en el propio host de Docker, introduce la dirección de ese host en tu red local.
:::

Los nombres de los menús pueden variar ligeramente entre versiones e idiomas de RetroArch.
