import { useEffect, useRef } from "react";
import { MOVES } from "@/lib/moves/catalogue";
import { MoveIcon } from "./move-art";

export function MovePicker({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [selected]);

  return (
    <nav
      aria-label="Moves"
      className="absolute inset-x-0 bottom-0 overflow-x-auto pb-[max(0.75rem,env(safe-area-inset-bottom))] [scrollbar-width:none]"
    >
      {/* w-max with mx-auto: centred when it fits, scrolls from the start when it doesn't. */}
      <div className="mx-auto flex w-max gap-2 px-3">
        {MOVES.map((move, i) => (
          <button
            key={move.id}
            ref={i === selected ? selectedRef : undefined}
            aria-pressed={i === selected}
            onClick={() => onSelect(i)}
            className="flex h-12 items-center gap-2 whitespace-nowrap rounded-xl bg-black/65 px-3 text-sm font-medium text-white/75 outline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-cyan-400 aria-pressed:bg-white aria-pressed:text-black"
          >
            <MoveIcon id={move.id} />
            {move.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
