# Plugin Claude

Plugin per Claude Code e per l'app Claude.

| Plugin | Cosa fa |
| --- | --- |
| [explorer-progetto](plugins/explorer-progetto/README.md) | Pannello Explorer accanto alla chat: albero di cartelle e file del progetto, file modificati e non ancora inviati a GitHub (M, N, D), file su cui Claude sta scrivendo. Un clic su un file lo apre nel visualizzatore. |

## Installazione

Da un terminale (PowerShell), con Claude Code installato:

```powershell
claude plugin install explorer-progetto --marketplace fedro94/claude-plugins
```

Oppure, dentro una sessione di Claude Code nel terminale:

```
/plugin install explorer-progetto --marketplace fedro94/claude-plugins
```

Alla domanda `Add marketplace?` rispondi `y`, poi scegli l'ambito **user** (Invio): il plugin vale per tutte le sessioni e tutti i progetti su quel PC, anche nell'app Claude.

Nell'app Claude, dove `/plugin` non funziona: clic su **+** accanto alla casella del messaggio, poi **Plugins**, **Add marketplace** con `fedro94/claude-plugins`, poi **Add plugin**.

## Aggiornare

Quando un plugin viene migliorato:

```powershell
claude plugin update explorer-progetto
```

Poi `/reload-plugins` nella sessione, o apri una sessione nuova.
