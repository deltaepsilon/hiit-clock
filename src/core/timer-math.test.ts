import { describe, expect, test } from 'bun:test';
import {
  buildTimerCycles,
  calculateTotalSeconds,
  formatIsoDuration,
  formatTimeMMSS,
  getPlaybackSnapshot,
  getUpcomingPeriods,
} from './timer-math';
import type { Period } from './types';

const samplePeriods: Period[] = [
  { id: 'p1', name: 'Round 1', totalSeconds: 20, type: 'work' },
  { id: 'p2', name: 'Rest', totalSeconds: 10, type: 'rest' },
  { id: 'p3', name: 'Round 2', totalSeconds: 20, type: 'work' },
  { id: 'p4', name: 'Rest', totalSeconds: 10, type: 'rest' },
];

describe('timer-math', () => {
  test('adds default 10s prepare period and groups work+rest into cycles', () => {
    const cycles = buildTimerCycles(samplePeriods);
    expect(cycles.length).toBe(3); // prepare + 2 work/rest cycles
    expect(cycles[0].isPrepare).toBe(true);
    expect(cycles[0].totalSeconds).toBe(10);
    expect(cycles[1].periods.length).toBe(2);
    expect(cycles[1].totalSeconds).toBe(30);
    expect(cycles[1].startSecond).toBe(10);
    expect(cycles[1].endSecond).toBe(40);
    expect(cycles[2].startSecond).toBe(40);
    expect(cycles[2].endSecond).toBe(70);
  });

  test('calculateTotalSeconds includes default prepare period', () => {
    expect(calculateTotalSeconds(samplePeriods)).toBe(70);
    expect(calculateTotalSeconds(samplePeriods, false)).toBe(60);
  });

  test('getPlaybackSnapshot tracks period and cycle transitions accurately', () => {
    const cycles = buildTimerCycles(samplePeriods);

    const s0 = getPlaybackSnapshot(cycles, 0);
    expect(s0.period?.type).toBe('prepare');
    expect(s0.periodSecondsRemaining).toBe(10);
    expect(s0.isComplete).toBe(false);

    const s15 = getPlaybackSnapshot(cycles, 15);
    expect(s15.period?.name).toBe('Round 1');
    expect(s15.periodSecondsElapsed).toBe(5);
    expect(s15.periodSecondsRemaining).toBe(15);
    expect(s15.cycleIndex).toBe(1);

    const s35 = getPlaybackSnapshot(cycles, 35);
    expect(s35.period?.name).toBe('Rest');
    expect(s35.periodSecondsRemaining).toBe(5);
    expect(s35.cycleIndex).toBe(1);

    const sEnd = getPlaybackSnapshot(cycles, 70);
    expect(sEnd.isComplete).toBe(true);
    expect(sEnd.progress).toBe(1);
    expect(sEnd.periodSecondsRemaining).toBe(0);
  });

  test('formatTimeMMSS and formatIsoDuration format durations cleanly', () => {
    expect(formatTimeMMSS(10)).toBe('00:10');
    expect(formatTimeMMSS(10, true)).toBe(':10');
    expect(formatTimeMMSS(75)).toBe('01:15');
    expect(formatTimeMMSS(75, true)).toBe('1:15');
    expect(formatTimeMMSS(3661)).toBe('1:01:01');
    expect(formatIsoDuration(1210)).toBe('PT20M10S');
    expect(formatIsoDuration(45)).toBe('PT45S');
  });

  test('getUpcomingPeriods returns next N periods', () => {
    const cycles = buildTimerCycles(samplePeriods);
    const next = getUpcomingPeriods(cycles, 0, 2);
    expect(next.map(p => p.name)).toEqual(['Round 1', 'Rest']);
  });
});
