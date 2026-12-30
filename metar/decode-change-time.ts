export type ChangeTime = {
  kind: "change-time";
  when: "from" | "by" | "at";
  hour: number;
  minute: number;
};

const words = new Map<string, ChangeTime["when"]>([
  ["FM", "from"],
  ["TL", "by"],
  ["AT", "at"],
]);

/** "TL1100" means: no later than 11:00 UTC. */
export function decodeChangeTime(group: string): ChangeTime | null {
  const [, word, hour, minute] = /^([A-Z]{2})(\d{2})(\d{2})$/.exec(group) ?? [];
  const when = words.get(word ?? "");
  if (!when || !hour || !minute) return null;

  return {
    kind: "change-time",
    when,
    hour: Number(hour),
    minute: Number(minute),
  };
}
