---
title: Overlay per lo stream
description: Mostra la run in diretta in OBS, da uno a tre giocatori.
sidebar:
  order: 8
---

Lockstep può mostrare una run in diretta in streaming: la **squadra**, il **cimitero** con il contatore delle morti per giocatore, le **medaglie** con la prossima lotta, i **contatori** e la coppia **Run / Record**. Ogni elemento sta su una propria scheda verde su una pagina trasparente, così resta leggibile sopra qualsiasi schermata di gioco.

## Configurazione

1. Apri la run, poi **Impostazioni → Overlay per lo stream**.
2. Premi **Crea link dell'overlay**. Il link *mostra* soltanto la run e funziona senza accesso; nessuno può modificare nulla con esso. **Crea un nuovo link** lo sostituisce e il vecchio smette subito di funzionare.
3. Scegli gli elementi, i giocatori, la disposizione (affiancati o in colonna), la dimensione e la lingua. L'anteprima mostra esattamente ciò che mostra il link.
4. In OBS aggiungi una sorgente **Browser** e incolla il link come URL.

**Una sorgente per elemento** funziona meglio per la maggior parte dei layout: crea un link per ciascun elemento e posizionali liberamente, ad esempio le medaglie al centro e il contatore delle morti di ogni giocatore accanto alla sua webcam. Funziona anche una sola sorgente con tutti gli elementi.

**Run e record** sono due numeri che inserisci nella stessa pagina; se li lasci vuoti, restano nascosti.

## Passo passo in OBS

1. In OBS, seleziona la tua scena e premi **+** sotto *Fonti*, poi **Browser**.
2. Dalle un nome, ad esempio «Medaglie Lockstep», e premi **OK**.
3. Incolla il link dell'overlay in **URL**. Imposta **Larghezza** e **Altezza**: l'intera scena (1920 × 1080) per una sorgente unica con tutto, oppure circa le dimensioni del singolo elemento.
4. Lascia disattivata «Usa frequenza fotogrammi personalizzata» e spunta **Aggiorna il browser quando la scena diventa attiva** se cambi spesso scena.
5. Premi **OK**, poi trascina e ridimensiona la fonte nell'anteprima.

## Esempi di layout

**Due giocatori, affiancati** (due schermate di gioco, due webcam):

| Elemento | Impostazioni del link | Posizione |
|---|---|---|
| Squadra | elemento *Squadra*, disposizione *In colonna* | una colonna tra le due schermate di gioco; le coppie si allineano |
| Medaglie e prossima lotta | elemento *Medaglie e prossima lotta* | centrato sotto le schermate di gioco |
| Cimitero | elemento *Cimitero*, solo giocatore 1 (e una seconda sorgente per il giocatore 2) | ciascuno accanto alla webcam del rispettivo giocatore |
| Run e record | elemento *Run e record*, disposizione *In colonna* | tra le webcam |

**Solo:** una sorgente con *Squadra* (affiancati) sopra il gioco, una con *Medaglie e prossima lotta* e *Contatori* sotto.

**Tre giocatori:** la squadra in colonna su tre colonne rende meglio accanto alle schermate di gioco; un cimitero per giocatore accanto a ogni webcam.

## Buono a sapersi

- L'overlay si aggiorna da solo appena qualcuno modifica la run.
- Se Lockstep gira in casa dietro una pagina di accesso, punta OBS al suo indirizzo nella rete locale (per esempio `http://192.168.1.20:3000/overlay/...`): OBS non può superare una schermata di login.
- L'indirizzo si può scrivere anche a mano: `?w=team,badges&layout=column&p=1,2&scale=150&lang=en`. Tutti i parametri sono spiegati nella [documentazione dell'overlay](https://github.com/smiei/lockstep/blob/master/docs/overlay.md).
