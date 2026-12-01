---
title: BizHawk
description: Collegare BizHawk a Lockstep con lo script Lua, passo passo (Gen 3 e Gen 4).
sidebar:
  order: 4
---

BizHawk (2.9 o successivo) esegue uno script Lua che si collega a Lockstep. Copre i giochi GBA (da Rubino a Verde Foglia) e i giochi DS (da Diamante ad Argento SoulSilver e i loro hack).

## 1. Ottieni lo script e il file di avvio da Lockstep

1. Apri la run, poi **Impostazioni → Tracciamento automatico dal gioco**.
2. Scegli **Script Lua** per il tuo giocatore e premi **Configura una connessione via script**.
3. Controlla l'**indirizzo del computer con Lockstep**. BizHawk richiede un **indirizzo IP**: `127.0.0.1` sullo stesso computer, altrimenti l'indirizzo nella rete locale o su Tailscale.
4. Clicca su **BizHawk**: lo script già compilato, come `lockstep-bizhawk-<CODE>.lua`.
5. Clicca su **Avvio BizHawk (.bat)** e metti il file nella cartella di BizHawk, accanto a `EmuHawk.exe`.

## 2. Apri BizHawk con il file di avvio

BizHawk imposta la connessione solo all'avvio, con indirizzo e porta passati da riga di comando. Quindi avvia sempre BizHawk **facendo doppio clic su `lockstep-bizhawk-start.bat`**. Su Linux o con un tuo collegamento: `EmuHawk.exe --socket_ip=<address> --socket_port=55356`.

## 3. Carica lo script

1. Carica il tuo gioco (**File → Open ROM**).
2. **Tools → Lua Console**.
3. **Script → Open Script…** e scegli il file scaricato.
4. La console riporta **[Lockstep] connected to Lockstep**.

**Tieni aperta la Lua Console** (va bene ridurla a icona): chiuderla ferma lo script.

Se dice «BizHawk was started without Lockstep's settings», BizHawk non è stato aperto con il file di avvio: chiudi BizHawk e riavvialo tramite il file `.bat`.

:::tip
La Lua Console ricorda gli script aperti di recente. Dopo **Crea un nuovo codice**, scarica di nuovo lo script; il codice nel nome del file ti dice a quale run appartiene.
:::

:::note[Docker e firewall]
Lo script si collega a Lockstep sulla porta TCP **55356**. Con Docker la porta deve essere pubblicata dal container; su Windows, consenti la porta nel firewall del computer che esegue Lockstep.
:::
