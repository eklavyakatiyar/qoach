import type { LessonContent, SourceRecord } from '../types'

const validLabs = new Set(['opening-spread', 'depth', 'order-timeline', 'replay', 'risk', 'futures', 'ledger', 'basis', 'session', 'hypothesis', 'options', 'classification'])
const placeholder = /\b(todo|tbd|lorem ipsum|placeholder|coming soon)\b/i

const prerequisiteIds = (prerequisites: string[]) => prerequisites.flatMap((item) => [...item.matchAll(/\b(\d{2})\b/g)].map((match) => match[1]))

export const validateContent = (lessons: LessonContent[], sources: SourceRecord[]): string[] => {
  const issues: string[] = []
  const ids = new Set(lessons.map((lesson) => lesson.id))
  const sourceIds = new Set(sources.map((source) => source.id))
  if (lessons.length !== 24) issues.push(`Expected 24 lessons; found ${lessons.length}.`)
  for (const lesson of lessons) {
    const prefix = `Lesson ${lesson.id}`
    if (!lesson.title || !lesson.question || !lesson.outcome || !lesson.minutes) issues.push(`${prefix}: missing metadata.`)
    if (!lesson.prediction.prompt || !lesson.prediction.hint || lesson.prediction.choices.length < 2) issues.push(`${prefix}: prediction is incomplete.`)
    if (lesson.teach.length < 2 || !lesson.worked.calculation || !lesson.worked.explanation || !lesson.misconception || !lesson.boundary) issues.push(`${prefix}: teaching section is incomplete.`)
    if (!validLabs.has(lesson.lab)) issues.push(`${prefix}: unresolved lab ${lesson.lab}.`)
    if (!lesson.interactivePrompt) issues.push(`${prefix}: interactive task is missing.`)
    if (lesson.check.length < 3 || lesson.check.some((item) => item.options.length < 2 || item.answer < 0 || item.answer >= item.options.length || !item.explanation)) issues.push(`${prefix}: check needs three answerable items with feedback.`)
    if (!lesson.localTask || !lesson.localRubric.length || !lesson.journalPrompt || !lesson.takeaway || !lesson.nextAction) issues.push(`${prefix}: practice, rubric, journal or next action is missing.`)
    if (lesson.assignment && (!lesson.assignment.localAlternative || !lesson.assignment.rubric.length || !lesson.assignment.tradingView.instructions.length)) issues.push(`${prefix}: assignment has no complete local alternative or rubric.`)
    if (lesson.sources.some((id) => !sourceIds.has(id))) issues.push(`${prefix}: unresolved source ID.`)
    for (const text of [lesson.title, lesson.question, ...lesson.teach, lesson.worked.explanation, lesson.localTask]) if (placeholder.test(text)) issues.push(`${prefix}: placeholder copy detected.`)
    for (const prerequisite of prerequisiteIds(lesson.prerequisites)) if (!ids.has(prerequisite)) issues.push(`${prefix}: unresolved prerequisite ${prerequisite}.`)
  }
  const graph = new Map(lessons.map((lesson) => [lesson.id, prerequisiteIds(lesson.prerequisites)]))
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const visit = (id: string): void => {
    if (visiting.has(id)) { issues.push(`Circular prerequisite detected at lesson ${id}.`); return }
    if (visited.has(id)) return
    visiting.add(id)
    for (const parent of graph.get(id) ?? []) visit(parent)
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of graph.keys()) visit(id)
  return [...new Set(issues)]
}
