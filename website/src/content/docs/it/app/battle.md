---
title: Lotta e cattura
description: Probabilità di cattura con la formula della tua generazione e analisi del prossimo avversario.
sidebar:
  order: 3
---

Inserisci un Pokémon in una scheda, poi passa tra **Selvatico** e **Allenatore**. Con **+** aggiungi un'altra scheda.

## Selvatico: la probabilità di cattura

Inserisci la **Ball**, i **PS**, il **livello** e il **problema di stato** del Pokémon selvatico: la scheda mostra la probabilità per lancio e il numero medio di lanci.

- **La formula della tua generazione:** Gen 1, Gen 2, Gen 3/4, da Gen 5 a 9 oppure il codice proprio di Infinite Fusion. Dalla Gen 5 in poi la probabilità di una Ball è circa (tasso ÷ 255)^0,75, più generosa rispetto a prima.
- **Le Ball del tuo gioco:** Oro HeartGold/Argento SoulSilver riportano le Ball di Ghicocche, Sole/Luna aggiungono la UC Ball, Diamante Lucente/Perla Splendente mantengono la lista di Diamante/Perla.
- **ROM hack con codice di cattura proprio:** Radical Red e Unbound (CFRU), Run & Bun e Inclement Emerald (pokeemerald-expansion) usano le Ball e il codice del proprio motore, catture critiche incluse.
- **Gen 8 e 9:** il bonus contro i Pokémon di livello basso e un campo per le medaglie compilato dai Capipalestra sconfitti. Sono inclusi il limite di livello per medaglia di Spada/Scudo e la penalità di obbedienza di Scarlatto/Violetto.
- **Ball condizionali** (Bis Ball, Scuro Ball, Sub Ball, Rapid Ball, Love Ball, Luna Ball, ...) hanno la casella «Condizione soddisfatta».
- **Pokémon catturato?** registra la cattura su un percorso aperto, una volta per giocatore in un SoulLink.

## Allenatore: analisi della lotta

- I tipi dell'avversario e i tipi dei suoi attacchi offensivi in base al livello.
- La matrice dei tipi completa della tua generazione (incluse le particolarità della Gen 1); tocca un tipo per evidenziarne riga o colonna.
- Una tabella di **confronto con la squadra**: quanto bene ogni tuo Pokémon incassa gli attacchi di quell'avversario.
- Un avviso per chi impara Autodistruzione o Esplosione.

Con il [volo cieco](../../rules/blindflug/) attivo, i confronti sono nascosti.

## La lotta nel tuo gioco

Con il [tracciamento automatico](../../tracking/overview/) attivo, una riga sopra le schede mostra chi sta lottando contro cosa in quel momento: specie, livello, PS e stato dell'avversario. **Usa** lo inserisce in una scheda: un Pokémon selvatico nel calcolatore di cattura, quello di un allenatore nell'analisi della lotta.

- La scheda poi **segue il gioco**. Nel riquadro della lotta scegli fino a quando: **Questo Pokémon**, **Questa lotta** (ogni Pokémon mandato in campo dall'avversario, impostazione predefinita) o **Sempre**. **Interrompi** ferma il seguimento in qualsiasi momento.
- **Le mie modifiche interrompono il seguimento** (attivo di default): appena scrivi tu nella scheda, il gioco non la sovrascrive più.
- In un **SoulLink** ogni dispositivo prende la lotta di un giocatore: appena un dispositivo la segue, la riga sparisce dagli altri.

Generazioni da 3 a 5 (la 5 senza lo stato). L'overlay per lo stream non mostra mai l'avversario.
