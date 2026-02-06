'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'

export default function LogPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    sleepHours: '',
    focusMinutes: '',
    moodScore: '',
    exerciseMinutes: '',
    notes: ''
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  if (status === 'loading') {
    return <div className="text-center py-12">Loading...</div>
  }

  if (!session) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSuccess(false)

    try {
      const response = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          sleepHours: formData.sleepHours ? parseFloat(formData.sleepHours) : undefined,
          focusMinutes: formData.focusMinutes ? parseInt(formData.focusMinutes) : undefined,
          moodScore: formData.moodScore ? parseInt(formData.moodScore) : undefined,
          exerciseMinutes: formData.exerciseMinutes ? parseInt(formData.exerciseMinutes) : undefined
        })
      })

      if (response.ok) {
        setSuccess(true)
        // Reset form except date
        setFormData(prev => ({
          ...prev,
          sleepHours: '',
          focusMinutes: '',
          moodScore: '',
          exerciseMinutes: '',
          notes: ''
        }))
        setTimeout(() => setSuccess(false), 3000)
      } else {
        alert('Failed to save entry')
      }
    } catch (error) {
      alert('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Daily Log</h1>
      
      {success && (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          Entry saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6 space-y-4">
        <div>
          <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
            Date
          </label>
          <input
            type="date"
            id="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="sleepHours" className="block text-sm font-medium text-gray-700 mb-1">
              Sleep Hours
            </label>
            <input
              type="number"
              id="sleepHours"
              min="0"
              max="24"
              step="0.5"
              value={formData.sleepHours}
              onChange={(e) => setFormData({ ...formData, sleepHours: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              placeholder="7.5"
            />
          </div>

          <div>
            <label htmlFor="focusMinutes" className="block text-sm font-medium text-gray-700 mb-1">
              Focus Minutes
            </label>
            <input
              type="number"
              id="focusMinutes"
              min="0"
              value={formData.focusMinutes}
              onChange={(e) => setFormData({ ...formData, focusMinutes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              placeholder="120"
            />
          </div>

          <div>
            <label htmlFor="moodScore" className="block text-sm font-medium text-gray-700 mb-1">
              Mood Score (1-10)
            </label>
            <input
              type="number"
              id="moodScore"
              min="1"
              max="10"
              value={formData.moodScore}
              onChange={(e) => setFormData({ ...formData, moodScore: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              placeholder="7"
            />
          </div>

          <div>
            <label htmlFor="exerciseMinutes" className="block text-sm font-medium text-gray-700 mb-1">
              Exercise Minutes
            </label>
            <input
              type="number"
              id="exerciseMinutes"
              min="0"
              value={formData.exerciseMinutes}
              onChange={(e) => setFormData({ ...formData, exerciseMinutes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              placeholder="30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
            Notes (optional)
          </label>
          <textarea
            id="notes"
            rows={3}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
            placeholder="Any additional notes..."
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Entry'}
        </button>
      </form>
    </div>
  )
}
