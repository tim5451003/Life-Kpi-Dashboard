export interface Entry {
  id: string
  userId: string
  date: string
  sleepHours?: number
  focusMinutes?: number
  moodScore?: number
  exerciseMinutes?: number
  notes?: string
  tags?: string[]
  createdAt: string
  updatedAt: string
}

export interface EntryInput {
  date: string
  sleepHours?: number
  focusMinutes?: number
  moodScore?: number
  exerciseMinutes?: number
  notes?: string
  tags?: string[]
}

export interface Summary {
  window: number
  averages: {
    sleepHours?: number
    focusMinutes?: number
    moodScore?: number
    exerciseMinutes?: number
  }
  streaks: {
    sleep?: number
    focus?: number
    exercise?: number
  }
}

export interface Trend {
  date: string
  value: number
  smoothed?: number
}

export interface Correlation {
  metric1: string
  metric2: string
  coefficient: number
  type: 'pearson' | 'spearman'
}

export interface Baseline {
  metric: string
  baseline: number
  current: number
  deviation: number
  isAnomaly: boolean
}

export interface Anomaly {
  date: string
  metric: string
  value: number
  expected: number
  deviation: number
  reason: string
}
