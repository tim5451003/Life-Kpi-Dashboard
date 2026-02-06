'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)

  if (status === 'loading') {
    return <div className="text-center py-12">Loading...</div>
  }

  if (!session) {
    router.push('/login')
    return null
  }

  const handleExport = async (format: 'json' | 'csv') => {
    setExporting(true)
    try {
      const response = await fetch(`/api/export?format=${format}`)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `life-kpi-export.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      alert('Failed to export data')
    } finally {
      setExporting(false)
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const text = await file.text()
      let data: any

      if (file.name.endsWith('.json')) {
        data = JSON.parse(text)
      } else if (file.name.endsWith('.csv')) {
        // Simple CSV parser (for production, use a proper CSV library)
        const lines = text.split('\n')
        const headers = lines[0].split(',')
        data = lines.slice(1).map(line => {
          const values = line.split(',')
          const obj: any = {}
          headers.forEach((header, i) => {
            obj[header.trim()] = values[i]?.trim() || null
          })
          return obj
        })
      } else {
        alert('Unsupported file format')
        return
      }

      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Array.isArray(data) ? data : [data])
      })

      const result = await response.json()
      alert(`Imported ${result.imported} entries`)
      router.push('/history')
    } catch (error) {
      alert('Failed to import data')
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-white">Settings</h1>

      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Export Data</h2>
          <p className="text-sm text-gray-700 mb-4">
            Download your data in JSON or CSV format for backup or analysis.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => handleExport('json')}
              disabled={exporting}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {exporting ? 'Exporting...' : 'Export JSON'}
            </button>
            <button
              onClick={() => handleExport('csv')}
              disabled={exporting}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Import Data</h2>
          <p className="text-sm text-gray-700 mb-4">
            Import previously exported data. Supports JSON and CSV formats.
          </p>
          <input
            type="file"
            accept=".json,.csv"
            onChange={handleImport}
            disabled={importing}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
          />
          {importing && <p className="text-sm text-gray-700 mt-2">Importing...</p>}
        </div>

        <div className="bg-white p-6 rounded-lg shadow text-gray-900">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Account</h2>
          <div className="space-y-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Email: {session.user?.email}</label>
              {/* <p className="text-sm text-gray-900 mt-1">{session.user?.email}</p> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
