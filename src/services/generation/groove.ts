import {
  GENERATE_SCORE_STYLE_PRESETS,
  prepareRegenerationRequestForRange,
} from '@sudobility/music_types';
import type { Score } from '@sudobility/music_types';
import catalog from './groove-previews.json';

type Position = readonly [role: string, offset: number];
export type GroovePreview = {
  name: string;
  category: string;
  meter: string;
  anchors: Record<string, number[] | undefined>;
  optional: Record<string, number[] | undefined>;
};
const GENRES: Readonly<Record<string, GroovePreview[]>> = catalog;
const PITCH: Readonly<Record<string, number>> = {
  kick: 36,
  snare: 38,
  hat: 42,
  openHat: 46,
  pedal: 44,
  ride: 51,
  pulse: 36,
  cymbal: 42,
  secondPulse: 38,
  stick: 37,
  clap: 39,
  tom: 45,
  tambourine: 54,
  cowbell: 56,
  bongo: 60,
  conga: 63,
  timbale: 65,
  agogo: 67,
  shaker: 70,
  guiro: 73,
  clave: 75,
  woodblock: 76,
  cuica: 78,
  triangle: 81,
};
const REQUIRED: Readonly<Record<string, readonly Position[]>> = {
  openHatFour: [
    ['openHat', 240],
    ['openHat', 1200],
  ],
  swingRide: [['ride', 800]],
  sixteenthBackbeat: [['hat', 360]],
  brokenBackbeat: [['kick', 720]],
  shuffle: [
    ['hat', 320],
    ['hat', 1280],
  ],
};

export function groovePreviews(
  style: string | undefined,
  current: string | null,
  meter: string
): GroovePreview[] {
  const saved = Object.keys(GENRES).find(genre =>
    GENRES[genre].some(groove => groove.name === current)
  );
  const preset = Object.entries(GENERATE_SCORE_STYLE_PRESETS).find(
    ([, option]) => option.prompt === style
  )?.[0];
  const normalized =
    style
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim() ?? '';
  const fromText = Object.keys(GENRES)
    .sort((a, b) => b.length - a.length)
    .find(genre => {
      const words = genre.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      return (
        normalized === genre.toLowerCase() ||
        normalized === words ||
        normalized.startsWith(`${words} `)
      );
    });
  return (GENRES[saved ?? preset ?? fromText ?? ''] ?? []).filter(
    groove => groove.meter === meter
  );
}

/** A two-bar sketch built from shared core pulses and a few optional accents. */
export function groovePreviewSchedule(groove: GroovePreview, bpm: number) {
  const quarterMs = 60_000 / Math.max(40, Math.min(240, bpm));
  const [numerator, denominator] = groove.meter.split('/').map(Number);
  const barMs = (quarterMs * numerator * 4) / denominator;
  const positions = (roles: GroovePreview['anchors']): Position[] =>
    Object.entries(roles).flatMap(([role, offsets]) =>
      (offsets ?? []).map(offset => [role, offset] as const)
    );
  const anchors = [
    ...positions(groove.anchors),
    ...(REQUIRED[groove.category] ?? []),
  ];
  const optional = positions(groove.optional);
  const hits: { midi: number; atMs: number }[] = [];
  for (let bar = 0; bar < 2; bar++) {
    const accents = optional
      .filter((_, index) => index % 4 === bar)
      .slice(0, 4);
    const seen = new Set<string>();
    for (const [role, offset] of [...anchors, ...accents]) {
      const midi = PITCH[role];
      const key = `${midi}:${offset}`;
      if (midi === undefined || seen.has(key)) continue;
      seen.add(key);
      hits.push({ midi, atMs: bar * barMs + (offset * quarterMs) / 480 });
    }
  }
  return {
    hits: hits.sort((a, b) => a.atMs - b.atMs),
    durationMs: barMs * 2,
    noteLengthMs: Math.min(60, quarterMs / 8),
  };
}

export function prepareGrooveVariation(
  score: Score | null | undefined,
  instruction: string,
  style?: string
) {
  const kit = score?.tracks.find(
    track => track.clef === 'percussion' && track.measures.length > 0
  );
  if (!score || !kit) return null;
  const last = kit.measures[kit.measures.length - 1];
  const range = {
    startTick: kit.measures[0].startTick,
    endTick: last.startTick + last.durationTicks,
    trackIds: [kit.id],
  };
  const request = prepareRegenerationRequestForRange(
    score,
    range,
    instruction,
    { style }
  );
  return { ...request, candidateCount: 1 };
}
