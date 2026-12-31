import type { Ref } from "react";
import type { MoveInfo } from "@/lib/moves/catalogue";
import { MoveIcon } from "./move-art";

/** The selected move, in the middle of the row. */
export function MiddleButton({ move, ref }: { move: MoveInfo; ref: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      aria-label={move.name}
      aria-pressed
      className="size-22 shrink-0 rounded-full border-4 border-white p-1 outline-offset-3 transition-transform duration-200 focus-visible:outline-3 focus-visible:outline-white motion-reduce:transition-none starting:scale-[.68]"
    >
      <span className="grid size-full place-items-center rounded-full bg-accent text-ink">
        <MoveIcon id={move.id} className="size-9" />
      </span>
    </button>
  );
}
