import { NextRequest, NextResponse } from 'next/server';
import { searchPublicWorkouts } from '@/lib/public-search-index';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';
  const rawLimit = Number(request.nextUrl.searchParams.get('limit') ?? 25);
  const limit = Math.max(1, Math.min(50, Number.isFinite(rawLimit) ? rawLimit : 25));

  const { results, totalIndexed } = await searchPublicWorkouts(q, limit);

  return NextResponse.json(
    { query: q, results, totalIndexed },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
