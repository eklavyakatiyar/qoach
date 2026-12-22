import { useEffect, useMemo, useRef, useState } from 'react'
import { InstallQoach } from './components/InstallQoach'
import LessonReader from './components/LessonReader'
import { LabSuite } from './components/LabSuite'
import { SyntheticChart } from './components/SyntheticChart'
import { lessonById, lessons, moduleNames } from './data/lessons'
import { sources } from './data/sources'
import { downloadText, emptyState, journalCsv, loadState, parseBackup, saveState, STORAGE_KEY } from './lib/persistence'
import type { AppState, AssignmentState, ImportedColumnMapping, ImportedDataset, JournalEntry, LessonContent, LessonProgress, NavView, SavedAttempt, SimpleCandle } from './types'

const navItems: { id: NavView; label: string; mark: string }[] = [
  { id: 'today', label: 'Today', mark: '◐' },
  { id: 'learn', label: 'Learn', mark: '▤' },
  { id: 'practice', label: 'Practice', mark: '⌁' },
  { id: 'journal', label: 'Journal', mark: '✎' },
  { id: 'sources', label: 'Sources', mark: '⌘' },
  { id: 'progress', label: 'Progress', mark: '◌' },
]

const now = () => new Date().toISOString()
const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const statusRank = { 'not-started': 0, started: 1, practised: 2, mastered: 3 } as const

const taskKey = (lesson: LessonContent) => lesson.assignment?.id ?? `local-${lesson.id}`

const taskEvidence = (lesson: LessonContent, detail: string) => {
  const task = lesson.assignment?.deliverable ?? lesson.localTask
  const rubric = lesson.assignment?.rubric ?? lesson.localRubric
  return [detail, `Task: ${task}`, 'Self-check rubric:', ...rubric.map((item) => `- ${item}`)].join('\n')
}

const assignmentText = (lesson: LessonContent) => {
  const assignment = lesson.assignment
  if (!assignment) return `${lesson.localTask}\n\nRubric:\n${lesson.localRubric.map((item) => `- ${item}`).join('\n')}`
  return [
    assignment.title,
    `Purpose: ${assignment.purpose}`,
    `Symbol search: ${assignment.tradingView.symbol}`,
    `Interval: ${assignment.tradingView.interval}`,
    `Date rule: ${assignment.tradingView.dateRule}`,
    `Timezone: ${assignment.tradingView.timezone}`,
    `Session: ${assignment.tradingView.session}`,
    ...assignment.tradingView.instructions.map((item, index) => `${index + 1}. ${item}`),
    `Deliverable: ${assignment.deliverable}`,
    `Rubric: ${assignment.rubric.join('; ')}`,
    `Local alternative: ${assignment.localAlternative}`,
  ].join('\n')
}

function mergeProgress(current: LessonProgress | undefined, patch: Partial<LessonProgress>): LessonProgress {
  return {
    status: current?.status ?? 'not-started',
    incorrectConcepts: current?.incorrectConcepts ?? [],
    ...current,
    ...patch,
  }
}

function maybeMaster(state: AppState, lessonId: string): void {
  const progress = state.progress[lessonId]
  const lesson = lessonById(lessonId)
  if (!progress || !lesson) return
  const localDone = state.assignments[taskKey(lesson)]?.status === 'complete'
  if (statusRank[progress.status] >= statusRank.practised && (progress.lastScore ?? 0) >= 80 && localDone) {
    state.progress[lessonId] = { ...progress, status: 'mastered', masteredAt: progress.masteredAt ?? now() }
  }
}

function App() {
  const loaded = useMemo(loadState, [])
  const [appState, setAppState] = useState<AppState>(loaded.state)
  const [view, setView] = useState<NavView>('today')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return window.localStorage.getItem('qoach-editorial-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const [selectedLessonId, setSelectedLessonId] = useState<string | undefined>(loaded.state.lastLessonId)
  const [selectedPracticeId, setSelectedPracticeId] = useState<string>('02')
  const [storageMessage, setStorageMessage] = useState(loaded.warning ?? '')
  const [notice, setNotice] = useState('')
  const initialSave = useRef(true)

  useEffect(() => {
    if (initialSave.current) { initialSave.current = false; return }
    const result = saveState(appState)
    if (!result.ok) setStorageMessage(result.error)
  }, [appState])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = appState.settings.reducedMotion ? 'true' : 'false'
  }, [appState.settings.reducedMotion])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#202020' : '#fbfbfa')
    try { window.localStorage.setItem('qoach-editorial-theme', theme) } catch { /* The visual preference is optional. */ }
  }, [theme])

  const update = (mutate: (draft: AppState) => void) => {
    setAppState((current) => {
      const draft: AppState = structuredClone(current)
      mutate(draft)
      return draft
    })
  }

  const openLesson = (id: string) => {
    const lesson = lessonById(id)
    if (!lesson) return
    setSelectedLessonId(id)
    setView('learn')
    update((draft) => {
      const existing = draft.progress[id]
      if (!existing || existing.status === 'not-started') {
        draft.progress[id] = mergeProgress(existing, { status: 'started', startedAt: now() })
      }
      draft.lastLessonId = id
    })
  }

  const markPrediction = (id: string, prediction: string, confidence?: 'low' | 'medium' | 'high') => update((draft) => {
    const current = mergeProgress(draft.progress[id], {})
    draft.progress[id] = mergeProgress(current, { status: current.status === 'not-started' ? 'started' : current.status, startedAt: current.startedAt ?? now(), prediction, confidence })
    draft.lastLessonId = id
  })

  const markPractised = (id: string, result: string) => update((draft) => {
    const current = mergeProgress(draft.progress[id], {})
    const nextStatus = statusRank[current.status] < statusRank.practised ? 'practised' : current.status
    draft.progress[id] = mergeProgress(current, { status: nextStatus, startedAt: current.startedAt ?? now(), practisedAt: current.practisedAt ?? now() })
    draft.attempts.unshift({ id: uid('attempt'), lab: lessonById(id)?.lab ?? 'replay', lessonId: id, createdAt: now(), seed: 'interaction', engineVersion: '1.0', settings: {}, inputs: {}, actions: ['practice completed'], result })
    draft.attempts = draft.attempts.slice(0, 100)
    draft.lastLessonId = id
    maybeMaster(draft, id)
  })

  const saveAttempt = (attempt: Omit<SavedAttempt, 'id' | 'createdAt'>) => update((draft) => {
    draft.attempts.unshift({ ...attempt, id: uid('attempt'), createdAt: now() })
    draft.attempts = draft.attempts.slice(0, 100)
  })

  const completeCheck = (id: string, score: number, incorrectConcepts: string[]) => update((draft) => {
    const current = mergeProgress(draft.progress[id], {})
    draft.progress[id] = mergeProgress(current, { status: current.status === 'not-started' ? 'started' : current.status, startedAt: current.startedAt ?? now(), lastScore: score, incorrectConcepts })
    if (incorrectConcepts.length) {
      const immediate = now()
      const later = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
      draft.reviews = draft.reviews.filter((review) => review.lessonId !== id)
      draft.reviews.push({ lessonId: id, reason: incorrectConcepts[0], dueAt: immediate }, { lessonId: id, reason: `Revisit: ${incorrectConcepts[0]}`, dueAt: later })
    }
    maybeMaster(draft, id)
  })

  const completeAssignment = (lesson: LessonContent, detail = 'Local observation saved') => update((draft) => {
    const assignmentId = taskKey(lesson)
    const assignment: AssignmentState = { status: 'complete', notes: taskEvidence(lesson, detail), updatedAt: now() }
    draft.assignments[assignmentId] = assignment
    const current = mergeProgress(draft.progress[lesson.id], {})
    draft.progress[lesson.id] = mergeProgress(current, { status: current.status === 'not-started' ? 'started' : current.status, startedAt: current.startedAt ?? now() })
    maybeMaster(draft, lesson.id)
  })

  const saveImport = (dataset: ImportedDataset) => update((draft) => {
    const existing = draft.imports.find((item) => item.id === dataset.id)
    const next = existing ? draft.imports.map((item) => item.id === dataset.id ? dataset : item) : [dataset, ...draft.imports]
    // Imports are deliberately capped because they share a durable local-only browser profile with journal attachments.
    draft.imports = next.slice(0, 4)
  })

  const deleteImport = (id: string) => update((draft) => { draft.imports = draft.imports.filter((item) => item.id !== id) })

  const openLab = (lesson: LessonContent) => {
    setSelectedPracticeId(lesson.id)
    setView('practice')
  }

  const copyInstructions = async (lesson: LessonContent) => {
    try {
      await navigator.clipboard.writeText(assignmentText(lesson))
      setNotice('Assignment instructions copied locally.')
    } catch {
      setNotice('Copy was unavailable in this browser. The complete instructions remain visible on the lesson.')
    }
  }

  const createJournal = (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => update((draft) => {
    draft.journal.unshift({ ...entry, id: uid('journal'), createdAt: now(), updatedAt: now() })
  })

  const editJournal = (id: string, patch: Partial<JournalEntry>) => update((draft) => {
    const item = draft.journal.find((entry) => entry.id === id)
    if (item) Object.assign(item, patch, { updatedAt: now(), originalPlan: item.originalPlan, originalPrediction: item.originalPrediction })
  })

  const deleteJournal = (id: string) => update((draft) => { draft.journal = draft.journal.filter((entry) => entry.id !== id) })

  const currentLesson = selectedLessonId ? lessonById(selectedLessonId) : undefined
  const practiceLesson = lessonById(selectedPracticeId) ?? lessons[1]
  const startedLessons = Object.values(appState.progress).filter((progress) => statusRank[progress.status] >= statusRank.started).length
  const masteredLessons = Object.values(appState.progress).filter((progress) => progress.status === 'mastered').length

  return (
    <div className={`app-shell ${appState.settings.compactNav ? 'app-shell--compact-nav' : ''}`}>
      <aside className="nav-rail" aria-label="Qoach navigation">
        <button className="wordmark" type="button" onClick={() => setView('today')} aria-label="Qoach home"><span>Q</span><b>Qoach</b><small>Quant Coach · local study notebook</small></button>
        <InstallQoach />
        <button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          <span aria-hidden="true">☼</span><i aria-hidden="true"><b /></i><span aria-hidden="true">☾</span>
        </button>
        <nav>{navItems.map((item) => <button key={item.id} type="button" className={view === item.id ? 'nav-item is-active' : 'nav-item'} onClick={() => setView(item.id)}><span aria-hidden="true">{item.mark}</span><span>{item.label}</span></button>)}</nav>
        <div className="nav-rail__bottom"><span>Local-first</span><span>Simulation only</span><span>{masteredLessons}/24 mastered</span></div>
      </aside>
      <main className="workspace">
        <header className="topbar"><div><span className="topbar__section">{navItems.find((item) => item.id === view)?.label}</span>{notice && <span className="topbar__notice" role="status">{notice}</span>}</div><div className="topbar__meta"><span className="simulation-chip">Simulation</span><span>{startedLessons ? `${startedLessons} lessons opened` : 'Begin with a real decision'}</span></div></header>
        {storageMessage && <div className="storage-banner" role="alert"><strong>Local storage note</strong><span>{storageMessage}</span><button type="button" onClick={() => setStorageMessage('')}>Dismiss</button></div>}
        {view === 'today' && <TodayView appState={appState} onOpenLesson={openLesson} onSelectPractice={(id) => { setSelectedPracticeId(id); setView('practice') }} onPractised={markPractised} onSaveAttempt={saveAttempt} />}
        {view === 'learn' && <LearnView lesson={currentLesson} state={appState} onOpenLesson={openLesson} onBack={() => setSelectedLessonId(undefined)} onPrediction={markPrediction} onCheck={completeCheck} onPractised={markPractised} onSaveAttempt={saveAttempt} onOpenLab={openLab} onCopy={copyInstructions} onCompleteAssignment={completeAssignment} onJournal={(lesson) => { setSelectedLessonId(lesson.id); setView('journal') }} />}
        {view === 'practice' && <PracticeView selected={practiceLesson} imports={appState.imports} onSaveImport={saveImport} onDeleteImport={deleteImport} onSelect={(id) => setSelectedPracticeId(id)} onPractised={markPractised} onSaveAttempt={saveAttempt} onOpenLesson={openLesson} />}
        {view === 'journal' && <JournalView entries={appState.journal} selectedLessonId={selectedLessonId} onAdd={createJournal} onEdit={editJournal} onDelete={deleteJournal} onOpenLesson={openLesson} />}
        {view === 'sources' && <SourcesView onOpenLesson={openLesson} />}
        {view === 'progress' && <ProgressSettingsView state={appState} setState={setAppState} update={update} onOpenLesson={openLesson} onNotice={setNotice} />}
      </main>
    </div>
  )
}

function TodayView({ appState, onOpenLesson, onSelectPractice, onPractised, onSaveAttempt }: { appState: AppState; onOpenLesson: (id: string) => void; onSelectPractice: (id: string) => void; onPractised: (id: string, result: string) => void; onSaveAttempt: (attempt: Omit<SavedAttempt, 'id' | 'createdAt'>) => void }) {
  const returning = Boolean(appState.lastLessonId || Object.keys(appState.progress).length)
  const [stayWithOpening, setStayWithOpening] = useState(!returning)
  const opening = lessonById('02')!
  const last = appState.lastLessonId ? lessonById(appState.lastLessonId) : undefined
  const review = appState.reviews.filter((item) => new Date(item.dueAt).getTime() <= Date.now()).at(0)
  const next = lessons.find((lesson) => !appState.progress[lesson.id] || appState.progress[lesson.id].status === 'not-started')
  if (!returning || stayWithOpening) {
    return <div className="today-page"><section className="today-intro"><div><p className="eyebrow">Start here · about 10 minutes</p><h1>What price do you actually get?</h1><p>You do not need an account, chart feed, or prior market knowledge. Make one decision, watch it execute, then name the detail that changed the result.</p></div><div className="today-intro__path"><span>Predict</span><i>→</i><span>Simulate</span><i>→</i><span>Explain</span></div></section><LabSuite lesson={opening} onPractised={(result) => { setStayWithOpening(true); onPractised(opening.id, result) }} onSaveAttempt={onSaveAttempt} /><section className="today-next"><div><h2>Want the explanation first?</h2><p>Start the lesson to meet bid, ask, spread and executable price in plain language, then come back to this same experiment.</p><button type="button" className="button-primary" onClick={() => onOpenLesson('02')}>Teach me bid, ask and spread</button></div><div><h2>First principles, not tips</h2><p>A profitable simulated run is never mastery. Qoach tracks separate evidence for starting, practicing and explaining a new case.</p></div></section></div>
  }
  return <div className="today-page"><section className="today-returning"><div><p className="eyebrow">Welcome back</p><h1>Pick up one clear thread.</h1><p>Everything below is stored in this browser only. External work is always optional.</p></div><div className="today-stats"><span><b>{Object.values(appState.progress).filter((item) => item.status === 'mastered').length}</b> mastered</span><span><b>{appState.journal.length}</b> reflections</span><span><b>{appState.attempts.length}</b> saved traces</span></div></section><div className="today-cards"><article><span>Continue</span><h2>{last?.question ?? 'Opening spread experiment'}</h2><p>{last?.nextAction ?? 'Run the two-sided market experiment.'}</p><button type="button" className="button-primary" onClick={() => onOpenLesson(last?.id ?? '02')}>Resume lesson</button></article><article><span>Review</span><h2>{review ? 'Fresh error drill queued' : 'No urgent review yet'}</h2><p>{review ? `${review.reason} Try the same concept with new numbers; this is not a penalty.` : 'Complete one check and Qoach will surface a fresh variant of mistakes.'}</p><button type="button" onClick={() => onOpenLesson(review?.lessonId ?? '02')}>{review ? 'Review now' : 'Practise spread'}</button></article><article><span>Recommended next</span><h2>{next?.question ?? 'Capstone research note'}</h2><p>{next?.outcome ?? 'Make a reproducible evidence note from a frozen rule.'}</p><button type="button" onClick={() => onOpenLesson(next?.id ?? '22')}>Open next skill</button></article></div><section className="quick-practice"><div><h2>10-minute quick practice</h2><p>Choose an engine. Each changes outcomes; none sends an order anywhere.</p></div><div><button type="button" onClick={() => onSelectPractice('02')}>Cross a spread</button><button type="button" onClick={() => onSelectPractice('15')}>Calculate a tick</button><button type="button" onClick={() => onSelectPractice('07')}>Mark a blind range</button></div></section></div>
}

function LearnView({ lesson, state, onOpenLesson, onBack, onPrediction, onCheck, onPractised, onSaveAttempt, onOpenLab, onCopy, onCompleteAssignment, onJournal }: { lesson?: LessonContent; state: AppState; onOpenLesson: (id: string) => void; onBack: () => void; onPrediction: (id: string, prediction: string, confidence?: 'low' | 'medium' | 'high') => void; onCheck: (id: string, score: number, incorrect: string[]) => void; onPractised: (id: string, result: string) => void; onSaveAttempt: (attempt: Omit<SavedAttempt, 'id' | 'createdAt'>) => void; onOpenLab: (lesson: LessonContent) => void; onCopy: (lesson: LessonContent) => void; onCompleteAssignment: (lesson: LessonContent, detail?: string) => void; onJournal: (lesson: LessonContent) => void }) {
  const [search, setSearch] = useState('')
  if (lesson) {
    const progress = state.progress[lesson.id]
    return <div className="reader-page"><button type="button" className="back-link" onClick={onBack}>← Curriculum</button><LessonReader lesson={lesson} status={progress?.status} savedPrediction={progress?.prediction} savedConfidence={progress?.confidence} sources={sources} lab={<LabSuite lesson={lesson} onPractised={(result) => onPractised(lesson.id, result)} onSaveAttempt={onSaveAttempt} />} onStart={() => onOpenLesson(lesson.id)} onPredictionSave={onPrediction} onCheckComplete={onCheck} onOpenLab={onOpenLab} onOpenExternalAssignment={() => {}} onCopyAssignment={onCopy} onUseLocalAlternative={onOpenLab} onSaveObservation={(selected) => onCompleteAssignment(selected, 'Observation saved from lesson task.')} onOpenJournal={onJournal} /></div>
  }
  const filtered = lessons.filter((item) => `${item.number} ${item.title} ${item.question} ${item.skills.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="learn-page"><section className="learn-hero"><div><p className="eyebrow">24 lessons · first principles to futures simulation</p><h1>Learn in sequence. Browse ahead honestly.</h1><p>“Practised” requires changing a model. “Mastered” requires practice, 80%+ on the current check, and a task saved with its rubric.</p></div><label>Search curriculum<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="e.g. tick, candle, margin" /></label></section>{moduleNames.map((module) => { const moduleLessons = filtered.filter((item) => item.module === module); if (!moduleLessons.length) return null; return <section className="module-section" key={module}><div className="module-section__head"><h2>{module}</h2><span>{moduleLessons.length} lessons</span></div><div className="lesson-grid">{moduleLessons.map((item) => { const progress = state.progress[item.id]; return <button type="button" key={item.id} className="lesson-card" onClick={() => onOpenLesson(item.id)}><span className={`lesson-card__status lesson-card__status--${progress?.status ?? 'not-started'}`}>{String(item.number).padStart(2, '0')} · {progress?.status ?? 'not started'}</span><h3>{item.question}</h3><p>{item.outcome}</p><footer><span>{item.minutes} min</span><span>{item.prerequisites.length ? item.prerequisites.join(', ') : 'No prerequisites'}</span></footer></button> })}</div></section>})}</div>
}

type CsvPreview = { headers: string[]; rows: string[][]; fileName: string }
const maxImportedBars = 750

const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []
  let field = ''
  let row: string[] = []
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]
    if (char === '"' && quoted && next === '"') { field += '"'; index += 1 }
    else if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) { row.push(field); field = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') index += 1
      row.push(field); if (row.some((item) => item.trim())) rows.push(row); row = []; field = ''
    } else field += char
  }
  row.push(field); if (row.some((item) => item.trim())) rows.push(row)
  return rows
}

function ImportPanel({ imports, onSave, onDelete }: { imports: ImportedDataset[]; onSave: (dataset: ImportedDataset) => void; onDelete: (id: string) => void }) {
  const [preview, setPreview] = useState<CsvPreview | null>(null)
  const [mapping, setMapping] = useState<ImportedColumnMapping>({ at: '', open: '', high: '', low: '', close: '', volume: '' })
  const [error, setError] = useState('')
  const [bars, setBars] = useState<SimpleCandle[]>([])
  const [draftId, setDraftId] = useState<string | null>(null)
  const [activeImportId, setActiveImportId] = useState('')
  const activeImport = imports.find((item) => item.id === activeImportId) ?? imports[0]
  const displayedBars = bars.length ? bars : activeImport?.bars ?? []
  useEffect(() => {
    if (activeImportId && imports.some((item) => item.id === activeImportId)) return
    setActiveImportId(imports[0]?.id ?? '')
  }, [activeImportId, imports])
  const receive = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 1_000_000) { setError('For durable local storage, choose a CSV below 1 MB and 750 candles. Nothing was retained.'); return }
    try {
      const parsed = parseCsv(await file.text())
      if (parsed.length < 2) { setError('The file needs a header row and at least one data row.'); return }
      if (parsed.length - 1 > maxImportedBars) { setError(`This local-first importer retains up to ${maxImportedBars} candles. Export a smaller time window; nothing was retained.`); return }
      const headers = parsed[0].map((header) => header.trim())
      setPreview({ headers, rows: parsed.slice(1), fileName: file.name })
      const match = (choices: string[]) => headers.find((header) => choices.includes(header.toLowerCase())) ?? ''
      setMapping({ at: match(['time', 'timestamp', 'date', 'datetime']), open: match(['open', 'o']), high: match(['high', 'h']), low: match(['low', 'l']), close: match(['close', 'c']), volume: match(['volume', 'v']) })
      setBars([]); setDraftId(uid('import')); setError('')
    } catch { setError('Qoach could not read this text file.') }
  }
  const validate = () => {
    if (!preview) return
    const required = [mapping.at, mapping.open, mapping.high, mapping.low, mapping.close]
    if (required.some((item) => !item)) { setError('Map time, open, high, low and close before validating.'); return }
    const indexes = Object.fromEntries(Object.entries(mapping).map(([key, header]) => [key, preview.headers.indexOf(header)])) as Record<keyof ImportedColumnMapping, number>
    const seen = new Set<string>()
    const nextBars: SimpleCandle[] = []
    for (let rowIndex = 0; rowIndex < preview.rows.length; rowIndex += 1) {
      const row = preview.rows[rowIndex]
      const at = row[indexes.at]?.trim()
      const openCell = row[indexes.open]?.trim()
      const highCell = row[indexes.high]?.trim()
      const lowCell = row[indexes.low]?.trim()
      const closeCell = row[indexes.close]?.trim()
      const volumeCell = indexes.volume >= 0 ? row[indexes.volume]?.trim() : '0'
      const open = Number(openCell)
      const high = Number(highCell)
      const low = Number(lowCell)
      const close = Number(closeCell)
      const volume = Number(volumeCell)
      if (!at || Number.isNaN(Date.parse(at))) { setError(`Row ${rowIndex + 2}: timestamp is malformed.`); return }
      if (seen.has(at)) { setError(`Row ${rowIndex + 2}: duplicate timestamp ${at}.`); return }
      if (![openCell, highCell, lowCell, closeCell, volumeCell].every((item) => item !== '') || ![open, high, low, close, volume].every(Number.isFinite)) { setError(`Row ${rowIndex + 2}: use finite numeric values in every mapped field.`); return }
      if (volume < 0 || low > high || low > Math.min(open, close) || high < Math.max(open, close)) { setError(`Row ${rowIndex + 2}: inconsistent OHLC or negative volume.`); return }
      seen.add(at); nextBars.push({ id: `import-${rowIndex}`, at, open, high, low, close, volume })
    }
    nextBars.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    const id = draftId ?? uid('import')
    const existing = imports.find((item) => item.id === id)
    onSave({ id, fileName: preview.fileName, createdAt: existing?.createdAt ?? now(), updatedAt: now(), headers: preview.headers, mapping: { ...mapping }, bars: nextBars, dataStatus: 'untrusted local import' })
    setBars(nextBars); setDraftId(id); setActiveImportId(id); setError('')
  }
  const downloadTemplate = () => downloadText('qoach-candles-template.csv', 'timestamp,open,high,low,close,volume\n2026-02-02T09:15:00+05:30,100,101,99.5,100.5,1200\n', 'text/csv')
  return <section className="import-panel"><div><p className="eyebrow">Local CSV observation</p><h2>Bring your own bars, carefully</h2><p>Qoach never uploads this data or calls it verified history. A validated set of up to {maxImportedBars} candles is retained in this browser profile and its JSON backup; inspect provenance, timezone and missing intervals before drawing conclusions.</p></div>{imports.length > 0 && <div className="import-library" aria-label="Saved local imports"><strong>Saved local imports</strong>{imports.map((item) => <div key={item.id}><button type="button" className={activeImport?.id === item.id ? 'is-active' : ''} onClick={() => { setActiveImportId(item.id); setBars([]) }}>{item.fileName} · {item.bars.length} bars</button><button type="button" onClick={() => { onDelete(item.id); if (activeImportId === item.id) setActiveImportId('') }}>Delete</button></div>)}</div>}<div className="import-panel__actions"><label className="button-secondary">Choose CSV<input type="file" accept=".csv,text/csv" onChange={(event) => void receive(event.target.files?.[0])} /></label><button type="button" onClick={downloadTemplate}>Download sample template</button></div>{preview && <><p className="data-status">Previewing {preview.fileName} · {preview.rows.length} rows to validate</p><div className="mapping-grid">{(Object.keys(mapping) as (keyof ImportedColumnMapping)[]).map((key) => <label key={key}>{key}<select value={mapping[key]} onChange={(event) => setMapping({ ...mapping, [key]: event.target.value })}><option value="">Select column</option>{preview.headers.map((header) => <option key={header} value={header}>{header}</option>)}</select></label>)}</div><button type="button" className="button-primary" onClick={validate}>Validate and retain local bars</button><div className="csv-preview"><table><thead><tr>{preview.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{preview.rows.slice(0, 5).map((row, rowIndex) => <tr key={rowIndex}>{preview.headers.map((_, index) => <td key={index}>{row[index]}</td>)}</tr>)}</tbody></table></div></>}{error && <p className="callout callout--warning">{error}</p>}{displayedBars.length > 0 && <><p className="save-success">Validated {displayedBars.length} local bars. Storage warnings in the top bar override this status; export a backup to carry the dataset elsewhere.</p><SyntheticChart candles={displayedBars} title={activeImport && !bars.length ? `Untrusted local import · ${activeImport.fileName}` : 'Untrusted local import · current validation'} /></>}</section>
}

function PracticeView({ selected, imports, onSaveImport, onDeleteImport, onSelect, onPractised, onSaveAttempt, onOpenLesson }: { selected: LessonContent; imports: ImportedDataset[]; onSaveImport: (dataset: ImportedDataset) => void; onDeleteImport: (id: string) => void; onSelect: (id: string) => void; onPractised: (id: string, result: string) => void; onSaveAttempt: (attempt: Omit<SavedAttempt, 'id' | 'createdAt'>) => void; onOpenLesson: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const labs = lessons.filter((lesson) => `${lesson.title} ${lesson.question} ${lesson.lab}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="practice-page"><section className="practice-header"><div><p className="eyebrow">Deterministic labs · inputs change outputs</p><h1>Practice an idea, then keep its trace.</h1><p>Every lab is synthetic or explicitly source-backed. None connects to a broker, account or live order interface.</p></div><label>Find a lab<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="spread, replay, margin…" /></label></section><div className="practice-layout"><aside className="practice-list"><h2>Labs</h2>{labs.map((lesson) => <button type="button" key={lesson.id} className={selected.id === lesson.id ? 'is-selected' : ''} onClick={() => onSelect(lesson.id)}><span>{String(lesson.number).padStart(2, '0')}</span><div><b>{lesson.title}</b><small>{lesson.lab.replace('-', ' ')}</small></div></button>)}</aside><section className="practice-main"><div className="practice-main__head"><div><p className="eyebrow">Lesson {String(selected.number).padStart(2, '0')}</p><h2>{selected.question}</h2></div><button type="button" onClick={() => onOpenLesson(selected.id)}>Read lesson</button></div><LabSuite lesson={selected} onPractised={(result) => onPractised(selected.id, result)} onSaveAttempt={onSaveAttempt} /></section></div><ImportPanel imports={imports} onSave={onSaveImport} onDelete={onDeleteImport} /></div>
}

function JournalView({ entries, selectedLessonId, onAdd, onEdit, onDelete, onOpenLesson }: { entries: JournalEntry[]; selectedLessonId?: string; onAdd: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void; onEdit: (id: string, patch: Partial<JournalEntry>) => void; onDelete: (id: string) => void; onOpenLesson: (id: string) => void }) {
  const [lessonFilter, setLessonFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [scenarioFilter, setScenarioFilter] = useState('')
  const [contractFilter, setContractFilter] = useState('')
  const [errorTypeFilter, setErrorTypeFilter] = useState('')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState({ lessonId: selectedLessonId ?? '', scenario: '', contract: '', errorType: '', originalPlan: '', reflection: '', calculatedResult: '', originalPrediction: '', screenshotName: '', screenshotData: '' })
  const [editing, setEditing] = useState<string | null>(null)
  useEffect(() => { if (selectedLessonId) setDraft((current) => ({ ...current, lessonId: selectedLessonId })) }, [selectedLessonId])
  const scenarios = Array.from(new Set(entries.map((entry) => entry.scenario).filter((value): value is string => Boolean(value)))).sort()
  const contracts = Array.from(new Set(entries.map((entry) => entry.contract).filter((value): value is string => Boolean(value)))).sort()
  const errorTypes = Array.from(new Set(entries.map((entry) => entry.errorType).filter((value): value is string => Boolean(value)))).sort()
  const visible = entries.filter((entry) => (!lessonFilter || entry.lessonId === lessonFilter)
    && (!dateFilter || entry.createdAt.slice(0, 10) === dateFilter)
    && (!scenarioFilter || entry.scenario === scenarioFilter)
    && (!contractFilter || entry.contract === contractFilter)
    && (!errorTypeFilter || entry.errorType === errorTypeFilter)
    && (!query || `${entry.reflection} ${entry.scenario} ${entry.contract} ${entry.errorType} ${entry.calculatedResult}`.toLowerCase().includes(query.toLowerCase())))
  const add = () => {
    if (!draft.reflection.trim()) return
    if (editing) { onEdit(editing, draft); setEditing(null) } else onAdd(draft)
    setDraft({ lessonId: selectedLessonId ?? '', scenario: '', contract: '', errorType: '', originalPlan: '', reflection: '', calculatedResult: '', originalPrediction: '', screenshotName: '', screenshotData: '' })
  }
  const attach = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 800_000) { window.alert('For local storage safety, choose an image under 800 KB or save the observation without it.'); return }
    const reader = new FileReader()
    reader.onload = () => setDraft((current) => ({ ...current, screenshotName: file.name, screenshotData: typeof reader.result === 'string' ? reader.result : '' }))
    reader.readAsDataURL(file)
  }
  return <div className="journal-page"><section className="journal-head"><div><p className="eyebrow">Private local notes</p><h1>Keep the original decision visible.</h1><p>Edit your reflection freely. Qoach preserves the original plan and prediction so the outcome cannot rewrite your memory.</p></div><div className="journal-filters"><label>Lesson<select value={lessonFilter} onChange={(event) => setLessonFilter(event.target.value)}><option value="">All lessons</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.id} · {lesson.title}</option>)}</select></label><label>Date<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label><label>Scenario<select value={scenarioFilter} onChange={(event) => setScenarioFilter(event.target.value)}><option value="">All scenarios</option>{scenarios.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Contract<select value={contractFilter} onChange={(event) => setContractFilter(event.target.value)}><option value="">All contracts</option>{contracts.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Error type<select value={errorTypeFilter} onChange={(event) => setErrorTypeFilter(event.target.value)}><option value="">All error types</option>{errorTypes.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Find note<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="result or reflection" /></label></div></section><section className="journal-composer"><h2>{editing ? 'Edit reflection' : 'Save a reflection'}</h2><div className="composer-grid"><label>Lesson<select value={draft.lessonId} onChange={(event) => setDraft({ ...draft, lessonId: event.target.value })}><option value="">No lesson / free note</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.id} · {lesson.title}</option>)}</select></label><label>Scenario<input value={draft.scenario} onChange={(event) => setDraft({ ...draft, scenario: event.target.value })} placeholder="e.g. failed breakout" /></label><label>Contract<input value={draft.contract} onChange={(event) => setDraft({ ...draft, contract: event.target.value })} placeholder="e.g. fictional MES-style" /></label><label>Error type<input value={draft.errorType} onChange={(event) => setDraft({ ...draft, errorType: event.target.value })} placeholder="e.g. points vs ticks" /></label></div><label>Original plan / decision<textarea value={draft.originalPlan} disabled={Boolean(editing)} onChange={(event) => setDraft({ ...draft, originalPlan: event.target.value })} placeholder="Write before outcome where possible. This becomes read-only when editing." /></label><label>Reflection<textarea value={draft.reflection} onChange={(event) => setDraft({ ...draft, reflection: event.target.value })} placeholder="What did the result change in your reasoning?" /></label><div className="composer-grid"><label>Calculated result<input value={draft.calculatedResult} onChange={(event) => setDraft({ ...draft, calculatedResult: event.target.value })} placeholder="e.g. −₹1.00 before fees" /></label><label>Original prediction<input value={draft.originalPrediction} disabled={Boolean(editing)} onChange={(event) => setDraft({ ...draft, originalPrediction: event.target.value })} placeholder="e.g. ₹0.00" /></label><label className="screenshot-input">Optional local screenshot <input type="file" accept="image/*" onChange={(event) => void attach(event.target.files?.[0])} /><small>Stored in browser data; large images can exhaust storage. You can delete it below.</small></label></div>{draft.screenshotData && <div className="screenshot-preview"><img src={draft.screenshotData} alt="Selected journal attachment preview" /><button type="button" onClick={() => setDraft({ ...draft, screenshotName: '', screenshotData: '' })}>Delete attachment</button></div>}<div className="button-row"><button type="button" className="button-primary" disabled={!draft.reflection.trim()} onClick={add}>{editing ? 'Save reflection edit' : 'Save observation'}</button>{editing && <button type="button" onClick={() => { setEditing(null); setDraft({ lessonId: selectedLessonId ?? '', scenario: '', contract: '', errorType: '', originalPlan: '', reflection: '', calculatedResult: '', originalPrediction: '', screenshotName: '', screenshotData: '' }) }}>Cancel edit</button>}</div></section><section className="journal-list"><h2>{visible.length ? `${visible.length} saved observation${visible.length === 1 ? '' : 's'}` : 'No saved observations yet'}</h2>{visible.length ? visible.map((entry) => <article key={entry.id}><header><div><span>{entry.lessonId ? `Lesson ${entry.lessonId}` : 'Free note'}</span><time>{new Date(entry.createdAt).toLocaleString()}</time></div><div><button type="button" onClick={() => { setEditing(entry.id); setDraft({ lessonId: entry.lessonId ?? '', scenario: entry.scenario ?? '', contract: entry.contract ?? '', errorType: entry.errorType ?? '', originalPlan: entry.originalPlan ?? '', reflection: entry.reflection, calculatedResult: entry.calculatedResult ?? '', originalPrediction: entry.originalPrediction ?? '', screenshotName: entry.screenshotName ?? '', screenshotData: entry.screenshotData ?? '' }) }}>Edit reflection</button><button type="button" onClick={() => onDelete(entry.id)}>Delete</button></div></header><dl><div><dt>Original plan</dt><dd>{entry.originalPlan || '—'}</dd></div><div><dt>Reflection</dt><dd>{entry.reflection}</dd></div><div><dt>Result</dt><dd>{entry.calculatedResult || '—'}</dd></div><div><dt>Tags</dt><dd>{[entry.scenario, entry.contract, entry.errorType].filter(Boolean).join(' · ') || '—'}</dd></div></dl>{entry.screenshotData && <div className="journal-thumb"><img src={entry.screenshotData} alt={entry.screenshotName ?? 'Journal attachment'} /><button type="button" onClick={() => onEdit(entry.id, { screenshotData: '', screenshotName: '' })}>Delete screenshot</button></div>}{entry.lessonId && <button type="button" className="text-button" onClick={() => onOpenLesson(entry.lessonId!)}>Open linked lesson →</button>}</article>) : <p className="empty-state">Start with the opening experiment. Save one observation about the price you used first; future notes will stay filterable here.</p>}</section></div>
}

function SourcesView({ onOpenLesson }: { onOpenLesson: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [publisher, setPublisher] = useState('')
  const [level, setLevel] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const types = Array.from(new Set(sources.map((source) => source.sourceType)))
  const publishers = Array.from(new Set(sources.map((source) => source.institution))).sort()
  const sourceLevel = (lessonIds: string[]) => {
    const numbers = lessonIds.map(Number)
    const foundation = numbers.some((number) => number <= 12)
    const advanced = numbers.some((number) => number >= 13)
    return foundation && advanced ? 'Across the path' : foundation ? 'Foundation & mechanics' : 'Futures, research & options'
  }
  const levels = ['Foundation & mechanics', 'Futures, research & options', 'Across the path']
  const filtered = sources.filter((source) => `${source.title} ${source.institution} ${source.claim} ${source.lessons.join(' ')}`.toLowerCase().includes(query.toLowerCase())
    && (!type || source.sourceType === type)
    && (!publisher || source.institution === publisher)
    && (!level || sourceLevel(source.lessons) === level)
    && (!freeOnly || source.access.toLowerCase().includes('free')))
  return <div className="sources-page"><section className="sources-hero"><div><p className="eyebrow">Build-time source registry</p><h1>Use the source responsible for the rule.</h1><p>Each card records scope, jurisdiction, checked date, access limits and why it belongs beside a lesson. Qoach never fetches or republishes source material at runtime.</p></div><div className="source-filters"><label>Search topic<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="orders, MES, replay…" /></label><label>Publisher<select value={publisher} onChange={(event) => setPublisher(event.target.value)}><option value="">All publishers</option>{publishers.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>Learning stage<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="">All levels</option>{levels.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>Evidence type<select value={type} onChange={(event) => setType(event.target.value)}><option value="">All types</option>{types.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label><input type="checkbox" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} /> Free access noted</label></div></section><p className="sources-count">{filtered.length} registry entries · source facts may change; re-check dated contract rules before real-world use.</p><div className="source-list">{filtered.map((source) => <article key={source.id}><header><span className={`verification verification--${source.verification.replace(' ', '-')}`}>{source.verification}</span><span>{source.sourceType} · {source.jurisdiction} · {sourceLevel(source.lessons)}</span></header><h2>{source.title}</h2><p className="source-inst">{source.institution}</p><p>{source.claim}</p><dl><div><dt>Applicable scope</dt><dd>{source.applicableDate}</dd></div><div><dt>Checked</dt><dd>{source.checkedDate}</dd></div><div><dt>Access / limits</dt><dd>{source.access}</dd></div><div><dt>Use it when</dt><dd>{source.useWhen}</dd></div></dl><footer><a href={source.url} target="_blank" rel="noreferrer">Open relevant source ↗</a><div>{source.lessons.map((id) => <button type="button" key={id} onClick={() => onOpenLesson(id)}>Lesson {id}</button>)}</div></footer></article>)}</div>{!filtered.length && <p className="empty-state">No source card matches that filter. Try a publisher, level, lesson number or evidence type.</p>}</div>
}

function ProgressSettingsView({ state, setState, update, onOpenLesson, onNotice }: { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; update: (mutate: (draft: AppState) => void) => void; onOpenLesson: (id: string) => void; onNotice: (message: string) => void }) {
  const [restore, setRestore] = useState<{ state: AppState; summary: string } | null>(null)
  const [restoreError, setRestoreError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const readRestore = async (file: File | undefined) => {
    if (!file) return
    const result = parseBackup(await file.text())
    if (!result.ok) { setRestoreError(result.error); setRestore(null); return }
    setRestore({ state: result.state, summary: `${result.state.journal.length} journal entries, ${Object.keys(result.state.progress).length} lesson records, ${result.state.attempts.length} saved attempts, ${result.state.imports.length} retained imports` })
    setRestoreError('')
  }
  const statusCounts = ['not-started', 'started', 'practised', 'mastered'].map((status) => ({ status, count: lessons.filter((lesson) => (state.progress[lesson.id]?.status ?? 'not-started') === status).length }))
  return <div className="progress-page"><section className="progress-head"><div><p className="eyebrow">Evidence, not streaks</p><h1>Progress and local settings</h1><p>Mastered means: practice completed + at least 80% on that lesson’s current check + an external or local task saved with its rubric.</p></div><div className="progress-counts">{statusCounts.map(({ status, count }) => <span key={status}><b>{count}</b>{status.replace('-', ' ')}</span>)}</div></section><section className="skill-progress"><h2>Curriculum evidence</h2><div>{lessons.map((lesson) => { const p = state.progress[lesson.id]; return <button type="button" key={lesson.id} onClick={() => onOpenLesson(lesson.id)}><span className={`progress-dot progress-dot--${p?.status ?? 'not-started'}`} /><b>{String(lesson.number).padStart(2, '0')}</b><span>{lesson.title}</span><small>{p?.status ?? 'not started'}{p?.lastScore !== undefined ? ` · ${p.lastScore}% check` : ''}</small></button> })}</div></section><section className="review-panel"><h2>Review queue</h2>{state.reviews.length ? <ul>{state.reviews.sort((a, b) => a.dueAt.localeCompare(b.dueAt)).map((review, index) => <li key={`${review.lessonId}-${index}`}><span>{new Date(review.dueAt).toLocaleDateString()}</span><p>{review.reason}</p><button type="button" onClick={() => onOpenLesson(review.lessonId)}>Fresh variant</button></li>)}</ul> : <p className="empty-state">No review history yet. Complete a check; missed concepts will return with fresh numbers next session and again after a few days.</p>}</section><section className="saved-traces"><h2>Recent saved traces</h2>{state.attempts.length ? <div>{state.attempts.slice(0, 8).map((attempt) => <details key={attempt.id}><summary><span>{new Date(attempt.createdAt).toLocaleString()}</span><b>{attempt.lab.replace('-', ' ')}</b><strong>{attempt.result}</strong></summary><dl><div><dt>Seed / engine</dt><dd>{attempt.seed} · v{attempt.engineVersion}</dd></div><div><dt>Inputs</dt><dd><code>{JSON.stringify(attempt.inputs)}</code></dd></div><div><dt>Actions</dt><dd>{attempt.actions.join(' → ') || 'No action trace'}</dd></div></dl>{attempt.lessonId && <button type="button" onClick={() => onOpenLesson(attempt.lessonId!)}>Reopen linked lesson</button>}</details>)}</div> : <p className="empty-state">Save a lab result to keep its seed, settings, inputs and action trace here.</p>}</section><section className="capstone-card"><div><span>Capstone · Lesson 22</span><h2>Printable research note</h2><p>Generate it in the hypothesis lab after you freeze assumptions. It separates manual decisions from automated event counts, records costs/drawdown, and grades reproducibility rather than profit.</p></div><button type="button" className="button-primary" onClick={() => onOpenLesson('22')}>Open capstone</button></section><section className="settings-grid"><article><h2>Local data</h2><p>Qoach saves progress, journal, attempts, assignments, retained local imports, settings and backup metadata in this browser’s local storage. Clearing browser site data clears it too. Nothing is uploaded.</p><div className="button-row"><button type="button" onClick={() => { downloadText('qoach-backup-v2.json', JSON.stringify(state, null, 2), 'application/json'); onNotice('Local JSON backup downloaded.') }}>Export backup JSON</button><button type="button" onClick={() => { downloadText('qoach-journal.csv', journalCsv(state.journal), 'text/csv'); onNotice('Journal CSV downloaded with spreadsheet-formula protection.') }}>Export journal CSV</button><label className="button-secondary">Preview restore<input type="file" accept=".json,application/json" onChange={(event) => void readRestore(event.target.files?.[0])} /></label></div>{restoreError && <p className="callout callout--warning">{restoreError}</p>}{restore && <div className="restore-preview"><strong>Backup preview</strong><p>{restore.summary}</p><p>Replacement will overwrite this browser’s current Qoach data only after confirmation.</p><button type="button" className="button-primary" onClick={() => { setState(restore.state); setRestore(null); onNotice('Backup restored into this local profile.') }}>Confirm replace local data</button><button type="button" onClick={() => setRestore(null)}>Cancel</button></div>}</article><article><h2>Study settings</h2><label className="setting-toggle"><input type="checkbox" checked={state.settings.reducedMotion} onChange={(event) => update((draft) => { draft.settings.reducedMotion = event.target.checked })} /> Reduce motion</label><label className="setting-toggle"><input type="checkbox" checked={state.settings.compactNav} onChange={(event) => update((draft) => { draft.settings.compactNav = event.target.checked })} /> Compact navigation rail</label><p>Keyboard focus is visible throughout. Charts have controls, keyboard shortcuts and a table alternative.</p></article><article className="reset-card"><h2>Reset this local profile</h2><p>This erases Qoach data from this browser. Export a backup first if you want to keep it.</p>{confirmReset ? <div><p><strong>Confirm: permanently clear this browser’s Qoach profile?</strong></p><button type="button" className="danger-button" onClick={() => { window.localStorage.removeItem(STORAGE_KEY); setState(emptyState()); setConfirmReset(false); onNotice('Local Qoach profile cleared.') }}>Yes, clear local data</button><button type="button" onClick={() => setConfirmReset(false)}>Cancel</button></div> : <button type="button" className="danger-outline" onClick={() => setConfirmReset(true)}>Reset local data…</button>}</article></section></div>
}

export default App
