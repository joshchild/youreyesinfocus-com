import type { ReactNode } from "react";

const tones = ["rose", "clay", "blue", "sage"];

// Use the canonical path so aliases, refreshes and static builds agree.
export default function PhotoFrame({
  path,
  children,
  className = "",
}: {
  path: string;
  children: ReactNode;
  className?: string;
}) {
  const index = Array.from(path).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <div className={`photo-frame ${className}`.trim()} data-tone={tones[index % tones.length]}>
      {children}
    </div>
  );
}
