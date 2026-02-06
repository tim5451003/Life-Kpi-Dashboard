import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'json'

    const entries = await prisma.entry.findMany({
      where: { userId: session.user.id },
      orderBy: { date: 'desc' }
    })

    if (format === 'csv') {
      const headers = ['Date', 'Sleep Hours', 'Focus Minutes', 'Mood Score', 'Exercise Minutes', 'Notes', 'Tags']
      const rows = entries.map(e => [
        e.date.toISOString().split('T')[0],
        e.sleepHours ?? '',
        e.focusMinutes ?? '',
        e.moodScore ?? '',
        e.exerciseMinutes ?? '',
        e.notes ?? '',
        Array.isArray(e.tags) ? (e.tags as string[]).join(';') : ''
      ])

      const csv = [
        headers.join(','),
        ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      ].join('\n')

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="life-kpi-export.csv"'
        }
      })
    } else {
      return NextResponse.json(entries, {
        headers: {
          'Content-Disposition': 'attachment; filename="life-kpi-export.json"'
        }
      })
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
