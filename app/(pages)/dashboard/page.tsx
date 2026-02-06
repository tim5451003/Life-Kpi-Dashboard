'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { Summary, Trend } from '@/types'

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [trends, setTrends] = useState<{ sleep: Trend[], focus: Trend[], mood: Trend[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [window, setWindow] = useState(7)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      loadData()
    }
  }, [session, window])

  const loadData = async () => {
    setLoading(true)
    try {
      const [summaryRes, sleepRes, focusRes, moodRes] = await Promise.all([
        fetch(`/api/analytics/summary?window=${window}`),
        fetch(`/api/analytics/trends?metric=sleepHours&window=${window}&smooth=7`),
        fetch(`/api/analytics/trends?metric=focusMinutes&window=${window}&smooth=7`),
        fetch(`/api/analytics/trends?metric=moodScore&window=${window}&smooth=7`)
      ])

      const summaryData = await summaryRes.json()
      const sleepData = await sleepRes.json()
      const focusData = await focusRes.json()
      const moodData = await moodRes.json()

      setSummary(summaryData)
      setTrends({
        sleep: sleepData,
        focus: focusData,
        mood: moodData
      })
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return <div className="text-center py-12 text-gray-700">Loading...</div>
  }

  if (!session) return null

  const chartCartesianStyle = { stroke: '#9ca3af' }
  const chartMargin = { top: 10, right: 20, left: 10, bottom: 50 }
  const formatChartDate = (value: string | number | undefined) => {
    if (value == null) return ''
    const s = String(value)
    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (match) return `${match[2]}/${match[3]}`
    return s
  }
  const GreyAxisTick = ({ x, y, payload, ...rest }: { x?: number; y?: number; payload?: { value?: string | number } }) => (
    <text x={x} y={y} fill="#4b5563" textAnchor="middle" fontSize={11} dy={14}>
      {formatChartDate(payload?.value)}
    </text>
  )
  const GreyYAxisTick = ({ x, y, payload, ...rest }: { x?: number; y?: number; payload?: { value?: string | number } }) => (
    <text x={x} y={y} fill="#4b5563" textAnchor="end" fontSize={12} dy={4}>
      {payload?.value}
    </text>
  )

  return (
    <div className="text-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-white mt-1">
            Averages and trends for the last {window} days of your logged data.
          </p>
        </div>
        <div className="flex gap-2">
          {[7, 30, 90].map(w => (
            <button
              key={w}
              onClick={() => setWindow(w)}
              className={`px-4 py-2 rounded-md ${
                window === w
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {w}d
            </button>
          ))}
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Sleep</h3>
            <p className="text-2xl font-bold text-gray-800">
              {summary.averages.sleepHours?.toFixed(1) || '—'} hrs
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {summary.streaks.sleep} day streak
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Focus</h3>
            <p className="text-2xl font-bold text-gray-800">
              {summary.averages.focusMinutes?.toFixed(0) || '—'} min
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {summary.streaks.focus} day streak
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Mood</h3>
            <p className="text-2xl font-bold text-gray-800">
              {summary.averages.moodScore?.toFixed(1) || '—'} / 10
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Exercise</h3>
            <p className="text-2xl font-bold text-gray-800">
              {summary.averages.exerciseMinutes?.toFixed(0) || '—'} min
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {summary.streaks.exercise} day streak
            </p>
          </div>
        </div>
      )}

      {trends && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Sleep Hours Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends.sleep} margin={chartMargin}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartCartesianStyle.stroke} />
                <XAxis dataKey="date" tick={<GreyAxisTick />} interval="preserveStartEnd" />
                <YAxis tick={<GreyYAxisTick />} />
                <Tooltip contentStyle={{ color: '#374151', background: '#fff' }} />
                <Legend wrapperStyle={{ color: '#4b5563' }} />
                <Line type="monotone" dataKey="value" stroke="#8884d8" name="Sleep Hours" />
                {trends.sleep.some(t => t.smoothed) && (
                  <Line type="monotone" dataKey="smoothed" stroke="#82ca9d" name="7-day Avg" />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Focus Minutes Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends.focus} margin={chartMargin}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartCartesianStyle.stroke} />
                <XAxis dataKey="date" tick={<GreyAxisTick />} interval="preserveStartEnd" />
                <YAxis tick={<GreyYAxisTick />} />
                <Tooltip contentStyle={{ color: '#374151', background: '#fff' }} />
                <Legend wrapperStyle={{ color: '#4b5563' }} />
                <Line type="monotone" dataKey="value" stroke="#8884d8" name="Focus Minutes" />
                {trends.focus.some(t => t.smoothed) && (
                  <Line type="monotone" dataKey="smoothed" stroke="#82ca9d" name="7-day Avg" />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-6 rounded-lg shadow text-gray-900">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Mood Score Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends.mood} margin={chartMargin}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartCartesianStyle.stroke} />
                <XAxis dataKey="date" tick={<GreyAxisTick />} interval="preserveStartEnd" />
                <YAxis domain={[0, 10]} tick={<GreyYAxisTick />} />
                <Tooltip contentStyle={{ color: '#374151', background: '#fff' }} />
                <Legend wrapperStyle={{ color: '#4b5563' }} />
                <Line type="monotone" dataKey="value" stroke="#8884d8" name="Mood Score" />
                {trends.mood.some(t => t.smoothed) && (
                  <Line type="monotone" dataKey="smoothed" stroke="#82ca9d" name="7-day Avg" />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
