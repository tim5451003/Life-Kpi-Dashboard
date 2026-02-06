import { prisma } from './prisma'

export interface Entry {
  date: Date
  sleepHours?: number | null
  focusMinutes?: number | null
  moodScore?: number | null
  exerciseMinutes?: number | null
}

export async function getSummary(userId: string, window: number) {
  // Use latest entry date as reference so imported/historical data still shows (same as Insights)
  const latest = await prisma.entry.findFirst({
    where: { userId },
    orderBy: { date: 'desc' },
    select: { date: true }
  })
  const referenceDate = latest?.date ?? new Date()
  const cutoff = new Date(referenceDate)
  cutoff.setDate(cutoff.getDate() - window)

  const entries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: cutoff }
    },
    orderBy: { date: 'asc' }
  })

  const validEntries = entries.filter(e => 
    e.sleepHours != null || e.focusMinutes != null || 
    e.moodScore != null || e.exerciseMinutes != null
  )

  const averages = {
    sleepHours: calculateAverage(validEntries.map(e => e.sleepHours)),
    focusMinutes: calculateAverage(validEntries.map(e => e.focusMinutes)),
    moodScore: calculateAverage(validEntries.map(e => e.moodScore)),
    exerciseMinutes: calculateAverage(validEntries.map(e => e.exerciseMinutes))
  }

  const streaks = {
    sleep: calculateStreak(validEntries, 'sleepHours', 7),
    focus: calculateStreak(validEntries, 'focusMinutes', 30),
    exercise: calculateStreak(validEntries, 'exerciseMinutes', 20)
  }

  return { window, averages, streaks }
}

export async function getTrends(
  userId: string,
  metric: string,
  window: number,
  smooth: number = 7
) {
  // Use latest entry date as reference so imported/historical data still shows (same as Insights)
  const latest = await prisma.entry.findFirst({
    where: { userId },
    orderBy: { date: 'desc' },
    select: { date: true }
  })
  const referenceDate = latest?.date ?? new Date()
  const cutoff = new Date(referenceDate)
  cutoff.setDate(cutoff.getDate() - window)

  const entries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: cutoff }
    },
    orderBy: { date: 'asc' }
  })

  const trends = entries
    .map(entry => ({
      date: entry.date.toISOString().split('T')[0],
      value: getMetricValue(entry, metric)
    }))
    .filter(t => t.value != null)

  // Apply smoothing
  if (smooth > 1 && trends.length > smooth) {
    for (let i = smooth - 1; i < trends.length; i++) {
      const window = trends.slice(i - smooth + 1, i + 1)
      const avg = window.reduce((sum, t) => sum + (t.value || 0), 0) / window.length
      trends[i] = { ...trends[i], smoothed: avg }
    }
  }

  return trends
}

export async function getCorrelations(
  userId: string,
  metrics: string[]
) {
  const entries = await prisma.entry.findMany({
    where: { userId },
    orderBy: { date: 'asc' }
  })

  if (entries.length < 10) {
    return []
  }

  const correlations: Array<{
    metric1: string
    metric2: string
    coefficient: number
    type: 'pearson'
  }> = []

  for (let i = 0; i < metrics.length; i++) {
    for (let j = i + 1; j < metrics.length; j++) {
      const values1 = entries.map(e => getMetricValue(e, metrics[i])).filter(v => v != null) as number[]
      const values2 = entries.map(e => getMetricValue(e, metrics[j])).filter(v => v != null) as number[]

      if (values1.length >= 10 && values2.length >= 10) {
        const coeff = pearsonCorrelation(values1, values2)
        if (!isNaN(coeff)) {
          correlations.push({
            metric1: metrics[i],
            metric2: metrics[j],
            coefficient: coeff,
            type: 'pearson'
          })
        }
      }
    }
  }

  return correlations.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient))
}

export async function getBaseline(userId: string, metric: string) {
  // Use latest entry date as reference so imported/historical data still shows insights
  const latest = await prisma.entry.findFirst({
    where: { userId },
    orderBy: { date: 'desc' },
    select: { date: true }
  })
  const referenceDate = latest?.date ?? new Date()
  const cutoff = new Date(referenceDate)
  cutoff.setDate(cutoff.getDate() - 28)

  const entries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: cutoff }
    },
    orderBy: { date: 'asc' }
  })

  const values = entries
    .map(e => getMetricValue(e, metric))
    .filter(v => v != null) as number[]

  // Need at least 8 so we have 1+ for baseline period and 7 for current period
  if (values.length < 8) {
    return null
  }

  const baseline = values.slice(0, -7).reduce((sum, v) => sum + v, 0) / (values.length - 7)
  const current = values.slice(-7).reduce((sum, v) => sum + v, 0) / 7

  const stdDev = calculateStdDev(values.slice(0, -7))
  const deviation = (current - baseline) / stdDev

  return {
    metric,
    baseline,
    current,
    deviation,
    isAnomaly: Math.abs(deviation) > 1
  }
}

export async function getAnomalies(userId: string) {
  // Use latest entry date as reference so imported/historical data still shows insights
  const latest = await prisma.entry.findFirst({
    where: { userId },
    orderBy: { date: 'desc' },
    select: { date: true }
  })
  const referenceDate = latest?.date ?? new Date()
  const cutoff = new Date(referenceDate)
  cutoff.setDate(cutoff.getDate() - 90)

  const entries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: cutoff }
    },
    orderBy: { date: 'asc' }
  })

  const anomalies: Array<{
    date: string
    metric: string
    value: number
    expected: number
    deviation: number
    reason: string
  }> = []

  const metrics = ['sleepHours', 'focusMinutes', 'moodScore', 'exerciseMinutes']

  for (const metric of metrics) {
    const values = entries
      .map(e => ({ date: e.date, value: getMetricValue(e, metric) }))
      .filter(v => v.value != null) as Array<{ date: Date; value: number }>

    if (values.length < 10) continue

    const mean = values.reduce((sum, v) => sum + v.value, 0) / values.length
    const stdDev = calculateStdDev(values.map(v => v.value))

    for (const point of values) {
      const zScore = (point.value - mean) / stdDev
      if (Math.abs(zScore) > 2) {
        anomalies.push({
          date: point.date.toISOString().split('T')[0],
          metric,
          value: point.value,
          expected: mean,
          deviation: zScore,
          reason: `Z-score deviation: ${zScore.toFixed(2)}`
        })
      }
    }
  }

  return anomalies.sort((a, b) => Math.abs(b.deviation) - Math.abs(a.deviation))
}

// Helper functions
function calculateAverage(values: Array<number | null | undefined>): number | undefined {
  const valid = values.filter(v => v != null) as number[]
  if (valid.length === 0) return undefined
  return valid.reduce((sum, v) => sum + v, 0) / valid.length
}

function calculateStreak(entries: Entry[], metric: string, threshold: number): number {
  let streak = 0
  for (let i = entries.length - 1; i >= 0; i--) {
    const value = getMetricValue(entries[i], metric)
    if (value != null && value >= threshold) {
      streak++
    } else {
      break
    }
  }
  return streak
}

function getMetricValue(entry: Entry, metric: string): number | null {
  switch (metric) {
    case 'sleepHours': return entry.sleepHours ?? null
    case 'focusMinutes': return entry.focusMinutes ?? null
    case 'moodScore': return entry.moodScore ?? null
    case 'exerciseMinutes': return entry.exerciseMinutes ?? null
    default: return null
  }
}

function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length)
  if (n === 0) return NaN

  const sumX = x.slice(0, n).reduce((a, b) => a + b, 0)
  const sumY = y.slice(0, n).reduce((a, b) => a + b, 0)
  const sumXY = x.slice(0, n).reduce((sum, xi, i) => sum + xi * y[i], 0)
  const sumX2 = x.slice(0, n).reduce((sum, xi) => sum + xi * xi, 0)
  const sumY2 = y.slice(0, n).reduce((sum, yi) => sum + yi * yi, 0)

  const numerator = n * sumXY - sumX * sumY
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))

  return denominator === 0 ? NaN : numerator / denominator
}

function calculateStdDev(values: number[]): number {
  if (values.length === 0) return 0
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
  return Math.sqrt(variance)
}
