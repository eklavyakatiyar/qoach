export type LessonStatus = 'not-started' | 'started' | 'practised' | 'mastered'
export type NavView = 'today' | 'learn' | 'practice' | 'journal' | 'sources' | 'progress'
export type Confidence = 'low' | 'medium' | 'high'

export interface SourceRecord {
  id: string
  title: string
  institution: string
  url: string
  section: string
  sourceType: 'exchange rule' | 'regulator' | 'empirical study' | 'explanatory' | 'creator hypothesis' | 'news context' | 'Qoach model'
  jurisdiction: string
  applicableDate: string
  checkedDate: string
  access: string
  verification: 'verified' | 'pending' | 'context only'
  claim: string
  lessons: string[]
  useWhen: string
}

export interface CheckItem {
  id: string
  prompt: string
  options: string[]
  answer: number
  explanation: string
  retryPrompt?: string
}

export interface Assignment {
  id: string
  title: string
  purpose: string
  minutes: number
  prerequisites: string[]
  tradingView: {
    symbol: string
    interval: string
    dateRule: string
    timezone: string
    session: string
    instructions: string[]
  }
  deliverable: string
  rubric: string[]
  localAlternative: string
}

export interface LessonContent {
  id: string
  number: number
  module: string
  title: string
  question: string
  minutes: number
  prerequisites: string[]
  outcome: string
  skills: string[]
  lab: LabId
  prediction: {
    prompt: string
    hint: string
    choices: string[]
    answer?: number
  }
  teach: string[]
  worked: {
    label: string
    calculation: string
    explanation: string
  }
  misconception: string
  boundary: string
  interactivePrompt: string
  check: CheckItem[]
  assignment?: Assignment
  localTask: string
  localRubric: string[]
  journalPrompt: string
  takeaway: string
  nextAction: string
  sources: string[]
}

export type LabId = 'opening-spread' | 'depth' | 'order-timeline' | 'replay' | 'risk' | 'futures' | 'ledger' | 'basis' | 'session' | 'hypothesis' | 'options' | 'classification'

export interface LessonProgress {
  status: LessonStatus
  startedAt?: string
  practisedAt?: string
  masteredAt?: string
  lastScore?: number
  prediction?: string
  confidence?: Confidence
  incorrectConcepts: string[]
}

export interface JournalEntry {
  id: string
  lessonId?: string
  assignmentId?: string
  createdAt: string
  updatedAt: string
  scenario?: string
  contract?: string
  errorType?: string
  originalPlan?: string
  reflection: string
  calculatedResult?: string
  originalPrediction?: string
  screenshotName?: string
  screenshotData?: string
}

export interface SavedAttempt {
  id: string
  lab: LabId
  lessonId?: string
  createdAt: string
  seed: string
  engineVersion: string
  settings: Record<string, unknown>
  inputs: Record<string, unknown>
  actions: string[]
  result: string
}

export interface AssignmentState {
  status: 'not-started' | 'in-progress' | 'complete'
  notes: string
  updatedAt: string
}

export interface AppSettings {
  reducedMotion: boolean
  localOnlyNoticeDismissed: boolean
  compactNav: boolean
}

export interface ImportedColumnMapping {
  at: string
  open: string
  high: string
  low: string
  close: string
  volume: string
}

export interface ImportedDataset {
  id: string
  fileName: string
  createdAt: string
  updatedAt: string
  headers: string[]
  mapping: ImportedColumnMapping
  bars: SimpleCandle[]
  dataStatus: 'untrusted local import'
}

export interface AppState {
  version: 2
  progress: Record<string, LessonProgress>
  journal: JournalEntry[]
  attempts: SavedAttempt[]
  assignments: Record<string, AssignmentState>
  imports: ImportedDataset[]
  bookmarks: string[]
  settings: AppSettings
  lastLessonId?: string
  reviews: { lessonId: string; reason: string; dueAt: string }[]
}

export interface SimpleCandle {
  id: string
  at: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}
