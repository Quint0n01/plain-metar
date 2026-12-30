import type { DecodedGroup } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

type GroupsProps = { title: string; groups: DecodedGroup[] };

export function Groups({ title, groups }: GroupsProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <dl className="divide-y divide-current/15 border-y border-current/15">
        {groups.map(({ group, decoded }, index) => (
          <div key={index} className="flex flex-col gap-1 py-3 sm:flex-row">
            <dt className="w-32 shrink-0 font-mono text-sm sm:leading-6">
              {group}
            </dt>
            <dd className={decoded ? "" : "text-foreground/70"}>
              {decoded ? describeDecoded(decoded) : "Not decoded yet"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
