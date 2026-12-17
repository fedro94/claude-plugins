# Plugin Claude di Marzocchi srl

Plugin per Claude Code e per l'app Claude usati in Marzocchi srl.

| Plugin | Cosa fa |
| --- | --- |
| [explorer-progetto](plugins/explorer-progetto/README.md) | Pannello Explorer accanto alla chat: albero di cartelle e file del progetto, file modificati e non ancora inviati a GitHub (M, N, D), file su cui Claude sta scrivendo. Un clic su un file lo apre nel visualizzatore. |

## Installazione

Il repository è privato: serve un account GitHub invitato nell'organizzazione marzocchi-srl, e sul PC GitHub collegato una volta così:

```powershell
gh auth login
```

```powershell
gh auth setup-git
```

Poi, da un terminale (PowerShell), con Claude Code installato:

```powershell
claude plugin install explorer-progetto --marketplace marzocchi-srl/claude-plugins
```

Oppure, dentro una sessione di Claude Code nel terminale:

```
/plugin install explorer-progetto --marketplace marzocchi-srl/claude-plugins
```

Alla domanda `Add marketplace?` rispondi `y`, poi scegli l'ambito **user** (Invio): il plugin vale per tutte le sessioni e tutti i progetti su quel PC, anche nell'app Claude.

Nell'app Claude, dove `/plugin` non funziona: clic su **+** accanto alla casella del messaggio, poi **Plugins**, **Add marketplace** con `marzocchi-srl/claude-plugins`, poi **Add plugin**.

## Aggiornare

Quando un plugin viene migliorato:

```powershell
claude plugin update explorer-progetto
```

Poi `/reload-plugins` nella sessione, o apri una sessione nuova.
