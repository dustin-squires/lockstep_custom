---
title: Overlay para stream
description: Muestra el run en directo en OBS, para uno a tres jugadores.
sidebar:
  order: 8
---

Lockstep puede mostrar un run en directo en stream: el **equipo**, el **cementerio** con un contador de muertes por jugador, las **medallas** con el próximo combate, los **contadores** y el par **Run / Récord**. Cada elemento va en su propia tarjeta verde sobre una página transparente, así que se lee bien sobre cualquier vídeo del juego.

## Cómo configurarlo

1. Abre el run y entra en **Ajustes → Overlay para stream**.
2. Pulsa **Crear enlace del overlay**. El enlace solo *muestra* el run y funciona sin iniciar sesión; nadie puede editar nada con él. **Crear un enlace nuevo** lo sustituye y el anterior deja de funcionar al instante.
3. Elige los elementos, los jugadores, la disposición (en fila o apilados), el tamaño y el idioma. La vista previa muestra exactamente lo que verá el enlace.
4. En OBS, añade una fuente de **Navegador** y pega el enlace como URL.

**Una fuente por elemento** funciona mejor en la mayoría de diseños: crea un enlace por elemento y colócalos con libertad, por ejemplo las medallas en el centro y el contador de muertes de cada jugador junto a su cámara. También sirve una sola fuente con todos los elementos.

**Run y récord** son dos números que escribes en esa misma página; si los dejas vacíos, se ocultan.

## Paso a paso en OBS

1. En OBS, selecciona tu escena y pulsa **+** en *Fuentes*, luego **Navegador**.
2. Ponle nombre, por ejemplo «Medallas Lockstep», y pulsa **Aceptar**.
3. Pega el enlace del overlay en **URL**. Configura **Ancho** y **Alto**: la escena entera (1920 × 1080) si usas una fuente con todo, o el tamaño aproximado del elemento para uno solo.
4. Deja desactivada la opción «Usar velocidad de fotogramas personalizada» y marca **Actualizar el navegador cuando la escena se active** si cambias de escena a menudo.
5. Pulsa **Aceptar** y arrastra o redimensiona la fuente en la vista previa.

## Diseños de ejemplo

**Dos jugadores, lado a lado** (dos pantallas de juego, dos cámaras):

| Elemento | Ajustes del enlace | Ubicación |
|---|---|---|
| Equipo | elemento *Equipo*, disposición *Apilados* | una columna entre las dos pantallas de juego; las parejas quedan alineadas |
| Medallas y próximo combate | elemento *Medallas y próximo combate* | centrado bajo las pantallas de juego |
| Cementerio | elemento *Cementerio*, solo jugador 1 (y un segundo para jugador 2) | cada uno junto a la cámara de su jugador |
| Run y récord | elemento *Run y récord*, disposición *Apilados* | entre las cámaras |

**Solo:** una fuente con *Equipo* (en fila) sobre el juego, y otra con *Medallas y próximo combate* y *Contadores* debajo.

**Tres jugadores:** el equipo apilado en tres columnas queda mejor junto a las pantallas de juego, y los cementerios por jugador al lado de cada cámara.

## Conviene saber

- El overlay se actualiza solo en cuanto alguien cambia algo en el run.
- Si Lockstep funciona en casa detrás de una página de inicio de sesión, apunta OBS a su dirección de tu red local (por ejemplo `http://192.168.1.20:3000/overlay/...`): OBS no puede iniciar sesión.
- La dirección puede escribirse a mano: `?w=team,badges&layout=column&p=1,2&scale=150&lang=en`. Todos los parámetros se explican en la [documentación del overlay](https://github.com/smiei/lockstep/blob/master/docs/overlay.md).
