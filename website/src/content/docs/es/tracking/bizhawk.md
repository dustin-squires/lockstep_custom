---
title: BizHawk
description: Conectar BizHawk a Lockstep con el script Lua, paso a paso (Gen 3 y Gen 4).
sidebar:
  order: 4
---

BizHawk (2.9 o superior) ejecuta un script Lua que se conecta a Lockstep. Cubre juegos de GBA (de Rubí a Verde Hoja) y de DS (de Diamante a Plata SoulSilver y sus hacks).

## 1. Consigue el script y el lanzador desde Lockstep

1. Abre el run y entra en **Ajustes → Seguimiento automático desde el juego**.
2. Elige **Script Lua** para tu jugador y pulsa **Configurar una conexión por script**.
3. Comprueba la **dirección del ordenador con Lockstep**. BizHawk necesita una **dirección IP**: `127.0.0.1` en el mismo ordenador, o la dirección en tu red local o en Tailscale.
4. Haz clic en **BizHawk**: el script, ya rellenado, como `lockstep-bizhawk-<CODE>.lua`.
5. Haz clic en **Lanzador de BizHawk (.bat)** y pon el archivo en la carpeta de BizHawk, junto a `EmuHawk.exe`.

## 2. Abre BizHawk con el lanzador

BizHawk solo configura la conexión al arrancar, con la dirección y el puerto en la línea de comandos. Por eso debes abrir BizHawk siempre **haciendo doble clic en `lockstep-bizhawk-start.bat`**. En Linux o con tu propio acceso directo: `EmuHawk.exe --socket_ip=<address> --socket_port=55356`.

## 3. Carga el script

1. Carga tu juego (**File → Open ROM**).
2. **Tools → Lua Console**.
3. **Script → Open Script…** y elige el archivo descargado.
4. La consola muestra **[Lockstep] connected to Lockstep**.

**Deja abierta la Lua Console** (puedes minimizarla): si la cierras, el script se detiene.

Si dice «BizHawk was started without Lockstep's settings», BizHawk no se abrió con el lanzador: ciérralo y ábrelo de nuevo con el `.bat`.

:::tip
La Lua Console recuerda los scripts abiertos recientemente. Tras pulsar **Crear un código nuevo**, descarga el script otra vez; el código en el nombre del archivo indica a qué run pertenece.
:::

:::note[Docker y cortafuegos]
El script se conecta a Lockstep por el puerto TCP **55356**. Con Docker, el puerto debe estar publicado desde el contenedor; en Windows, permite el puerto en el cortafuegos del ordenador que ejecuta Lockstep.
:::
