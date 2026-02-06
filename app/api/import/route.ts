import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sleepHours: z.number().optional().nullable(),
  focusMinutes: z.number().optional().nullable(),
  moodScore: z.number().optional().nullable(),
  exerciseMinutes: z.number().optional().nullable(),
  notes: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().nullable()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const entries = Array.isArray(body) ? body : [body]

    const results = []
    for (const entryData of entries) {
      try {
        const data = entrySchema.parse(entryData)
        const entry = await prisma.entry.upsert({
          where: {
            userId_date: {
              userId: session.user.id,
              date: new Date(data.date)
            }
          },
          update: {
            sleepHours: data.sleepHours,
            focusMinutes: data.focusMinutes,
            moodScore: data.moodScore,
            exerciseMinutes: data.exerciseMinutes,
            notes: data.notes,
            tags: data.tags || []
          },
          create: {
            userId: session.user.id,
            date: new Date(data.date),
            sleepHours: data.sleepHours,
            focusMinutes: data.focusMinutes,
            moodScore: data.moodScore,
            exerciseMinutes: data.exerciseMinutes,
            notes: data.notes,
            tags: data.tags || []
          }
        })
        results.push({ success: true, entry })
      } catch (error) {
        results.push({ success: false, error: String(error) })
      }
    }

    return NextResponse.json({ imported: results.filter(r => r.success).length, results })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
