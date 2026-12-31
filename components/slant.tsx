import type { ReactNode } from "react";

/** A white strip with slanted ends and black text. Its left end sits just off the screen. */
export function Slant({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`-ml-4 block w-max -skew-x-12 border-4 border-black bg-white pr-4 pl-4 text-black ${className}`}>
      <span className="block skew-x-12 pl-safe whitespace-nowrap">{children}</span>
    </span>
  );
}
