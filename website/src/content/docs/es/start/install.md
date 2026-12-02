---
title: Instalación
description: Ejecuta Lockstep como aplicación de Windows, en Docker, con Pinokio o con Node.js.
sidebar:
  order: 2
---

Lockstep es un pequeño servidor web con base de datos. Ejecútalo en un ordenador de casa y ábrelo en cualquier navegador de tu red: tu móvil, el portátil de un amigo y el PC junto al juego pueden tener el mismo run abierto a la vez.

En el primer arranque, Lockstep descarga los sprites de Pokémon, las medallas y las imágenes de entrenadores; tarda unos minutos y solo necesita conexión a internet esa vez. El programa en sí no incluye material gráfico de Pokémon.

## Aplicación de Windows

1. Descarga **`Lockstep-Setup-<version>.exe`** desde la [última versión](https://github.com/smiei/lockstep/releases/latest) y ejecútalo. No hacen falta permisos de administrador.
2. El instalador aún no tiene firma digital, así que tu navegador o Windows SmartScreen puede mostrar un aviso. Elige **Conservar** / **Más información → Ejecutar de todas formas**. Cada versión se compila desde el código público mediante GitHub Actions.
3. Lockstep arranca en la bandeja del sistema y se abre en tu navegador. **Dirección para otros dispositivos** en el menú de la bandeja muestra la dirección para los móviles en la misma red.

## Docker (Unraid, Synology, Raspberry Pi o cualquier servidor)

```yaml
# compose.yaml
services:
  lockstep:
    image: ghcr.io/smiei/lockstep:latest
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=file:/app/db/nuzlocke.db
    volumes:
      - db:/app/db
      - sprites:/app/public/pokemon-sprites
      - balls:/app/public/ball-sprites
      - badges:/app/public/badges
      - trainers:/app/public/trainers
      - covers:/app/public/covers
    restart: unless-stopped

volumes:
  db:
  sprites:
  balls:
  badges:
  trainers:
  covers:
```

Ejecuta `docker compose up -d` y abre `http://<your-server>:3000`. Las migraciones de base de datos se ejecutan en cada arranque. **En Unraid** no necesitas un archivo compose: abre la pestaña **Apps**, busca **Lockstep** e instálalo. La plantilla viene de [smiei/unraid-templates](https://github.com/smiei/unraid-templates).

## Pinokio

Instala [Pinokio](https://pinokio.co/), pega `https://github.com/smiei/lockstep-pinokio` en el campo **GitHub URL** de la página Explore y pulsa **Install** y **Start**. Tus runs se guardan fuera de la carpeta de la app, así que las actualizaciones nunca los tocan.

## Node.js

Con [Node.js](https://nodejs.org/) 20.19 o superior y Git:

```bash
git clone https://github.com/smiei/lockstep.git
cd lockstep
npm install
npm run setup
npm start
```

## Actualizaciones y copias de seguridad

- **Windows:** ejecuta el nuevo instalador sobre el anterior.
- **Docker:** descarga la imagen nueva y vuelve a crear el contenedor; tus volúmenes se conservan.
- **Copias de seguridad:** Ajustes → Copia de seguridad descarga el run actual o todos los runs en un archivo. Al importar solo se añaden runs nuevos.

La guía completa, con HTTPS para instalar la app en el móvil, cuentas y todas las variables de entorno, está en [self-hosting](https://github.com/smiei/lockstep/blob/master/docs/self-hosting.md) en GitHub.
