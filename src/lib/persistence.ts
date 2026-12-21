import type { AppState, ImportedDataset, JournalEntry, SimpleCandle } from '../types'

export const STORAGE_KEY = 'qoach.local.v1'

export const emptyState = (): AppState => ({
  version: 2,
  progress: {},
  journal: [],
  attempts: [],
  assignments: {},
  imports: [],
  bookmarks: [],
  settings: { reducedMotion: false, localOnlyNoticeDismissed: false, compactNav: false },
  reviews: [],
})

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const hasCoreState = (value: Record<string, unknown>): boolean => ['progress', 'journal', 'attempts', 'assignments', 'bookmarks', 'settings', 'reviews'].every((key) => key in value)

const validCandle = (value: unknown): value is SimpleCandle => {
  if (!isObject(value)) return false
  return typeof value.id === 'string'
    && typeof value.at === 'string'
    && ['open', 'high', 'low', 'close', 'volume'].every((key) => typeof value[key] === 'number' && Number.isFinite(value[key]))
}

const validImport = (value: unknown): value is ImportedDataset => {
  if (!isObject(value)) return false
  const mapping = value.mapping
  return typeof value.id === 'string'
    && typeof value.fileName === 'string'
    && typeof value.createdAt === 'string'
    && typeof value.updatedAt === 'string'
    && Array.isArray(value.headers)
    && value.headers.every((header) => typeof header === 'string')
    && isObject(mapping)
    && ['at', 'open', 'high', 'low', 'close', 'volume'].every((key) => typeof mapping[key] === 'string')
    && Array.isArray(value.bars)
    && value.bars.every(validCandle)
    && value.dataStatus === 'untrusted local import'
}

const normaliseState = (value: unknown): { state: AppState; migrated: boolean } | null => {
  if (!isObject(value) || !hasCoreState(value)) return null
  if (value.version === 2) {
    if (!Array.isArray(value.imports) || !value.imports.every(validImport)) return null
    // Runtime guards above establish the persisted v2 shape. The remaining
    // fields are preserved verbatim so durable learner history is not dropped.
    return { state: value as unknown as AppState, migrated: false }
  }
  if (value.version === 1) {
    // v1 did not persist local imports. Preserve every v1 field and add the new collection.
    return { state: { ...value, version: 2, imports: [] } as unknown as AppState, migrated: true }
  }
  return null
}

export const loadState = (): { state: AppState; warning?: string } => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { state: emptyState() }
    const parsed: unknown = JSON.parse(raw)
    const result = normaliseState(parsed)
    if (!result) return { state: emptyState(), warning: 'Saved data used an unsupported format, so Qoach started a fresh local profile.' }
    return { state: result.state, warning: result.migrated ? 'Qoach updated your local v1 profile to v2 and added an empty import library. Existing study data was kept.' : undefined }
  } catch {
    return { state: emptyState(), warning: 'Browser storage could not be read. Work will remain visible this session, but may not persist.' }
  }
}

export const saveState = (state: AppState): { ok: true } | { ok: false; error: string } => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { ok: true }
  } catch {
    return { ok: false, error: 'Qoach could not save locally. Check browser storage permissions or free space before closing this tab.' }
  }
}

export const parseBackup = (raw: string): { ok: true; state: AppState } | { ok: false; error: string } => {
  try {
    const value: unknown = JSON.parse(raw)
    const result = normaliseState(value)
    if (!result) return { ok: false, error: 'This file is not a valid Qoach v1 or v2 backup.' }
    return { ok: true, state: result.state }
  } catch {
    return { ok: false, error: 'Qoach could not parse that backup file.' }
  }
}

const csvCell = (value: string | undefined): string => {
  const safe = value ?? ''
  const protectedValue = /^[=+\-@]/.test(safe) ? `'${safe}` : safe
  return `"${protectedValue.replaceAll('"', '""')}"`
}

export const journalCsv = (entries: JournalEntry[]): string => {
  const header = ['created at', 'updated at', 'lesson', 'assignment', 'scenario', 'contract', 'error type', 'original prediction', 'original plan', 'reflection', 'calculated result']
  const rows = entries.map((entry) => [entry.createdAt, entry.updatedAt, entry.lessonId, entry.assignmentId, entry.scenario, entry.contract, entry.errorType, entry.originalPrediction, entry.originalPlan, entry.reflection, entry.calculatedResult].map(csvCell).join(','))
  return [header.map(csvCell).join(','), ...rows].join('\n')
}

export const downloadText = (filename: string, text: string, type: string): void => {
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(new Blob([text], { type }))
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 0)
}
