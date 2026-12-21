import { describe, expect, it } from 'vitest'
import { emptyState, journalCsv, parseBackup } from './persistence'

describe('local backup and journal export', () => {
  it('round-trips a valid versioned backup without inventing data', () => {
    const state = emptyState()
    state.progress['02'] = {
      status: 'practised',
      startedAt: '2026-01-01T09:00:00.000Z',
      practisedAt: '2026-01-01T09:03:00.000Z',
      incorrectConcepts: ['spread'],
    }
    const restored = parseBackup(JSON.stringify(state))
    expect(restored).toEqual({ ok: true, state })
  })

  it('migrates a v1 profile by preserving study history and adding an empty import library', () => {
    const current = emptyState()
    current.journal.push({
      id: 'kept-note', createdAt: '2026-01-01T09:00:00.000Z', updatedAt: '2026-01-01T09:00:00.000Z', reflection: 'Keep this note.',
    })
    const { imports: _imports, ...v1Fields } = current
    const restored = parseBackup(JSON.stringify({ ...v1Fields, version: 1 }))
    expect(restored).toMatchObject({ ok: true, state: { version: 2, imports: [], journal: [{ id: 'kept-note' }] } })
  })

  it('rejects malformed and incompatible backups rather than treating them as current data', () => {
    expect(parseBackup('{')).toMatchObject({ ok: false, error: expect.stringContaining('parse') })
    expect(parseBackup(JSON.stringify({ ...emptyState(), version: 999 }))).toMatchObject({ ok: false, error: expect.stringContaining('valid Qoach v1 or v2') })
    expect(parseBackup(JSON.stringify({ version: 1, progress: {} }))).toMatchObject({ ok: false })
  })

  it('quotes CSV fields and protects spreadsheet formula-like journal text', () => {
    const csv = journalCsv([{
      id: 'journal-1',
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:01.000Z',
      lessonId: '02',
      scenario: 'spread, quote',
      originalPrediction: '=SUM(A1:A2)',
      originalPlan: '+cmd',
      reflection: 'I wrote "bid" first.',
      calculatedResult: '-1.00',
    }])
    expect(csv).toContain('"\'=SUM(A1:A2)"')
    expect(csv).toContain('"\'+cmd"')
    expect(csv).toContain('"\'-1.00"')
    expect(csv).toContain('"I wrote ""bid"" first."')
    expect(csv.split('\n')).toHaveLength(2)
  })
})
