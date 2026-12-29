export type Time = {
  kind: "time";
  day: number;
  hour: number;
  minute: number;
};

/** "291600Z" is day 29 of the month, at 16:00 UTC. */
export function decodeTime(group: string): Time | null {
  const [, day, hour, minute] = /^(\d{2})(\d{2})(\d{2})Z$/.exec(group) ?? [];
  if (!day || !hour || !minute) return null;

  return {
    kind: "time",
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
}
