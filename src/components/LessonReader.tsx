import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CheckItem, Confidence, LessonContent, LessonStatus, SourceRecord } from '../types'
import './LessonReader.css'

export interface LessonReaderProps {
  lesson: LessonContent
  status?: LessonStatus
  savedPrediction?: string
  savedConfidence?: Confidence
  sources?: SourceRecord[]
  lab: ReactNode
  onStart?: (lessonId: string) => void
  onPredictionSave?: (lessonId: string, prediction: string, confidence?: Confidence) => void
  onCheckComplete?: (lessonId: string, score: number, incorrectConcepts: string[]) => void
  onOpenLab?: (lesson: LessonContent) => void
  onOpenExternalAssignment?: (lesson: LessonContent) => void
  onCopyAssignment?: (lesson: LessonContent) => void
  onUseLocalAlternative?: (lesson: LessonContent) => void
  onSaveObservation?: (lesson: LessonContent) => void
  onOpenJournal?: (lesson: LessonContent) => void
}

const statusLabel: Record<LessonStatus, string> = {
  'not-started': 'Not started',
  started: 'Started',
  practised: 'Practised',
  mastered: 'Mastered',
}

const assignmentText = (lesson: LessonContent): string => {
  const assignment = lesson.assignment
  if (!assignment) return lesson.localTask
  const { tradingView } = assignment
  return [
    assignment.title,
    `Purpose: ${assignment.purpose}`,
    `Symbol: ${tradingView.symbol}`,
    `Interval: ${tradingView.interval}`,
    `Date selection: ${tradingView.dateRule}`,
    `Timezone: ${tradingView.timezone}`,
    `Session: ${tradingView.session}`,
    ...tradingView.instructions.map((step, index) => `${index + 1}. ${step}`),
    `Deliverable: ${assignment.deliverable}`,
    `Rubric: ${assignment.rubric.join('; ')}`,
    `Local alternative: ${assignment.localAlternative}`,
  ].join('\n')
}

type PresentedCheck = {
  item: CheckItem
  options: { text: string; originalIndex: number }[]
  transferCue?: string
}

/**
 * A retry must not depend on remembering where an answer appeared. We retain
 * the authored item and answer key, but rotate the presentation deterministically
 * and attach a related author cue (or the lesson's stated boundary case).
 */
const presentCheck = (lesson: LessonContent, freshVariant: boolean, round: number): PresentedCheck[] => lesson.check.map((item, itemIndex) => {
  const originalIndexes = item.options.map((_, index) => index)
  if (!freshVariant || originalIndexes.length < 2) {
    return { item, options: originalIndexes.map((originalIndex) => ({ text: item.options[originalIndex], originalIndex })) }
  }
  const shift = (round + itemIndex) % originalIndexes.length || 1
  const rotated = originalIndexes.map((_, index) => originalIndexes[(index + shift) % originalIndexes.length])
  return {
    item,
    options: rotated.map((originalIndex) => ({ text: item.options[originalIndex], originalIndex })),
    transferCue: item.retryPrompt ?? `Change one non-essential detail in the worked example, then respect this boundary: ${lesson.boundary}`,
  }
})

export default function LessonReader({
  lesson,
  status = 'not-started',
  savedPrediction,
  savedConfidence,
  sources = [],
  lab,
  onStart,
  onPredictionSave,
  onCheckComplete,
  onOpenLab,
  onOpenExternalAssignment,
  onCopyAssignment,
  onUseLocalAlternative,
  onSaveObservation,
  onOpenJournal,
}: LessonReaderProps) {
  const [prediction, setPrediction] = useState(savedPrediction ?? '')
  const [confidence, setConfidence] = useState<Confidence | undefined>(savedConfidence)
  const [predictionSaved, setPredictionSaved] = useState(Boolean(savedPrediction))
  const [showHint, setShowHint] = useState(false)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [checkSubmitted, setCheckSubmitted] = useState(false)
  const [freshVariant, setFreshVariant] = useState(false)
  const [variantRound, setVariantRound] = useState(0)
  const [transferNotes, setTransferNotes] = useState<Record<string, string>>({})
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    setPrediction(savedPrediction ?? '')
    setConfidence(savedConfidence)
    setPredictionSaved(Boolean(savedPrediction))
    setAnswers({})
    setCheckSubmitted(false)
    setFreshVariant(false)
    setVariantRound(0)
    setTransferNotes({})
  }, [lesson.id, savedConfidence, savedPrediction])

  const linkedSources = useMemo(
    () => sources.filter((source) => lesson.sources.includes(source.id)),
    [lesson.sources, sources],
  )
  const presentedChecks = useMemo(() => presentCheck(lesson, freshVariant, variantRound), [freshVariant, lesson, variantRound])
  const selectedAnswers = Object.keys(answers).length
  const score = lesson.check.reduce((total, item) => total + (answers[item.id] === item.answer ? 1 : 0), 0)
  const scorePercent = lesson.check.length ? Math.round((score / lesson.check.length) * 100) : 0
  const hasTransferNotes = !freshVariant || presentedChecks.every(({ item }) => (transferNotes[item.id] ?? '').trim().length >= 12)
  const hasAllAnswers = selectedAnswers === lesson.check.length && hasTransferNotes

  const savePrediction = () => {
    if (!prediction) return
    onStart?.(lesson.id)
    onPredictionSave?.(lesson.id, prediction, confidence)
    setPredictionSaved(true)
  }

  const submitCheck = () => {
    if (!hasAllAnswers) return
    const incorrect = lesson.check
      .filter((item) => answers[item.id] !== item.answer)
      .map((item) => item.prompt)
    setCheckSubmitted(true)
    onCheckComplete?.(lesson.id, scorePercent, incorrect)
  }

  const retryCheck = () => {
    setAnswers({})
    setCheckSubmitted(false)
    setFreshVariant(true)
    setVariantRound((current) => current + 1)
    setTransferNotes({})
  }

  const copyAssignment = async () => {
    if (onCopyAssignment) {
      onCopyAssignment(lesson)
      setCopyMessage('Instructions copied to your local notes.')
      return
    }
    try {
      await navigator.clipboard.writeText(assignmentText(lesson))
      setCopyMessage('Instructions copied.')
    } catch {
      setCopyMessage('Copy was unavailable in this browser. You can select the instructions below.')
    }
  }

  return (
    <article className="lesson-reader" aria-labelledby="lesson-title">
      <header className="lesson-reader__header">
        <div className="lesson-reader__eyebrow">
          <span>{lesson.module}</span>
          <span aria-hidden="true">·</span>
          <span>Lesson {String(lesson.number).padStart(2, '0')}</span>
          <span className={`lesson-reader__status lesson-reader__status--${status}`}>{statusLabel[status]}</span>
        </div>
        <h1 id="lesson-title">{lesson.question}</h1>
        <p className="lesson-reader__subtitle">{lesson.title}</p>
        <dl className="lesson-reader__meta">
          <div><dt>Time</dt><dd>{lesson.minutes} min</dd></div>
          <div><dt>Prerequisites</dt><dd>{lesson.prerequisites.length ? lesson.prerequisites.join(', ') : 'None'}</dd></div>
          <div className="lesson-reader__outcome"><dt>Observable outcome</dt><dd>{lesson.outcome}</dd></div>
        </dl>
      </header>

      <section className="lesson-reader__prediction" aria-labelledby="prediction-heading">
        <div className="lesson-reader__section-label">Before the explanation</div>
        <h2 id="prediction-heading">Make a prediction</h2>
        <p>{lesson.prediction.prompt}</p>
        <fieldset className="lesson-reader__choices">
          <legend className="sr-only">Choose a prediction</legend>
          {lesson.prediction.choices.map((choice) => (
            <label key={choice} className={prediction === choice ? 'is-selected' : ''}>
              <input
                type="radio"
                name={`prediction-${lesson.id}`}
                value={choice}
                checked={prediction === choice}
                onChange={() => { setPrediction(choice); setPredictionSaved(false) }}
              />
              <span>{choice}</span>
            </label>
          ))}
        </fieldset>
        <div className="lesson-reader__prediction-controls">
          <label className="lesson-reader__confidence">
            Confidence <span className="sr-only">rating</span>
            <select value={confidence ?? ''} onChange={(event) => setConfidence((event.target.value || undefined) as Confidence | undefined)}>
              <option value="">Optional</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <button className="button button--secondary" type="button" onClick={() => setShowHint((visible) => !visible)}>
            {showHint ? 'Hide hint' : 'Show a hint'}
          </button>
          <button className="button" type="button" disabled={!prediction} onClick={savePrediction}>
            {predictionSaved ? 'Prediction saved' : 'Save prediction'}
          </button>
        </div>
        {showHint && <p className="lesson-reader__hint"><strong>Hint:</strong> {lesson.prediction.hint}</p>}
        {predictionSaved && <p className="lesson-reader__saved" role="status">Saved before the explanation. You can compare it with the result later.</p>}
      </section>

      <section className="lesson-reader__teaching" aria-labelledby="teaching-heading">
        <div className="lesson-reader__section-label">Short teaching</div>
        <h2 id="teaching-heading">Build the idea</h2>
        {lesson.teach.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <aside className="lesson-reader__worked" aria-label="Worked example">
          <span>Worked example · {lesson.worked.label}</span>
          <strong>{lesson.worked.calculation}</strong>
          <p>{lesson.worked.explanation}</p>
        </aside>
        <div className="lesson-reader__cautions">
          <p><strong>Common trap</strong>{lesson.misconception}</p>
          <p><strong>Where the easy intuition fails</strong>{lesson.boundary}</p>
        </div>
      </section>

      <section className="lesson-reader__lab" aria-labelledby="lab-heading">
        <div className="lesson-reader__section-label">Learn by changing it</div>
        <div className="lesson-reader__lab-title">
          <div>
            <h2 id="lab-heading">Try the model</h2>
            <p>{lesson.interactivePrompt}</p>
          </div>
          {onOpenLab && <button className="button button--secondary" type="button" onClick={() => onOpenLab(lesson)}>Open in Practice</button>}
        </div>
        {lab}
      </section>

      <section className="lesson-reader__check" aria-labelledby="check-heading">
        <div className="lesson-reader__section-label">Check your reasoning</div>
        <h2 id="check-heading">{freshVariant ? 'Equivalent retry · transfer the rule' : 'Three new cases'}</h2>
        <p className="lesson-reader__threshold">Mastery threshold: complete practice, score at least 80% on this current check, and complete the local or external task using its rubric.</p>
        {freshVariant && <p className="lesson-reader__variant-intro"><strong>Fresh, not a memorisation pass.</strong> The answer positions have changed. For each item, first write the formula, unit, observable condition, or rule you would carry into the related case; then answer. Keep units visible and round only at the final stated step when a calculation is involved.</p>}
        {presentedChecks.map(({ item, options, transferCue }, index) => {
          const answer = answers[item.id]
          const isCorrect = answer === item.answer
          return (
            <fieldset className={`lesson-reader__check-item ${checkSubmitted ? (isCorrect ? 'is-correct' : 'is-incorrect') : ''}`} key={item.id}>
              <legend><span>{index + 1}</span>{freshVariant ? 'Apply the same rule in a related case' : item.prompt}</legend>
              {freshVariant && <div className="lesson-reader__transfer"><p><strong>Related case:</strong> {transferCue}</p><p><strong>Anchor skill:</strong> {item.prompt}</p><label>My rule / formula / units for the related case<textarea value={transferNotes[item.id] ?? ''} onChange={(event) => setTransferNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="For example: name the executable side, write the formula with units, or state the observable condition." /></label></div>}
              {options.map(({ text, originalIndex }) => (
                <label key={`${item.id}-${originalIndex}`}>
                  <input
                    type="radio"
                    name={`check-${lesson.id}-${item.id}`}
                    checked={answer === originalIndex}
                    onChange={() => { setAnswers((current) => ({ ...current, [item.id]: originalIndex })); setCheckSubmitted(false) }}
                  />
                  {text}
                </label>
              ))}
              {checkSubmitted && (
                <p className="lesson-reader__feedback" role="status">
                  <strong>{isCorrect ? 'Correct.' : 'Not quite.'}</strong> {item.explanation}
                  {!isCorrect && item.retryPrompt ? ` A related retry to try next: ${item.retryPrompt}` : ''}
                </p>
              )}
            </fieldset>
          )
        })}
        <div className="lesson-reader__check-actions">
          <button className="button" type="button" disabled={!hasAllAnswers} onClick={submitCheck}>Check my answers</button>
          {checkSubmitted && <button className="button button--secondary" type="button" onClick={retryCheck}>{freshVariant ? 'Try another equivalent variant' : 'Try a fresh equivalent variant'}</button>}
          {!hasAllAnswers && <span className="lesson-reader__quiet">{freshVariant ? `Answer all ${lesson.check.length} questions and write a short rule trace for each.` : `Answer all ${lesson.check.length} questions to check them.`}</span>}
          {checkSubmitted && <strong className={scorePercent >= 80 ? 'lesson-reader__score is-passing' : 'lesson-reader__score'}>{score}/{lesson.check.length} · {scorePercent}%</strong>}
        </div>
      </section>

      <section className="lesson-reader__assignment" aria-labelledby="assignment-heading">
        <div className="lesson-reader__section-label">Fieldwork or local equivalent</div>
        <h2 id="assignment-heading">Put it in context</h2>
        {lesson.assignment ? (
          <>
            <div className="lesson-reader__assignment-heading">
              <div><h3>{lesson.assignment.title}</h3><p>{lesson.assignment.purpose} · {lesson.assignment.minutes} min</p></div>
              <span>External work is optional</span>
            </div>
            <p className="lesson-reader__safety">Stay disconnected from live brokers. Observation, ordinary Paper Trading, and historical Replay Trading are different; never call an ordinary paper fill a historical fill.</p>
            <dl className="lesson-reader__assignment-details">
              <div><dt>Search guidance</dt><dd>{lesson.assignment.tradingView.symbol}</dd></div>
              <div><dt>Interval</dt><dd>{lesson.assignment.tradingView.interval}</dd></div>
              <div><dt>Date rule</dt><dd>{lesson.assignment.tradingView.dateRule}</dd></div>
              <div><dt>Timezone & session</dt><dd>{lesson.assignment.tradingView.timezone} · {lesson.assignment.tradingView.session}</dd></div>
            </dl>
            <ol className="lesson-reader__assignment-steps">
              {lesson.assignment.tradingView.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
            </ol>
            <div className="lesson-reader__assignment-actions">
              <a className="button button--secondary" href="https://www.tradingview.com/chart/" target="_blank" rel="noreferrer" onClick={() => onOpenExternalAssignment?.(lesson)}>Open TradingView</a>
              <button className="button button--secondary" type="button" onClick={copyAssignment}>Copy instructions</button>
              <button className="button button--secondary" type="button" onClick={() => onUseLocalAlternative?.(lesson)}>Use local version</button>
              <button className="button" type="button" onClick={() => onSaveObservation?.(lesson)}>Save observation</button>
            </div>
            {copyMessage && <p className="lesson-reader__saved" role="status">{copyMessage}</p>}
            <div className="lesson-reader__deliverable"><strong>Deliverable</strong><p>{lesson.assignment.deliverable}</p></div>
          </>
        ) : <p>{lesson.localTask}</p>}
        <div className="lesson-reader__local"><strong>In-app alternative</strong><p>{lesson.assignment?.localAlternative ?? lesson.localTask}</p></div>
        <div className="lesson-reader__rubric"><strong>Self-check rubric</strong><ul>{lesson.localRubric.map((criterion) => <li key={criterion}>{criterion}</li>)}</ul></div>
      </section>

      <footer className="lesson-reader__footer">
        <div className="lesson-reader__journal-prompt">
          <span>Journal prompt</span><p>{lesson.journalPrompt}</p>
          <button className="button button--secondary" type="button" onClick={() => onOpenJournal?.(lesson)}>Write in Journal</button>
        </div>
        <div><span>One-sentence takeaway</span><p>{lesson.takeaway}</p></div>
        <div><span>Next action</span><p>{lesson.nextAction}</p></div>
        <div className="lesson-reader__sources"><span>Sources for this lesson</span>
          {linkedSources.length ? linkedSources.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.institution}: {source.title} <small>({source.sourceType})</small></a>) : <p>Source registry link pending for this original synthetic exercise.</p>}
        </div>
      </footer>
    </article>
  )
}
