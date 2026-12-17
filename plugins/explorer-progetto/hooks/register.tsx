import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { StatoFile, Toccato } from '../types'

const PANE = 'explorer'
const TITOLO = 'Explorer'
// Cartelle mai mostrate (enormi o interne a Git) e cartelle mostrate spente.
const NASCOSTE = new Set(['.git', 'node_modules'])
const SPENTE = new Set(['dist', '.vite', 'coverage', 'build'])
const MAX_RIGHE = 400
const OGNI_MS = 4000

const aperte = atom({ plugin: 'explorer-progetto', key: 'aperte' } as const, [], {
  shape: 'aperte-1',
})
const attivi = atom({ plugin: 'explorer-progetto', key: 'attivi' } as const, [], {
  shape: 'attivi-1',
})
const toccati = atom({ plugin: 'explorer-progetto', key: 'toccati' } as const, [], {
  shape: 'toccati-1',
})
const git = atom({ plugin: 'explorer-progetto', key: 'git' } as const, {}, { shape: 'git-2' })
const giro = atom({ plugin: 'explorer-progetto', key: 'giro' } as const, 0)

/** Chiave di confronto: barre in avanti, niente barra finale, minuscolo (Windows). */
export const chiave = (p: string) =>
  p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()

const unisci = (cartella: string, nome: string) =>
  `${cartella.replace(/[\\/]+$/, '')}/${nome}`

/** Riduce il codice a due lettere di `git status --porcelain` a una lettera. */
export const sintesi = (codice: string) => {
  if (codice === '??' || codice.includes('A')) return 'N'
  if (codice.includes('D')) return 'D'
  if (codice.includes('R')) return 'R'
  return 'M'
}

/** Legge `git status --porcelain` e restituisce chiave → { lettera, percorso assoluto }. */
export const leggiStatus = (repo: string, stdout: string) => {
  const esito: Record<string, StatoFile> = {}
  for (const riga of stdout.split('\n')) {
    if (riga.length < 4) continue
    let percorso = riga.slice(3).trim()
    if (percorso.includes(' -> ')) percorso = percorso.split(' -> ')[1] ?? percorso
    percorso = percorso.replace(/^"|"$/g, '')
    const assoluto = unisci(repo.replace(/\\/g, '/'), percorso)
    esito[chiave(assoluto)] = { l: sintesi(riga.slice(0, 2)), p: assoluto }
  }
  return esito
}

/** Percorso relativo alla cartella della sessione, con barre in avanti e maiuscole originali. */
export const relativoA = (radice: string, assoluto: string) => {
  const base = radice.replace(/\\/g, '/').replace(/\/+$/, '')
  const pieno = assoluto.replace(/\\/g, '/')
  return pieno.toLowerCase().startsWith(`${base.toLowerCase()}/`)
    ? pieno.slice(base.length + 1)
    : pieno
}

/** Link Markdown a un file: un clic lo apre nel visualizzatore dell'app, come in una risposta. */
export const linkFile = (testo: string, percorso: string) =>
  `[${testo.replace(/[[\]\\]/g, '\\$&')}](<${percorso}>)`

const COLORE: Record<string, 'warning' | 'success' | 'error' | 'suggestion'> = {
  M: 'warning',
  N: 'success',
  D: 'error',
  R: 'suggestion',
}

/** Rilegge lo stato Git dei progetti nella cartella e ridisegna se è cambiato. */
async function aggiorna($: EngineInterface, forza = false) {
    const radice = await $.session.root()
    const repos: string[] = []
    const cima = await $.process
      .run(['git', 'rev-parse', '--show-toplevel'], { cwd: radice, timeoutMs: 10_000 })
      .catch(() => undefined)
    if (cima?.exitCode === 0 && cima.stdout.trim()) {
      repos.push(cima.stdout.trim())
    } else {
      // La cartella della sessione non è un progetto Git: guarda le sottocartelle.
      const voci = await $.fs.list(radice).catch(() => [])
      for (const voce of voci) {
        if (voce.kind !== 'dir' || NASCOSTE.has(voce.name)) continue
        const sotto = unisci(radice, voce.name)
        if (await $.fs.exists(unisci(sotto, '.git')).catch(() => false)) repos.push(sotto)
      }
    }
    let nuovo: Record<string, StatoFile> = {}
    for (const repo of repos) {
      const esito = await $.process
        .run(['git', 'status', '--porcelain=v1', '-uall'], { cwd: repo, timeoutMs: 20_000 })
        .catch(() => undefined)
      if (esito?.exitCode === 0) nuovo = { ...nuovo, ...leggiStatus(repo, esito.stdout) }
    }
    const prima = await read($, git)
    const cambiato = JSON.stringify(prima) !== JSON.stringify(nuovo)
    if (cambiato) await update($, git, () => nuovo)
    if (cambiato || forza) await update($, giro, n => n + 1)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'explorer',
      description: 'Apre il pannello Explorer con cartelle e file del progetto',
    })
    void $.ui.open({ id: PANE, title: TITOLO })
    void aggiorna($).catch(() => {})
    $.clock.every(OGNI_MS, () => {
      void aggiorna($).catch(() => {})
    })

    return next(e)
  })

  on('command.run', { command: 'explorer' }, async $ => {
    await $.ui.open({ id: PANE, title: TITOLO })
    void aggiorna($, true).catch(() => {})

    return { text: 'Pannello Explorer aperto.' }
  })

  // Segna il file su cui Claude scrive mentre lo fa, e dopo lo ricorda.
  on('tool.call', async ($, e, next) => {
    const percorso =
      e.tool === 'Edit' || e.tool === 'Write'
        ? e.file_path
        : e.tool === 'NotebookEdit'
          ? e.notebook_path
          : undefined
    const k = typeof percorso === 'string' ? chiave(percorso) : undefined
    if (k) await update($, attivi, lista => [...lista.filter(x => x !== k), k]).catch(() => {})
    const esito = await next(e)
    if (k && typeof percorso === 'string') {
      const nuovo: Toccato = { chiave: k, percorso, at: Date.now() }
      await update($, attivi, lista => lista.filter(x => x !== k)).catch(() => {})
      await update($, toccati, lista =>
        [...lista.filter(t => t.chiave !== k), nuovo].slice(-50),
      ).catch(() => {})
    }
    if (k || e.tool === 'Bash') void aggiorna($, true).catch(() => {})

    return esito
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Markdown } = $.ui.resolve(e)
    const radice = await $.session.root()
    const [listaAperte, statoGit, listaAttivi, listaToccati] = await Promise.all([
      read($, aperte),
      read($, git),
      read($, attivi),
      read($, toccati),
    ])
    await read($, giro)

    const modificati = Object.keys(statoGit)
    const attiviSet = new Set(listaAttivi)
    const toccatiSet = new Set(listaToccati.map(t => t.chiave))
    const apertiSet = new Set(listaAperte)
    const segnati = [...modificati, ...listaAttivi, ...listaToccati.map(t => t.chiave)]
    const contieneSegnati = (k: string) => segnati.some(s => s.startsWith(`${k}/`))

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column">
          <Text bold>Explorer</Text>
          <Text dimColor>
            {modificati.length} modificati
            {listaAttivi.length > 0 ? ` · Claude scrive in ${listaAttivi.length}` : ''}
          </Text>
        </Box>
      )
    }

    const apriChiudi = (k: string) => () =>
      update($, aperte, lista =>
        lista.includes(k) ? lista.filter(x => x !== k && !x.startsWith(`${k}/`)) : [...lista, k],
      )

    // Albero: si apre solo dentro le cartelle aperte.
    const righe: RenderChildren[] = []
    let tagliate = false
    const scendi = async (cartella: string, livello: number): Promise<void> => {
      const voci = await $.fs.list(cartella).catch(() => [])
      const ordinate = voci
        .filter(v => !NASCOSTE.has(v.name) && (v.kind === 'dir' || v.kind === 'file'))
        .sort((a, b) =>
          a.kind === b.kind ? a.name.localeCompare(b.name, 'it') : a.kind === 'dir' ? -1 : 1,
        )
      for (const voce of ordinate) {
        if (righe.length >= MAX_RIGHE) {
          tagliate = true
          return
        }
        const assoluto = unisci(cartella, voce.name)
        const k = chiave(assoluto)
        const rientro = livello * 2
        if (voce.kind === 'dir') {
          const aperta = apertiSet.has(k)
          const segno = contieneSegnati(k) ? ' •' : ''
          righe.push(
            <Box key={`d:${k}`} paddingLeft={rientro}>
              <Button key={`b:${k}`} plain onPress={apriChiudi(k)}>
                {aperta ? '▾ ' : '▸ '}
                <Text bold={!SPENTE.has(voce.name)} dimColor={SPENTE.has(voce.name)}>
                  {voce.name}
                </Text>
                <Text color="warning">{segno}</Text>
              </Button>
            </Box>,
          )
          if (aperta) await scendi(assoluto, livello + 1)
        } else {
          const lettera = statoGit[k]?.l
          const scrive = attiviSet.has(k)
          // Il nome è un link: un clic apre il file nel visualizzatore dell'app.
          righe.push(
            <Box key={`f:${k}`} paddingLeft={rientro + 2} flexDirection="row">
              {scrive && <Text color="claude">✎ </Text>}
              <Markdown
                key={`m:${k}`}
                text={linkFile(voce.name, relativoA(radice, assoluto))}
                dimColor={!lettera && !scrive && !toccatiSet.has(k)}
              />
              {lettera && <Text color={COLORE[lettera]}> {lettera}</Text>}
              {scrive && <Text color="claude"> Claude sta scrivendo</Text>}
            </Box>,
          )
        }
      }
    }
    await scendi(radice, 0)

    // Elenco dei file modificati, con link che aprono il file.
    const link = (k: string) => {
      const assoluto = statoGit[k]?.p ?? listaToccati.find(t => t.chiave === k)?.percorso ?? k
      const rel = relativoA(radice, assoluto)
      return linkFile(rel.split('/').slice(-2).join('/'), rel)
    }
    const inScrittura = listaAttivi.map(k => `- ✎ ${link(k)}`)
    const daGit = modificati
      .filter(k => !attiviSet.has(k))
      .sort()
      .slice(0, 30)
      .map(k => `- ${statoGit[k]?.l ?? 'M'} · ${link(k)}`)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row">
          <Button key="aggiorna" plain onPress={() => aggiorna($, true)}>
            ↻ Aggiorna
          </Button>
          <Text> </Text>
          <Button key="chiudi" plain onPress={() => update($, aperte, () => [])}>
            ⊟ Chiudi cartelle
          </Button>
        </Box>
        {(inScrittura.length > 0 || daGit.length > 0) && (
          <Box flexDirection="column" marginTop={1}>
            <Text bold>
              Modifiche non ancora salvate su GitHub ({modificati.length})
            </Text>
            <Markdown key="modifiche" text={[...inScrittura, ...daGit].join('\n')} />
            {modificati.length > 30 && (
              <Text dimColor>…e altri {modificati.length - 30}</Text>
            )}
          </Box>
        )}
        <Box flexDirection="column" marginTop={1}>
          <Text bold>{radice.replace(/\\/g, '/').split('/').filter(Boolean).pop()}</Text>
          {righe}
          {tagliate && <Text dimColor>…troppe righe: chiudi qualche cartella</Text>}
        </Box>
        <Box marginTop={1}>
          <Text dimColor>
            M modificato · N nuovo · D eliminato · • dentro ci sono modifiche · ✎ Claude sta
            scrivendo
          </Text>
        </Box>
      </Box>
    )
  })
}
