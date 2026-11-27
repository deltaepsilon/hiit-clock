import { NextResponse } from 'next/server';
import { calculateTotalSeconds, formatTimeMMSS } from '@/core/timer-math';
import { ALL_PRESETS, CATEGORIES } from '@/data/presets';
import { SITE_URL } from '@/lib/json-ld';

export function GET() {
  const lines: string[] = [
    '# HIIT Clock',
    '',
    '> Free, ad-free web and PWA interval timer for HIIT, Tabata, Kettlebell, CrossFit, Powerlifting, Stronglifts, Flexibility, and custom workouts.',
    '',
    `Site: ${SITE_URL}`,
    '',
    '## Workout Categories',
    ...CATEGORIES.map(c => `- [${c.name}](${SITE_URL}/browse/${c.slug}): ${c.description}`),
    '',
    '## Popular Preset Timers',
    ...ALL_PRESETS.slice(0, 40).map(t => {
      const dur = formatTimeMMSS(calculateTotalSeconds(t.periods));
      return `- [${t.name}](${SITE_URL}/t/${t.uid}/${t.id}) (${dur}, ${t.periods.length} intervals)`;
    }),
    '',
    '## Key Features',
    '- Four selectable visual skins: Classic, Instrument, Sketchbook, and Riso.',
    '- Custom workout builder with prepare/work/rest intervals, multi-select batch editing, and optional cover/period images.',
    '- Audio chimes, 3-second visual flash alerts, Screen Wake Lock, and Media Session controls.',
    '- Shareable links for any preset or custom workout.',
  ];

  return new NextResponse(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
