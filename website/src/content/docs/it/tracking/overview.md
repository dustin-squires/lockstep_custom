---
title: Tracciamento automatico dal gioco
description: Lockstep legge il gioco nel tuo emulatore e compila la run da solo.
sidebar:
  order: 1
---

Su un Lockstep ospitato da te l'app può leggere il gioco che stai eseguendo in **RetroArch**, **mGBA**, **BizHawk** o **DeSmuME** e registrare da sola ciò che accade: catture, evoluzioni, soprannomi, squadra, medaglie e, se vuoi, morti. Cosa registra in automatico e cosa propone solo come suggerimento lo scegli per ogni run.

Per la squadra legge anche i **dati di lotta** di ogni Pokémon (mosse, strumento tenuto, natura, abilità, IV ed EV, Gen 3–5), che l'esportazione verso il calcolatore di danni della scheda Squadra usa.

## Giochi

- **Generazione 3:** Rubino, Zaffiro, Smeraldo, Rosso Fuoco, Verde Foglia.
- **Generazione 4:** Diamante, Perla, Platino, Oro HeartGold, Argento SoulSilver, Renegade Platinum, Sacred Gold, Storm Silver.
- **Generazione 5** (verificata con Bianco in RetroArch; Nero 2, Bianco 2 e gli hack non ancora): Nero, Bianco, Nero 2, Bianco 2, Blaze Black, Volt White, Blaze Black 2 / Volt White 2 Redux.

Funziona ogni versione occidentale: Lockstep individua la squadra tramite i suoi checksum anziché con indirizzi fissi.

:::note[Verificato con giochi reali]
Rosso Fuoco (inglese), Smeraldo, Oro HeartGold (anche randomizzato) e Platino (tedesco), tramite RetroArch, mGBA e BizHawk. Gli altri giochi condividono la stessa tecnica ma non sono ancora stati giocati dall'inizio alla fine; ciò vale in particolare per le medaglie di Rubino, Zaffiro e Smeraldo, per Diamante/Perla e per gli hack. Se qualcosa non funziona, [apri una segnalazione](https://github.com/smiei/lockstep/issues).
:::

## Configurazione

Scegli la pagina del tuo emulatore; ognuna richiede circa cinque minuti:

- [RetroArch](../retroarch/): Gen 3 a 5, senza script.
- [mGBA](../mgba/): Gen 3, con lo script Lua.
- [BizHawk](../bizhawk/): Gen 3 a 5, con lo script Lua.
- [DeSmuME](../desmume/): Gen 4 e 5 su Windows, con lo script Lua e LuaSocket (sperimentale).

Se qualcosa non funziona: [Risoluzione dei problemi](../troubleshooting/).

## Con gli amici via internet

Lockstep e gli emulatori devono potersi raggiungere direttamente: RetroArch sulla porta UDP **55355**, gli script Lua sulla porta TCP **55356**. Sono consentiti solo indirizzi di questo computer, della rete locale e di **Tailscale**.

Se non giocate sulla stessa rete locale, [Tailscale](https://tailscale.com/) è la strada più semplice: ogni giocatore entra nella tua tailnet, poi inserisci il suo indirizzo Tailscale (`100.x.x.x`), oppure il suo script riceve l'indirizzo Tailscale del computer che esegue Lockstep. L'accesso tramite Cloudflare o un altro dominio non basta: inoltra la pagina web, non queste porte.

## Cosa viene ripreso

In **Impostazioni → Tracciamento automatico dal gioco** scegli, per tutta la run, cosa succede per ciascun tipo di modifica:

| | Automaticamente | Solo come suggerimento | Per niente |
|---|---|---|---|
| **Catture, evoluzioni e soprannomi** (predefinito: automaticamente) | registrate | una nuova cattura compare come avviso con il percorso preselezionato; evoluzioni e soprannomi dei Pokémon già inseriti seguono comunque il gioco | nulla |
| **Medaglie** (predefinito: automaticamente) | la lotta viene spuntata nel Viaggio | un avviso per spuntarla | nulla |
| **Morti** (predefinito: solo come suggerimento) | il link muore subito | un avviso con un campo per la causa della morte | nulla |

Registrare le morti automaticamente è possibile, ma un Pokémon a 0 PS conta subito come morto, anche se poi lo rianimi o carichi un salvataggio precedente.

## Cosa succede

- Una **cattura** il cui luogo corrisponde esattamente a un percorso libero viene registrata. Se un luogo ha più percorsi o il percorso è già occupato, un avviso sopra le pagine della run chiede quale percorso fosse. In un gioco randomizzato capita più spesso, perché la specie non indica più quale voce del luogo intendere.
- Il tuo **primo Pokémon** va sul percorso dello starter; leggendari erranti, regali, fossili e uova regalo vanno sul rispettivo luogo statico.
- Le **evoluzioni** seguono il gioco, e lo stesso vale per i **soprannomi**, a meno che tu non ne abbia scritto uno a mano in Lockstep.
- Una **medaglia** spunta la relativa lotta nel Viaggio, senza bisogno di salvare prima. In generazione 3 vengono spuntate anche le lotte vinte contro **rivali, cattivi e Lega** (seguono l'impostazione *Medaglie*).
- Una **lotta in corso** compare in [Lotta e cattura](../../app/battle/): specie, livello, PS e stato dell'avversario, pronti da usare con un clic.
- Un Pokémon a **0 PS** genera un avviso: *Segna come morto* (con causa facoltativa) o *Scarta*.
- Ciò che **depositi nel PC** lascia la squadra in Lockstep; ciò che ritiri vi rientra. In un **SoulLink** la squadra condivisa segue i giochi appena ogni giocatore connesso ha gli stessi link in squadra.
- Un **avviso scartato** resta scartato. Una morte viene segnalata di nuovo solo se nel frattempo il Pokémon ha riavuto PS.
- Non viene mai eliminato nulla, nemmeno quando carichi un salvataggio precedente.

**Attivarlo a run già iniziata:** ciò che hai inserito a mano prima viene abbinato ai Pokémon del gioco invece di essere aggiunto due volte, e i tuoi soprannomi restano. Se hai un Pokémon su un percorso diverso da quello indicato dal gioco, compare un avviso invece di una seconda voce.

Restano manuali: gli incontri fuggiti e sconfitti, in generazione 4 i rivali, i cattivi e la Lega, e in Oro HeartGold/Argento SoulSilver le otto Palestre di Kanto.

Altri dettagli e la variabile d'ambiente per disattivarlo si trovano nella [documentazione del tracciamento automatico](https://github.com/smiei/lockstep/blob/master/docs/auto-tracking.md).
