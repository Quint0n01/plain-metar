/** Turns " faor " into "FAOR", or gives null if it can't be an airport code. */
export function parseStation(text: string): string | null {
  const station = text.trim().toUpperCase();
  return /^[A-Z][A-Z0-9]{3}$/.test(station) ? station : null;
}
