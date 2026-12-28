import { describe, expect, it } from 'vitest';
import { createEmptyScore } from '@sudobility/music_types';
import {
  groovePreviews,
  groovePreviewSchedule,
  prepareGrooveVariation,
} from './groove';

describe('shared groove controls', () => {
  it('filters the same catalog by meter and holds the 6/8 pulse across both bars', () => {
    const [preview] = groovePreviews('rock', null, '6/8');
    const timing = groovePreviewSchedule(preview, 120);
    expect(timing.durationMs).toBe(3000);
    expect(timing.hits).toEqual(
      expect.arrayContaining([
        { midi: 36, atMs: 0 },
        { midi: 38, atMs: 750 },
        { midi: 36, atMs: 1500 },
        { midi: 38, atMs: 2250 },
      ])
    );
    expect(groovePreviews('rock', preview.name, '4/4')).not.toContainEqual(
      preview
    );
  });

  it('targets only the drum track and retains the score grid', () => {
    const score = createEmptyScore({ title: 'Test', measures: 4 });
    expect(prepareGrooveVariation(score, 'Vary the kit')).toBeNull();
    const kit = { ...score.tracks[0], id: 'kit', clef: 'percussion' as const };
    const request = prepareGrooveVariation(
      { ...score, tracks: [...score.tracks, kit] },
      'Vary the kit',
      'funk'
    );
    expect(request?.range.trackIds).toEqual(['kit']);
    expect(
      request?.selectedFragment.tracks.map(track => track.trackId)
    ).toEqual(['kit']);
    expect(request?.constraints).toMatchObject({
      preserveMeasureCount: true,
      preserveTimeSignatures: true,
      preserveTempoEvents: true,
    });
    expect(request?.style).toBe('funk');
  });
});
