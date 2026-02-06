'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Correlation, Baseline, Anomaly } from '@/types'

export default function InsightsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [correlations, setCorrelations] = useState<Correlation[]>([])
  const [baselines, setBaselines] = useState<Baseline[]>([])
  const [anomalies, setAnomalies] = useState<Anomaly[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      loadInsights()
    }
  }, [session])

  const loadInsights = async () => {
    setLoading(true)
    try {
      const [corrRes, baselineRes, anomaliesRes] = await Promise.all([
        fetch('/api/analytics/correlations?metrics=sleepHours,focusMinutes,moodScore,exerciseMinutes'),
        Promise.all([
          fetch('/api/analytics/baseline?metric=sleepHours'),
          fetch('/api/analytics/baseline?metric=focusMinutes'),
          fetch('/api/analytics/baseline?metric=moodScore'),
          fetch('/api/analytics/baseline?metric=exerciseMinutes')
        ]),
        fetch('/api/analytics/anomalies')
      ])

      const corrData = await corrRes.json()
      setCorrelations(corrData)

      const baselineData = await Promise.all(baselineRes.map(r => r.json()))
      setBaselines(baselineData.filter(b => b && !b.error))

      const anomaliesData = await anomaliesRes.json()
      setAnomalies(anomaliesData.slice(0, 10)) // Top 10
    } catch (error) {
      console.error('Failed to load insights:', error)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return <div className="text-center py-12 text-gray-900">Loading...</div>
  }

  if (!session) return null

  const formatMetric = (metric: string) => {
    return metric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
  }

  const getCorrelationLabel = (coef: number) => {
    const abs = Math.abs(coef)
    if (abs >= 0.7) return coef > 0 ? 'Strong positive link' : 'Strong negative link'
    if (abs >= 0.5) return coef > 0 ? 'Moderate positive link' : 'Moderate negative link'
    if (abs >= 0.3) return coef > 0 ? 'Weak positive link' : 'Weak negative link'
    return 'No clear link'
  }

  const getCorrelationDescription = (coef: number, metric1: string, metric2: string) => {
    const abs = Math.abs(coef)
    if (abs >= 0.5 && coef > 0) return `When ${formatMetric(metric1)} goes up, ${formatMetric(metric2)} tends to go up too.`
    if (abs >= 0.5 && coef < 0) return `When ${formatMetric(metric1)} goes up, ${formatMetric(metric2)} tends to go down.`
    if (abs >= 0.3) return `A slight relationship between ${formatMetric(metric1)} and ${formatMetric(metric2)}.`
    return `No strong pattern between ${formatMetric(metric1)} and ${formatMetric(metric2)}.`
  }

  const getBaselineLabel = (baseline: Baseline) => {
    if (!baseline.isAnomaly) return 'On track'
    return baseline.deviation > 0 ? 'Above your usual' : 'Below your usual'
  }

  const getBaselineDescription = (baseline: Baseline) => {
    const metric = formatMetric(baseline.metric)
    const unit = baseline.metric === 'sleepHours' ? 'hrs' : baseline.metric === 'moodScore' ? '/10' : ' min'
    const usual = baseline.baseline.toFixed(1) + unit
    const recent = baseline.current.toFixed(1) + unit
    if (!baseline.isAnomaly) return `Your last 7 days (${recent}) are in line with your usual (${usual}).`
    if (baseline.deviation > 0) return `Your last 7 days (${recent}) are higher than your usual (${usual}).`
    return `Your last 7 days (${recent}) are lower than your usual (${usual}).`
  }

  const getAnomalyLabel = (anomaly: Anomaly) => {
    return anomaly.value > anomaly.expected ? 'Unusually high' : 'Unusually low'
  }

  const getAnomalyDescription = (anomaly: Anomaly) => {
    const metric = formatMetric(anomaly.metric)
    const unit = anomaly.metric === 'sleepHours' ? ' hrs' : anomaly.metric === 'moodScore' ? '/10' : ' min'
    const val = anomaly.value.toFixed(anomaly.metric === 'moodScore' ? 0 : 1) + unit
    const exp = anomaly.expected.toFixed(anomaly.metric === 'moodScore' ? 0 : 1) + unit
    if (anomaly.value > anomaly.expected) return `${metric} was ${val} on this day — higher than your average of ${exp}.`
    return `${metric} was ${val} on this day — lower than your average of ${exp}.`
  }

  return (
    <div className="text-gray-900">
      <h1 className="text-3xl font-bold mb-6 text-white">Insights</h1>

      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Correlations</h2>
          {correlations.length > 0 ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                How your metrics move together — e.g. when sleep goes up, does mood go up too?
              </p>
              <div className="space-y-3">
                {correlations.map((corr, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg border border-gray-100 text-gray-900">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        {formatMetric(corr.metric1)} & {formatMetric(corr.metric2)}
                      </span>
                      <span className="text-sm font-semibold text-gray-800">
                        {getCorrelationLabel(corr.coefficient)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {getCorrelationDescription(corr.coefficient, corr.metric1, corr.metric2)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-600 text-sm">
              Needs at least <strong>10 entries</strong> with data for each metric pair. Keep logging to see how sleep, focus, mood, and exercise relate.
            </p>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Baseline Drift</h2>
          {baselines.length > 0 ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                Whether your last 7 days are above, below, or in line with your usual (based on the previous 28 days).
              </p>
              <div className="space-y-3">
                {baselines.map((baseline, idx) => (
                  <div key={idx} className="p-4 border border-gray-200 rounded-lg text-gray-900">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-medium text-gray-900">{formatMetric(baseline.metric)}</h3>
                      <span className={`text-sm font-semibold px-2 py-1 rounded ${
                        !baseline.isAnomaly
                          ? 'bg-green-100 text-green-800'
                          : baseline.deviation > 0
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}>
                        {getBaselineLabel(baseline)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {getBaselineDescription(baseline)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-600 text-sm">
              Needs at least 8 days of data in the <strong>last 28 days</strong> per metric. If your entries are older than 28 days, add recent logs or re-import data with recent dates.
            </p>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Recent Anomalies</h2>
          {anomalies.length > 0 ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                Days where a metric was noticeably higher or lower than your usual — worth a look.
              </p>
              <div className="space-y-2">
                {anomalies.map((anomaly, idx) => (
                  <div key={idx} className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-gray-900">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-medium text-gray-900">{formatMetric(anomaly.metric)}</span>
                        <span className="text-sm text-gray-600 ml-2">{anomaly.date}</span>
                      </div>
                      <span className="text-sm font-semibold text-amber-800 shrink-0">
                        {getAnomalyLabel(anomaly)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {getAnomalyDescription(anomaly)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-600 text-sm">
              Needs at least 10 days of data in the <strong>last 90 days</strong>. Anomalies are days where a metric is more than 2 standard deviations from your average. No such days were found (or not enough data yet).
            </p>
          )}
        </div>

      </div>
    </div>
  )
}
