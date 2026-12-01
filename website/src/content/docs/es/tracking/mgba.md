---
title: mGBA
description: Conectar mGBA a Lockstep con el script Lua, paso a paso (Gen 3).
sidebar:
  order: 3
---

mGBA (0.10 o superior) ejecuta un pequeño script Lua que se conecta a Lockstep y envía la memoria del juego cuando Lockstep se la pide. Funciona con Rubí, Zafiro, Esmeralda, Rojo Fuego y Verde Hoja.

## 1. Consigue el script desde Lockstep

1. Abre el run y entra en **Ajustes → Seguimiento automático desde el juego**.
2. Elige **Script Lua** para tu jugador y pulsa **Configurar una conexión por script**.
3. Comprueba la **dirección del ordenador con Lockstep**: `127.0.0.1` si mGBA corre en el mismo ordenador, o su dirección IP en tu red local o en Tailscale. Un nombre de dominio (como una dirección de Cloudflare) no sirve; la página lo avisa.
4. Haz clic en **mGBA**. El script viene ya rellenado con la dirección, el puerto y tu código de enlace, como `lockstep-mgba-<CODE>.lua`.

## 2. Carga el script en mGBA

1. Abre mGBA y carga tu juego.
2. **Tools → Scripting…** abre la ventana de scripts.
3. En esa ventana, **File → Load script…** y elige el archivo descargado.
4. El registro de la ventana indica **[Lockstep] connected to Lockstep**. No hace falta nada más; la línea de entrada de abajo no se usa.

La página de ajustes de Lockstep muestra entonces el juego detectado. A partir de ahora las capturas, evoluciones, motes, el equipo y las medallas se rellenan solos.

:::tip
mGBA recuerda los scripts cargados recientemente en la ventana de scripts, así que la próxima vez basta con dos clics. Tras pulsar **Crear un código nuevo** en Lockstep, descarga el script otra vez; el código en el nombre del archivo indica a qué run pertenece.
:::

:::note[Docker y cortafuegos]
El script se conecta a Lockstep por el puerto TCP **55356**. Con Docker, el puerto debe estar publicado desde el contenedor (el `docker-compose.yml` incluido ya lo hace). En Windows, permite el puerto en el cortafuegos del ordenador con Lockstep cuando te lo pida.
:::

Si el script no encuentra Lockstep, espera más tiempo tras cada intento (hasta un minuto) para no ralentizar el juego. Los nombres de menú pueden variar ligeramente entre versiones e idiomas de mGBA.
