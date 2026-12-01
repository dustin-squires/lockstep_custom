---
title: Risoluzione dei problemi
description: Cosa significa la riga di stato del tracciamento automatico e cosa fare.
sidebar:
  order: 6
---

La pagina delle impostazioni (**Impostazioni → Tracciamento automatico dal gioco**) mostra una riga di stato per ogni giocatore.

| Stato | Cosa fare |
|---|---|
| Nessuna risposta da RetroArch | I comandi di rete sono spenti (vedi [RetroArch](../retroarch/)), è impostata la porta del netplay invece di `55355`, l'indirizzo o la porta sono errati oppure un firewall blocca la porta UDP 55355. |
| Lo script nell'emulatore non è collegato | Carica lo script nell'emulatore. L'indirizzo deve essere un IP nella rete locale o su Tailscale (non un nome di dominio). La porta TCP 55356 deve essere aperta e pubblicata con Docker. Con BizHawk: aprilo con il file di avvio e tieni aperta la Lua Console. |
| Nessun gioco in esecuzione in RetroArch | Carica il gioco nell'emulatore. |
| Il tracciamento automatico non conosce questo gioco | Sono supportati solo i giochi di generazione 3 e 4 e gli hack indicati nella [panoramica](../overview/). Per i giochi GBA in RetroArch, usa il core mGBA. |
| Un gioco diverso da quello di questa run | Il gioco nell'emulatore non corrisponde alla run. Apri la run giusta o carica il gioco giusto. Lo stesso avviso appare se un'altra run interroga lo stesso RetroArch; rimuovi lì la connessione. |
| Squadra non trovata in memoria | Gioca fino al tuo primo Pokémon: prima di allora non esiste alcuna squadra. |

## La medaglia non viene spuntata

Le medaglie arrivano entro un minuto, senza bisogno di salvare. In Oro HeartGold e Argento SoulSilver vengono riconosciute solo le otto medaglie di Johto; le Palestre di Kanto restano manuali. Con **Medaglie: solo come suggerimento**, al suo posto compare un avviso per spuntarla.

## Lo script non trova Lockstep

- L'indirizzo nello script è un nome di dominio (come l'indirizzo a cui apri Lockstep nel browser tramite Cloudflare): inserisci l'**indirizzo IP** del computer che esegue Lockstep nella pagina delle impostazioni e scarica di nuovo lo script.
- È stato caricato un file più vecchio con un altro codice: il codice si trova nel nome del file (`lockstep-mgba-<CODE>.lua`) e deve coincidere con quello nella pagina delle impostazioni.
- BizHawk dice «BizHawk was started without Lockstep's settings»: apri BizHawk con `lockstep-bizhawk-start.bat`.

Uno script senza connessione attende sempre più a lungo dopo ogni tentativo, fino a un minuto; nel frattempo il gioco scorre normalmente.

## Qualcosa è sul percorso sbagliato

Cambialo nella scheda Incontri come qualsiasi altra voce. Un avviso con scelta del percorso compare quando un luogo ha più percorsi, il percorso è già occupato o avevi inserito a mano lo stesso Pokémon su un altro percorso: scegli lì quello giusto oppure scartalo.

## Un Pokémon è andato KO ed è stato rianimato

L'avviso di morte sparisce da solo appena i suoi PS tornano sopra zero. Un Pokémon viene segnato come morto solo quando confermi l'avviso, a meno che non sia impostato **Morti: automaticamente**.

## Un avviso non dovrebbe tornare

Lockstep ricorda **Scarta**. Lo stesso avviso ritorna solo quando cambia qualcosa, per esempio se un Pokémon torna a 0 PS dopo essere stato rianimato.

## Ho caricato un salvataggio precedente

Non viene eliminato nulla. I Pokémon che non esistono più nel gioco restano in Lockstep; rimuovili a mano se serve.

## Disattivarlo

Per RetroArch deseleziona **Traccia**, oppure premi **Rimuovi** nella pagina delle impostazioni. Singoli tipi di modifica si disattivano sotto **Cosa viene ripreso**. Chi gestisce Lockstep può disattivare il tracciamento automatico per tutta l'installazione con `LOCKSTEP_SYNC=off`.
