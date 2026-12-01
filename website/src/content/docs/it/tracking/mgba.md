---
title: mGBA
description: Collegare mGBA a Lockstep con lo script Lua, passo passo (Gen 3).
sidebar:
  order: 3
---

mGBA (0.10 o successivo) esegue un piccolo script Lua che si collega a Lockstep e invia la memoria del gioco quando Lockstep la richiede. Funziona con Rubino, Zaffiro, Smeraldo, Rosso Fuoco e Verde Foglia.

## 1. Ottieni lo script da Lockstep

1. Apri la run, poi **Impostazioni → Tracciamento automatico dal gioco**.
2. Scegli **Script Lua** per il tuo giocatore e premi **Configura una connessione via script**.
3. Controlla l'**indirizzo del computer con Lockstep**: `127.0.0.1` se mGBA gira sullo stesso computer, altrimenti il suo indirizzo IP nella rete locale o su Tailscale. Un nome di dominio (come un indirizzo Cloudflare) non funziona; la pagina lo segnala.
4. Clicca su **mGBA**. Lo script arriva già compilato, con indirizzo, porta e il tuo codice di abbinamento, come `lockstep-mgba-<CODE>.lua`.

## 2. Carica lo script in mGBA

1. Avvia mGBA e carica il tuo gioco.
2. **Tools → Scripting…** apre la finestra degli script.
3. Nella finestra degli script, **File → Load script…** e scegli il file scaricato.
4. Il registro della finestra mostra **[Lockstep] connected to Lockstep**. Non serve altro; la riga di input in basso non è necessaria.

La pagina delle impostazioni di Lockstep mostra quindi il gioco trovato. Da questo momento catture, evoluzioni, soprannomi, squadra e medaglie si compilano da soli.

:::tip
mGBA ricorda gli script caricati di recente nella finestra degli script, quindi la volta successiva bastano due clic. Dopo **Crea un nuovo codice** in Lockstep, scarica di nuovo lo script; il codice nel nome del file ti dice a quale run appartiene.
:::

:::note[Docker e firewall]
Lo script si collega a Lockstep sulla porta TCP **55356**. Con Docker la porta deve essere pubblicata dal container (il file `docker-compose.yml` incluso lo fa già). Su Windows, consenti la porta nel firewall del computer che esegue Lockstep quando richiesto.
:::

Se lo script non riesce a trovare Lockstep, attende sempre più a lungo dopo ogni tentativo (fino a un minuto) così il gioco non si blocca. I nomi dei menu possono variare leggermente a seconda della versione e della lingua di mGBA.
