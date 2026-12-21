import { useEffect, useId, useMemo, useState } from 'react'
import './SyntheticChart.css'

/** A deliberately small, local chart shape. Values are already decoded by the caller. */
export type ChartCandle = {
  id: string
  at: string
  open: number
  high: number
  low: number
  close: number
  volume?: number
  complete?: boolean
}

export type ChartAnnotation = {
  id: string
  price: number
  label: string
}

export type SyntheticChartProps = {
  candles: readonly ChartCandle[]
  title?: string
  ariaLabel?: string
  currencySymbol?: string
  annotations?: readonly ChartAnnotation[]
  onAnnotationsChange?: (annotations: ChartAnnotation[]) => void
  onCandleSelect?: (candle: ChartCandle, index: number) => void
  /** Supplied by a replay parent. The chart never asks for or derives hidden bars. */
  onStep?: () => void
  onReset?: () => void
  onTogglePlay?: () => void
  isPlaying?: boolean
  speed?: 1 | 2 | 4
  onSpeedChange?: (speed: 1 | 2 | 4) => void
  className?: string
}

const MIN_VISIBLE = 6
const CHART_WIDTH = 900
const CHART_HEIGHT = 360
const PLOT_LEFT = 56
const PLOT_RIGHT = 12
const PLOT_TOP = 18
const VOLUME_HEIGHT = 58
const PLOT_BOTTOM = CHART_HEIGHT - VOLUME_HEIGHT - 30

function compactNumber(value: number, precision = 2) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: precision,
    minimumFractionDigits: precision,
  }).format(value)
}

function makeAnnotationId() {
  return `level-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function SyntheticChart({
  candles,
  title = 'Synthetic price replay',
  ariaLabel = 'Interactive synthetic candlestick chart',
  currencySymbol = '',
  annotations = [],
  onAnnotationsChange,
  onCandleSelect,
  onStep,
  onReset,
  onTogglePlay,
  isPlaying = false,
  speed = 1,
  onSpeedChange,
  className = '',
}: SyntheticChartProps) {
  const titleId = useId()
  const descriptionId = useId()
  const [visibleCount, setVisibleCount] = useState(() => Math.min(Math.max(MIN_VISIBLE, 18), candles.length || MIN_VISIBLE))
  const [panBars, setPanBars] = useState(0)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [draftLevel, setDraftLevel] = useState('')
  const [dragStartX, setDragStartX] = useState<number | null>(null)
  const [dragStartPan, setDragStartPan] = useState(0)

  useEffect(() => {
    setVisibleCount((current) => Math.min(Math.max(MIN_VISIBLE, current), Math.max(candles.length, MIN_VISIBLE)))
    setPanBars((current) => Math.min(Math.max(0, current), Math.max(0, candles.length - MIN_VISIBLE)))
    setHoveredIndex((current) => (current !== null && current >= candles.length ? candles.length - 1 : current))
  }, [candles.length])

  const windowed = useMemo(() => {
    const count = Math.min(Math.max(MIN_VISIBLE, visibleCount), Math.max(candles.length, MIN_VISIBLE))
    const end = Math.max(0, candles.length - panBars)
    const start = Math.max(0, end - count)
    return { candles: candles.slice(start, end), start, end, count }
  }, [candles, panBars, visibleCount])

  const geometry = useMemo(() => {
    if (!windowed.candles.length) return null
    const values = windowed.candles.flatMap((bar) => [bar.low, bar.high])
    annotations.forEach((annotation) => values.push(annotation.price))
    const rawLow = Math.min(...values)
    const rawHigh = Math.max(...values)
    const padding = Math.max((rawHigh - rawLow) * 0.08, Math.abs(rawHigh || 1) * 0.002, 0.01)
    const low = rawLow - padding
    const high = rawHigh + padding
    const range = Math.max(high - low, 0.01)
    const plotWidth = CHART_WIDTH - PLOT_LEFT - PLOT_RIGHT
    const interval = plotWidth / Math.max(windowed.candles.length, 1)
    const maxVolume = Math.max(1, ...windowed.candles.map((bar) => bar.volume ?? 0))
    return {
      low,
      high,
      range,
      interval,
      plotWidth,
      maxVolume,
      toX: (index: number) => PLOT_LEFT + interval * index + interval / 2,
      toY: (price: number) => PLOT_TOP + ((high - price) / range) * (PLOT_BOTTOM - PLOT_TOP),
    }
  }, [annotations, windowed.candles])

  const activeCandle = hoveredIndex === null ? windowed.candles.at(-1) : candles[hoveredIndex]
  const maxPan = Math.max(0, candles.length - windowed.count)

  const panBy = (amount: number) => {
    setPanBars((current) => Math.min(maxPan, Math.max(0, current + amount)))
  }

  const zoomBy = (amount: number) => {
    setVisibleCount((current) => Math.min(candles.length || MIN_VISIBLE, Math.max(MIN_VISIBLE, current + amount)))
  }

  const chooseCandleAt = (clientX: number, svg: SVGSVGElement) => {
    if (!geometry || !windowed.candles.length) return
    const bounds = svg.getBoundingClientRect()
    const x = ((clientX - bounds.left) / Math.max(bounds.width, 1)) * CHART_WIDTH
    const localIndex = Math.min(
      windowed.candles.length - 1,
      Math.max(0, Math.floor((x - PLOT_LEFT) / geometry.interval)),
    )
    const index = windowed.start + localIndex
    setHoveredIndex(index)
    const candle = candles[index]
    if (candle) onCandleSelect?.(candle, index)
  }

  const addLevel = () => {
    const price = Number(draftLevel)
    if (!Number.isFinite(price)) return
    const next = [...annotations, { id: makeAnnotationId(), price, label: `Level ${compactNumber(price)}` }]
    onAnnotationsChange?.(next)
    setDraftLevel('')
  }

  const addLevelAtClose = () => {
    if (!activeCandle) return
    const next = [...annotations, {
      id: makeAnnotationId(),
      price: activeCandle.close,
      label: `Close ${compactNumber(activeCandle.close)}`,
    }]
    onAnnotationsChange?.(next)
  }

  const removeLevel = (id: string) => {
    onAnnotationsChange?.(annotations.filter((annotation) => annotation.id !== id))
  }

  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (!candles.length) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      panBy(1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      panBy(-1)
    } else if (event.key === 'ArrowUp' || event.key === '+') {
      event.preventDefault()
      zoomBy(-2)
    } else if (event.key === 'ArrowDown' || event.key === '-') {
      event.preventDefault()
      zoomBy(2)
    } else if (event.key === ' ') {
      event.preventDefault()
      onTogglePlay?.()
    } else if (event.key === 'Enter' && activeCandle) {
      event.preventDefault()
      addLevelAtClose()
    }
  }

  if (!candles.length) {
    return (
      <section className={`synthetic-chart synthetic-chart--empty ${className}`} aria-label={ariaLabel}>
        <h3>{title}</h3>
        <p>No bars are available yet. Reveal a bar or choose another scenario.</p>
      </section>
    )
  }

  return (
    <section className={`synthetic-chart ${className}`} aria-label={ariaLabel}>
      <header className="synthetic-chart__header">
        <div>
          <p className="synthetic-chart__eyebrow">Synthetic / simulation</p>
          <h3>{title}</h3>
        </div>
        <p className="synthetic-chart__window" aria-live="polite">
          {windowed.candles.length} visible · {panBars ? `${panBars} bars back` : 'latest view'}
        </p>
      </header>

      <div className="synthetic-chart__toolbar" aria-label="Chart controls">
        <div className="synthetic-chart__control-group" aria-label="View controls">
          <button type="button" onClick={() => panBy(4)} disabled={panBars >= maxPan} aria-label="Pan to older bars">← Older</button>
          <button type="button" onClick={() => panBy(-4)} disabled={panBars <= 0} aria-label="Pan to newer bars">Newer →</button>
          <button type="button" onClick={() => zoomBy(-3)} disabled={visibleCount <= MIN_VISIBLE} aria-label="Zoom in">Zoom +</button>
          <button type="button" onClick={() => zoomBy(3)} disabled={visibleCount >= candles.length} aria-label="Zoom out">Zoom −</button>
        </div>
        {(onStep || onTogglePlay || onReset) && (
          <div className="synthetic-chart__control-group" aria-label="Replay controls">
            {onStep && <button type="button" onClick={onStep}>Reveal next bar</button>}
            {onTogglePlay && <button type="button" onClick={onTogglePlay}>{isPlaying ? 'Pause' : 'Play'}</button>}
            {onSpeedChange && (
              <label className="synthetic-chart__speed">
                Speed
                <select value={speed} onChange={(event) => onSpeedChange(Number(event.target.value) as 1 | 2 | 4)}>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                  <option value={4}>4×</option>
                </select>
              </label>
            )}
            {onReset && <button type="button" onClick={onReset}>Reset replay</button>}
          </div>
        )}
      </div>

      {activeCandle && (
        <dl className="synthetic-chart__readout" aria-live="polite">
          <div><dt>Time</dt><dd>{activeCandle.at}</dd></div>
          <div><dt>Open</dt><dd>{currencySymbol}{compactNumber(activeCandle.open)}</dd></div>
          <div><dt>High</dt><dd>{currencySymbol}{compactNumber(activeCandle.high)}</dd></div>
          <div><dt>Low</dt><dd>{currencySymbol}{compactNumber(activeCandle.low)}</dd></div>
          <div><dt>Close</dt><dd>{currencySymbol}{compactNumber(activeCandle.close)}</dd></div>
          <div><dt>Volume</dt><dd>{compactNumber(activeCandle.volume ?? 0, 0)}</dd></div>
        </dl>
      )}

      <div className="synthetic-chart__canvas-wrap">
        <svg
          className="synthetic-chart__canvas"
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-labelledby={`${titleId} ${descriptionId}`}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onPointerMove={(event) => {
            if (dragStartX !== null) {
              const bounds = event.currentTarget.getBoundingClientRect()
              const deltaBars = Math.round(((event.clientX - dragStartX) / Math.max(bounds.width, 1)) * windowed.candles.length)
              setPanBars(Math.min(maxPan, Math.max(0, dragStartPan - deltaBars)))
              return
            }
            chooseCandleAt(event.clientX, event.currentTarget)
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setDragStartX(event.clientX)
            setDragStartPan(panBars)
            chooseCandleAt(event.clientX, event.currentTarget)
          }}
          onPointerUp={(event) => {
            setDragStartX(null)
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
          }}
          onPointerCancel={() => setDragStartX(null)}
        >
          <title id={titleId}>{title}</title>
          <desc id={descriptionId}>Use arrow keys to pan, plus and minus to zoom, or Enter to save a level at the selected close.</desc>
          <rect className="synthetic-chart__background" x="0" y="0" width={CHART_WIDTH} height={CHART_HEIGHT} rx="8" />
          {[0, 1, 2, 3, 4].map((tick) => {
            const price = geometry!.high - (geometry!.range / 4) * tick
            const y = geometry!.toY(price)
            return (
              <g key={tick}>
                <line className="synthetic-chart__grid" x1={PLOT_LEFT} x2={CHART_WIDTH - PLOT_RIGHT} y1={y} y2={y} />
                <text className="synthetic-chart__axis-label" x={CHART_WIDTH - PLOT_RIGHT + 3} y={y + 3}>{currencySymbol}{compactNumber(price)}</text>
              </g>
            )
          })}
          <line className="synthetic-chart__divider" x1={PLOT_LEFT} x2={CHART_WIDTH - PLOT_RIGHT} y1={PLOT_BOTTOM + 13} y2={PLOT_BOTTOM + 13} />
          {annotations.map((annotation) => {
            const y = geometry!.toY(annotation.price)
            return (
              <g key={annotation.id} className="synthetic-chart__level">
                <line x1={PLOT_LEFT} x2={CHART_WIDTH - PLOT_RIGHT} y1={y} y2={y} />
                <text x={PLOT_LEFT + 4} y={y - 4}>{annotation.label}</text>
              </g>
            )
          })}
          {windowed.candles.map((bar, localIndex) => {
            const globalIndex = windowed.start + localIndex
            const x = geometry!.toX(localIndex)
            const up = bar.close >= bar.open
            const width = Math.max(2, geometry!.interval * 0.58)
            const bodyTop = geometry!.toY(Math.max(bar.open, bar.close))
            const bodyBottom = geometry!.toY(Math.min(bar.open, bar.close))
            const isHovered = globalIndex === hoveredIndex
            const volumeHeight = ((bar.volume ?? 0) / geometry!.maxVolume) * (VOLUME_HEIGHT - 12)
            return (
              <g key={bar.id} className={isHovered ? 'synthetic-chart__bar synthetic-chart__bar--selected' : 'synthetic-chart__bar'}>
                <line className={up ? 'synthetic-chart__wick synthetic-chart__wick--up' : 'synthetic-chart__wick synthetic-chart__wick--down'} x1={x} x2={x} y1={geometry!.toY(bar.high)} y2={geometry!.toY(bar.low)} />
                <rect className={up ? 'synthetic-chart__body synthetic-chart__body--up' : 'synthetic-chart__body synthetic-chart__body--down'} x={x - width / 2} y={bodyTop} width={width} height={Math.max(1.5, bodyBottom - bodyTop)} />
                <rect className={up ? 'synthetic-chart__volume synthetic-chart__volume--up' : 'synthetic-chart__volume synthetic-chart__volume--down'} x={x - width / 2} y={CHART_HEIGHT - 17 - volumeHeight} width={width} height={volumeHeight} />
                {(localIndex === 0 || localIndex === windowed.candles.length - 1 || localIndex % Math.max(1, Math.round(windowed.candles.length / 5)) === 0) && (
                  <text className="synthetic-chart__time-label" x={x} y={CHART_HEIGHT - 3} textAnchor="middle">{bar.at.slice(5, 10)}</text>
                )}
              </g>
            )
          })}
          {hoveredIndex !== null && hoveredIndex >= windowed.start && hoveredIndex < windowed.end && (
            <g className="synthetic-chart__crosshair">
              <line x1={geometry!.toX(hoveredIndex - windowed.start)} x2={geometry!.toX(hoveredIndex - windowed.start)} y1={PLOT_TOP} y2={CHART_HEIGHT - 17} />
              {activeCandle && <line x1={PLOT_LEFT} x2={CHART_WIDTH - PLOT_RIGHT} y1={geometry!.toY(activeCandle.close)} y2={geometry!.toY(activeCandle.close)} />}
            </g>
          )}
        </svg>
      </div>

      <div className="synthetic-chart__levels">
        <div className="synthetic-chart__level-form">
          <label htmlFor={`${titleId}-level`}>Horizontal level</label>
          <input
            id={`${titleId}-level`}
            inputMode="decimal"
            value={draftLevel}
            onChange={(event) => setDraftLevel(event.target.value)}
            placeholder="Price"
            aria-describedby={`${titleId}-level-help`}
          />
          <button type="button" onClick={addLevel} disabled={!Number.isFinite(Number(draftLevel))}>Add level</button>
          <button type="button" onClick={addLevelAtClose} disabled={!activeCandle}>Mark selected close</button>
          <span id={`${titleId}-level-help`} className="synthetic-chart__sr-only">Type a numerical price, or mark the selected candle close.</span>
        </div>
        {annotations.length > 0 && (
          <ul className="synthetic-chart__annotation-list" aria-label="Saved horizontal levels">
            {annotations.map((annotation) => (
              <li key={annotation.id}>
                <span>{annotation.label} · {currencySymbol}{compactNumber(annotation.price)}</span>
                <button type="button" onClick={() => removeLevel(annotation.id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="synthetic-chart__hint">Keyboard: ←/→ pan · +/- zoom · Enter marks the selected close · Space plays or pauses when replay controls are active.</p>
    </section>
  )
}

export default SyntheticChart
