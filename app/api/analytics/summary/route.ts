import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getSummary } from '@/lib/analytics'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const window = parseInt(searchParams.get('window') || '7')

    if (![7, 30, 90].includes(window)) {
      return NextResponse.json(
        { error: 'Window must be 7, 30, or 90' },
        { status: 400 }
      )
    }

    const summary = await getSummary(session.user.id, window)
    return NextResponse.json(summary)
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
