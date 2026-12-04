import { BOARD_SIZE, idx, isChessKind, type Position, type Square as Sq, type Side, type Piece as PieceT } from "@cs/shared";
import { Square } from "./Square";
import { Piece } from "./Piece";
import { useSkins } from "../skins/SkinContext";
import { asset } from "@/lib/basePath";
import "./Board.css";

export interface BoardProps {
  position: Position;
  selected?: Sq | null;
  destinations?: Sq[];
  lastMove?: Sq | null;
  checkSquares?: Sq[];        // 正被将军的最后一王(高亮)
  perspective?: Side; // 谁在下方(默认将棋方)
  onCellClick?: (file: number, rank: number) => void;
  rotating?: boolean;
  onTurnEnd?: () => void;
  captureFx?: { piece: PieceT; square: Sq; key: number } | null;
}

export function Board({ position, selected, destinations = [], lastMove, checkSquares = [], perspective = "shogi", onCellClick, rotating, onTurnEnd, captureFx }: BoardProps) {
  const { theme } = useSkins();
  const destSet = new Set(destinations.map((d) => idx(d.file, d.rank)));
  const checkSet = new Set(checkSquares.map((d) => idx(d.file, d.rank)));

  // 将棋视角:上=rank8(国象底线),下=rank0;国象视角:整盘旋转 180°
  const asc = Array.from({ length: BOARD_SIZE }, (_, i) => i);
  const ranks = perspective === "chess" ? asc : [...asc].reverse(); // 从上到下渲染的 rank 顺序
  const files = perspective === "chess" ? [...asc].reverse() : asc;  // 从左到右渲染的 file 顺序

  // 边缘坐标:最左列标行号(1–9),最底行标列名(a–i);跟随渲染顺序,自动适配视角翻转。
  const leftFile = files[0];
  const bottomRank = ranks[ranks.length - 1];

  const cells = [];
  for (const rank of ranks) {
    for (const file of files) {
      const piece = position[idx(file, rank)];
      const here = idx(file, rank);
      const isDest = destSet.has(here);
      cells.push(
        <Square
          key={`${file}-${rank}`}
          file={file}
          rank={rank}
          selected={!!selected && selected.file === file && selected.rank === rank}
          isDest={isDest}
          isCapture={isDest && !!piece}
          isLast={!!lastMove && lastMove.file === file && lastMove.rank === rank}
          inCheck={checkSet.has(here)}
          rankLabel={file === leftFile ? String(rank + 1) : undefined}
          fileLabel={rank === bottomRank ? String.fromCharCode(97 + file) : undefined}
          onClick={onCellClick}
        >
          {piece && <Piece piece={piece} flip={piece.side !== perspective} />}
          {captureFx?.square.file === file && captureFx.square.rank === rank && (
            <div key={captureFx.key} className={`capture-ghost capture-ghost--${isChessKind(captureFx.piece.kind) ? "chess" : "shogi"}`} aria-hidden>
              {isChessKind(captureFx.piece.kind) ? [0, 1, 2].map((part) => <span key={part} className={`capture-ghost__shard capture-ghost__shard--${part}`}><Piece piece={captureFx.piece} flip={captureFx.piece.side !== perspective} /></span>) : <Piece piece={captureFx.piece} flip={captureFx.piece.side !== perspective} />}
            </div>
          )}
        </Square>
      );
    }
  }
  return (
    <div className={`board-wrap${rotating ? " board-wrap--turning" : ""}`} onAnimationEnd={(e) => {
      if (e.target === e.currentTarget && e.animationName === "board-handoff") onTurnEnd?.();
    }}>
      <div className="board" style={{ borderColor: theme.border, backgroundColor: theme.border }}>
        {cells}
        <div className="board__river" aria-hidden style={{
          backgroundColor: theme.river,
          backgroundImage: `url(${asset("/chess/river/riverbend-a.webp")})`,
        }} />
      </div>
    </div>
  );
}
