# Explorer progetto

Pannello per l'app Claude (scheda Code) che mostra, accanto alla chat, l'albero di cartelle e file della cartella su cui lavora la sessione, come l'Explorer di VS Code.

- Le cartelle si aprono e chiudono con un clic.
- In cima, l'elenco dei file con modifiche non ancora salvate su GitHub (stato di Git): M modificato, N nuovo, D eliminato. Ogni nome è un link che apre il file.
- Il file su cui Claude sta scrivendo in quel momento è evidenziato con ✎.
- Una cartella chiusa che contiene modifiche ha un pallino •.
- Si aggiorna da solo ogni 4 secondi e dopo ogni modifica di Claude.

Comando: `/explorer` riapre il pannello se l'hai chiuso.
