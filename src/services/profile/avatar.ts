/** Shared profile-picture preparation used by the platform image adapters. */
export const AVATAR_SIZE = 256;
export const AVATAR_JPEG_QUALITIES = [0.9, 0.75, 0.6, 0.45] as const;

export function avatarSquare(width: number, height: number) {
  const side = Math.min(width, height);
  return {
    x: Math.floor((width - side) / 2),
    y: Math.floor((height - side) / 2),
    side,
  };
}
