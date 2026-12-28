import { describe, expect, it } from 'vitest';
import { avatarSquare } from './avatar';

describe('shared avatar crop', () => {
  it('centers both landscape and portrait images on whole pixels', () => {
    expect(avatarSquare(4097, 3000)).toEqual({ x: 548, y: 0, side: 3000 });
    expect(avatarSquare(1001, 2550)).toEqual({ x: 0, y: 774, side: 1001 });
  });
});
