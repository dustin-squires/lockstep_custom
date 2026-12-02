---
title: Preguntas frecuentes
description: Respuestas breves a las dudas más habituales.
sidebar:
  order: 2
---

## ¿Cuesta dinero Lockstep?

No. Es gratuito, de código abierto bajo licencia GNU AGPL v3 y un proyecto de fans sin ánimo de lucro.

## ¿Dónde se guardan mis runs?

En el ordenador donde corre Lockstep, dentro de un único archivo de base de datos. No se envía nada a ningún sitio. En la [instancia pública](../../start/online/), se guardan en su base de datos en la UE. **Ajustes → Copia de seguridad** guarda una copia en un archivo.

## ¿Mis amigos tienen que instalar algo?

No. Una persona ejecuta Lockstep y los demás abren el enlace del run en un navegador dentro de la misma red. Para jugar por internet, quien aloja Lockstep lo hace accesible desde fuera (por ejemplo con una VPN como Tailscale o un proxy inverso con HTTPS).

## ¿Puedo usarlo sin instalar nada?

Sí. [lockstep-demo.vercel.app](https://lockstep-demo.vercel.app/) es un Lockstep público para todos: crea un run y comparte su enlace. Es un experimento, bueno para probar; para tus runs de verdad, instala Lockstep tú mismo. El seguimiento automático desde el juego y la importación de tus propios juegos necesitan tu propia instalación. Ver [Usarlo en línea](../../start/online/).

## ¿Puedo usarlo en el móvil?

Sí, desde el navegador. Con HTTPS también puedes instalarlo como aplicación en la pantalla de inicio:

- **Android:** en Chrome, menú (⋮) → *Instalar aplicación*. Edge, Samsung Internet y Firefox también lo ofrecen.
- **iPhone y iPad:** en Safari, *Compartir* → *Añadir a pantalla de inicio*. Desde iOS 16.4, Chrome, Edge y Firefox también pueden hacerlo desde su menú de compartir.

## ¿Puedo probarlo sin instalar nada?

Sí, cuando la demo pública está en línea: el botón «Probar la demo» de la página de inicio te da tu propia copia de un run de ejemplo (Rojo Fuego, Radical Red o Infinite Fusion) durante un día.

## ¿Puede Lockstep leer mi juego?

En juegos de 3.ª y 4.ª generación, sí: desde RetroArch, mGBA, BizHawk o DeSmuME. Consulta el [seguimiento automático](../../tracking/overview/).

## ¿Impone Lockstep las reglas?

No. Los interruptores de reglas solo avisan y deciden qué muestra la app. Nunca te impide guardar algo por una regla: decide tu grupo.

## ¿Por qué no veo los Pokémon salvajes ni los entrenadores de un lugar?

Solo aparecen en runs jugados sin randomizer. Responde a la pregunta al crear el run o cámbialo en la pestaña Reglas. Algunos juegos solo listan los combates de límite de nivel; consulta las [limitaciones conocidas](../limitations/).

## Mi juego no está en la lista

Impórtalo como paquete de juego propio: **Nuevo run → Importar tu propio juego**. Consulta [juegos y paquetes de juego](../../app/game-packs/).

## ¿Está en mi idioma?

Alemán, inglés, francés, español e italiano. Los textos de la interfaz en francés, español e italiano están traducidos automáticamente; los nombres de Pokémon y de lugares de los juegos oficiales son los oficiales en todos los idiomas.

## ¿De dónde salen las imágenes de los Pokémon?

Lockstep las descarga de la colección de sprites de PokéAPI la primera vez que arranca. Nunca forman parte del programa en sí.

Las runs de **Pokémon Infinite Fusion** muestran en su lugar los sprites de la comunidad del juego: la fusión dibujada a mano o, si nadie la ha dibujado todavía, la imagen generada. Tu navegador los carga directamente desde el servidor de sprites de la comunidad; Lockstep no los guarda.

## He encontrado un error o tengo una idea

Abre un issue en [GitHub](https://github.com/smiei/lockstep/issues) o usa **Ajustes → Informar de un error / Proponer una función**.
