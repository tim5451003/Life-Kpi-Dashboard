import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getCorrelations } from '@/lib/analytics'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const metricsParam = searchParams.get('metrics') || 'sleepHours,moodScore'
    const metrics = metricsParam.split(',').map(m => m.trim().replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()))

    const correlations = await getCorrelations(session.user.id, metrics)
    return NextResponse.json(correlations)
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
