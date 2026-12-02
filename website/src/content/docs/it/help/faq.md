---
title: FAQ
description: Risposte brevi alle domande più frequenti.
sidebar:
  order: 2
---

## Lockstep costa qualcosa?

No. È gratuito, open source con licenza GNU AGPL v3 e un progetto di fan non commerciale.

## Dove vengono salvate le mie run?

Sul computer che esegue Lockstep, in un unico file di database. Non viene inviato nulla all'esterno. Sull'[istanza pubblica](../../start/online/), sono salvate nel suo database nell'UE. **Impostazioni → Backup e importazione** salva una copia come file.

## I miei amici devono installare qualcosa?

No. Una persona esegue Lockstep; tutti gli altri aprono il link della run nel browser sulla stessa rete. Per giocare via internet, chi ospita Lockstep lo rende raggiungibile dall'esterno (per esempio tramite una VPN come Tailscale o un reverse proxy con HTTPS).

## Posso usarlo senza installare nulla?

Sì. [lockstep-demo.vercel.app](https://lockstep-demo.vercel.app/) è un Lockstep pubblico per tutti: crea una run e condividi il suo link. È un esperimento, ottimo per provare; per le tue run vere, installa Lockstep da te. Il tracciamento automatico dal gioco e l'importazione dei tuoi giochi richiedono una tua installazione. Vedi [Usarlo online](../../start/online/).

## Posso usarlo sul telefono?

Sì, nel browser. Con HTTPS puoi anche installarlo come app sulla schermata Home:

- **Android:** in Chrome, menu (⋮) → *Installa app*. Anche Edge, Samsung Internet e Firefox lo offrono.
- **iPhone e iPad:** in Safari, *Condividi* → *Aggiungi alla schermata Home*. Da iOS 16.4 anche Chrome, Edge e Firefox possono farlo dal loro menu di condivisione.

## Posso provarlo senza installare nulla?

Sì, non appena la demo pubblica è online: il pulsante «Prova la demo» nella pagina iniziale ti dà per un giorno una copia tutta tua di una run di esempio (Rosso Fuoco, Radical Red o Infinite Fusion).

## Lockstep può leggere il mio gioco?

Per i giochi di generazione 3 e 4 sì: da RetroArch, mGBA, BizHawk o DeSmuME. Vedi [tracciamento automatico](../../tracking/overview/).

## Lockstep impone le regole?

No. Gli interruttori delle regole servono solo ad avvisare e a decidere cosa mostra l'app. Non si rifiuta mai di salvare qualcosa per via di una regola: decide il tuo gruppo.

## Perché non vedo i Pokémon selvatici e gli allenatori di un luogo?

Compaiono solo in una run giocata senza randomizer. Rispondi alla domanda quando crei la run oppure cambiala nella scheda Regole. Alcuni giochi elencano solo gli scontri dei level cap; vedi [limitazioni note](../limitations/).

## Il mio gioco non è nella lista

Importalo come tuo pacchetto di gioco: **Nuovo run → Importa il tuo gioco**. Vedi [giochi e pacchetti di gioco](../../app/game-packs/).

## È disponibile nella mia lingua?

Tedesco, inglese, francese, spagnolo e italiano. I testi dell'interfaccia in francese, spagnolo e italiano sono tradotti automaticamente; i nomi dei Pokémon e dei luoghi dei giochi ufficiali sono ufficiali in ogni lingua.

## Da dove vengono le immagini dei Pokémon?

Lockstep le scarica dalla raccolta di sprite di PokéAPI al primo avvio. Non fanno mai parte del programma stesso.

Le run di **Pokémon Infinite Fusion** mostrano invece gli sprite della community del gioco: la fusione disegnata a mano oppure, se nessuno l'ha ancora disegnata, l'immagine generata. Il tuo browser li carica direttamente dal server di sprite della community; Lockstep non li salva.

## Ho trovato un bug o ho un'idea

Apri una segnalazione su [GitHub](https://github.com/smiei/lockstep/issues), oppure usa **Impostazioni → Segnala un bug / Proponi una funzione**.
