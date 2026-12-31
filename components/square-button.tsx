import type { ComponentProps } from "react";

/** The black squares in the top corners. */
export function SquareButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={`absolute top-safe grid size-12 place-items-center border-2 border-white bg-black text-2xl font-black text-white hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black focus-visible:outline-4 focus-visible:outline-black ${className}`}
    />
  );
}
