/** Un file toccato da Claude in questa sessione. */
export type Toccato = {
  /** Percorso normalizzato: barre in avanti, minuscolo (chiave di confronto). */
  chiave: string
  /** Percorso come lo ha scritto lo strumento, per mostrarlo. */
  percorso: string
  /** Quando, in millisecondi. */
  at: number
}

/** Stato Git di un file: lettera (M, N, D, R) e percorso assoluto con le maiuscole originali. */
export type StatoFile = { l: string; p: string }

declare module 'claude-code' {
  interface PluginState {
    'explorer-progetto': {
      /** Cartelle aperte nell'albero (chiavi normalizzate). */
      aperte: Shaped<string[]>
      /** File su cui Claude sta scrivendo adesso (chiavi normalizzate). */
      attivi: Shaped<string[]>
      /** File toccati da Claude in questa sessione, i più recenti in fondo. */
      toccati: Shaped<Toccato[]>
      /** Stato Git per file: chiave normalizzata → lettera e percorso. */
      git: Shaped<Record<string, StatoFile>>
      /** Contatore che fa ridisegnare l'albero quando i file cambiano. */
      giro: number
    }
  }
}
