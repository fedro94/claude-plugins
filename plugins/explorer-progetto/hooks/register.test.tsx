import { expect, test } from 'claude-code/testing'

import { chiave, leggiStatus, linkFile, relativoA, sintesi } from './register'

const RADICE = 'E:\\Progetto'

const PANE = {
  plugin: 'explorer-progetto',
  component: 'Pane',
  requestId: 'explorer',
  props: {
    title: 'Explorer',
    isFocused: false,
    bodyColumns: 50,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const voce = (name: string, kind: 'file' | 'dir') => ({
  name,
  kind,
  size: 0,
  mtimeMs: 0,
  isLink: false,
})

test('chiavi, stato Git e link ai file', async () => {
  expect(chiave('E:\\Progetto\\Src\\App.tsx')).toBe('e:/progetto/src/app.tsx')
  expect(sintesi('??')).toBe('N')
  expect(sintesi(' M')).toBe('M')
  expect(sintesi(' D')).toBe('D')
  expect(leggiStatus('E:/Progetto', ' M src/App.tsx\n?? docs/nuovo.md\n')).toEqual({
    'e:/progetto/src/app.tsx': { l: 'M', p: 'E:/Progetto/src/App.tsx' },
    'e:/progetto/docs/nuovo.md': { l: 'N', p: 'E:/Progetto/docs/nuovo.md' },
  })
  expect(relativoA('E:\\Progetto', 'e:/PROGETTO/src/App.tsx')).toBe('src/App.tsx')
  expect(linkFile('Roadmap [1].md', 'input/Roadmap [1].md')).toBe(
    '[Roadmap \\[1\\].md](<input/Roadmap [1].md>)',
  )
})

test("l'albero mostra prima le cartelle, nasconde node_modules e rende i file cliccabili", async ($, on) => {
  on('session.root', () => ({ value: RADICE }))
  on('fs.list', () => ({
    value: [voce('package.json', 'file'), voce('src', 'dir'), voce('node_modules', 'dir')],
  }))
  on('state.get', (_, e, next) =>
    e.key === 'git'
      ? {
          value: {
            value: {
              shape: 'git-2',
              value: { 'e:/progetto/package.json': { l: 'M', p: 'E:/Progetto/package.json' } },
            },
            version: 1,
          },
        }
      : next(e),
  )

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /^src$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /node_modules/ })).toBeUndefined()
  const file = await ui.find({ type: 'Markdown', text: /package\.json/ })
  expect(file?.text).toContain('(<package.json>)')
  expect(await ui.find({ type: 'Text', text: /^ M$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Modifiche non ancora salvate/ })).toBeDefined()
  await ui.unmount()
})

test('come widget mostra solo il riepilogo', async ($, on) => {
  on('session.root', () => ({ value: RADICE }))
  on('fs.list', () => ({ value: [] }))

  const ui = await $.ui.mount({
    ...PANE,
    props: { ...PANE.props, placement: 'widget' },
    surface: 'desktop',
  })

  expect((await ui.find({ type: 'Text', text: /modificati/ }))?.text).toBe('0 modificati')
  await ui.unmount()
})
