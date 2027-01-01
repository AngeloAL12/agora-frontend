const WALKING_METERS_PER_MINUTE = 80;

// Rounded to 10 m: the length is measured on an illustration, so more detail
// would be false precision.
export function roundMeters(meters: number): number {
  return Math.max(10, Math.round(meters / 10) * 10);
}

export function formatRouteSummary(meters: number): string {
  const minutes = Math.max(1, Math.round(meters / WALKING_METERS_PER_MINUTE));
  return `${roundMeters(meters)} m · ${minutes} min caminando`;
}
