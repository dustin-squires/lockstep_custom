---
title: RetroArch
description: Collegare RetroArch a Lockstep, passo passo (Gen 3 e Gen 4).
sidebar:
  order: 2
---

RetroArch non ha bisogno di alcuno script: Lockstep legge la memoria del gioco tramite i suoi **comandi di rete**.

## 1. Installa il core

In RetroArch: **Menu principale → Aggiornamento online → Scaricatore di core**, poi

- **Nintendo - Game Boy Advance (mGBA)** per Rubino, Zaffiro, Smeraldo, Rosso Fuoco e Verde Foglia,
- **Nintendo - DS (melonDS DS)** per Diamante, Perla, Platino, Oro HeartGold, Argento SoulSilver, Nero, Bianco, Nero 2, Bianco 2 e i loro hack. Avvialo in modalità DS (opzione del core *Console Mode*: DS), non DSi, anche per un file di gioco con la dicitura «NDSi Enhanced».

## 2. Attiva i comandi di rete

1. **Impostazioni → Interfaccia utente → Mostra impostazioni avanzate**: attivo. Senza questa opzione i comandi di rete non appaiono nel menu.
2. **Impostazioni → Rete**: scorri molto in basso; sotto le impostazioni del netplay trovi **Comandi di rete**: attivo, e **Porta comandi di rete**: `55355`.
3. Riavvia RetroArch una volta affinché l'impostazione abbia effetto.

:::caution[Non è la porta del netplay]
Più in alto nello stesso menu c'è una **Porta TCP/UDP Netplay** (`55435`). Quella serve per giocare insieme in rete e non è quella giusta qui.
:::

## 3. Carica il gioco

**Carica core** con il core del passo 1, poi **Carica contenuto** con il tuo gioco.

## 4. Collega Lockstep

1. In Lockstep apri la run, poi **Impostazioni → Tracciamento automatico dal gioco**.
2. Scegli **RetroArch** per il tuo giocatore.
3. Inserisci l'indirizzo del dispositivo che esegue RetroArch: `127.0.0.1` se è lo stesso computer di Lockstep, altrimenti il suo indirizzo nella rete locale (per esempio `192.168.1.30`) o su Tailscale. Porta `55355`. Lockstep in Docker sullo stesso computer: `host.docker.internal` invece di `127.0.0.1`, che sarebbe il container stesso.
4. Premi **Prova connessione**. La risposta indica il tuo gioco, ad esempio «FireRed/LeafGreen (EN)». Funziona già nella schermata del titolo.
5. **Salva**. La riga sotto mostra quando il gioco è stato letto l'ultima volta.

Da quel momento basta avviare RetroArch con il gioco; Lockstep interroga l'emulatore ogni pochi secondi. In un SoulLink ogni giocatore lo fa per il proprio dispositivo.

:::note[Docker]
Lockstep in Docker raggiunge RetroArch tramite UDP. Un dispositivo nella rete locale funziona così; se RetroArch gira sullo stesso host di Docker, inserisci l'indirizzo di quell'host nella rete locale.
:::

I nomi dei menu possono variare leggermente a seconda della versione e della lingua di RetroArch.
