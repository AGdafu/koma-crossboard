import type { ReactNode } from "react";
import { squareStyleKind } from "./boardTheme";
import { useSkins } from "../skins/SkinContext";
import { asset } from "@/lib/basePath";

export interface SquareProps {
  file: number;
  rank: number;
  children?: ReactNode;
  selected?: boolean;
  isDest?: boolean;
  isCapture?: boolean;
  isLast?: boolean;
  inCheck?: boolean;
  rankLabel?: string;
  fileLabel?: string;
  onClick?: (file: number, rank: number) => void;
}

export function Square({ file, rank, children, selected, isDest, isCapture, isLast, inCheck, rankLabel, fileLabel, onClick }: SquareProps) {
  const { theme } = useSkins();
  const kind = squareStyleKind(file, rank);
  const bg = {
    wood: (file + rank) % 2 === 0 ? theme.woodDark : theme.woodLight,
    light: theme.chessLight,
    dark: theme.chessDark,
    river: theme.river,
  }[kind];
  const cls = [
    "sq", `sq--${kind}`,
    selected && "sq--selected",
    isLast && "sq--last",
    inCheck && "sq--check",
  ].filter(Boolean).join(" ");
  const surface = kind === "river" ? undefined : kind === "wood" ? {
    backgroundColor: bg,
  } : {
    backgroundColor: bg,
    backgroundImage: `linear-gradient(${bg}${theme.id === "marble" ? "78" : "bc"}, ${bg}${theme.id === "marble" ? "78" : "bc"}), url(${asset(theme.texture)})`,
    backgroundBlendMode: theme.id === "marble" ? "screen, normal" : "normal",
  } as const;
  return (
    <div className={cls} style={surface} onClick={() => onClick?.(file, rank)}>
      {children}
      {isDest && !isCapture && <div className="sq__dot" aria-hidden />}
      {isDest && isCapture && <div className="sq__capture" aria-hidden />}
      {rankLabel && <span className="sq__coord sq__coord--rank" aria-hidden>{rankLabel}</span>}
      {fileLabel && <span className="sq__coord sq__coord--file" aria-hidden>{fileLabel}</span>}
    </div>
  );
}
