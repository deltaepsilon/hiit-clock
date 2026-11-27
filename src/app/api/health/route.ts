import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json({
    ok: true,
    service: 'hiit-clock',
    timestamp: new Date().toISOString(),
  });
}
