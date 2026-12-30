"use client";

import { useActionState } from "react";
import { openStation } from "@/app/actions";

export function StationSearch() {
  const [state, action, pending] = useActionState(openStation, {
    text: "",
    error: null,
  });

  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="station" className="font-medium">
        Airport code
      </label>
      <div className="flex gap-2">
        <input
          id="station"
          name="station"
          defaultValue={state.text}
          placeholder="FAOR or JNB"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={state.error !== null}
          aria-describedby={state.error ? "station-error" : undefined}
          className="min-w-0 flex-1 rounded-md border border-current/50 bg-transparent px-3 py-2 font-mono uppercase placeholder:text-foreground/60"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
        >
          {pending ? "Opening…" : "Show weather"}
        </button>
      </div>
      {state.error && (
        <p id="station-error" role="alert" className="text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}
