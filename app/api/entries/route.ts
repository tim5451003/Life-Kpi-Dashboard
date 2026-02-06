import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sleepHours: z.number().min(0).max(24).optional(),
  focusMinutes: z.number().min(0).optional(),
  moodScore: z.number().min(1).max(10).optional(),
  exerciseMinutes: z.number().min(0).optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const data = entrySchema.parse(body)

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

    return NextResponse.json(entry)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where: any = { userId: session.user.id }
    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from)
      if (to) where.date.lte = new Date(to)
    }

    const entries = await prisma.entry.findMany({
      where,
      orderBy: { date: 'desc' }
    })

    return NextResponse.json(entries)
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
