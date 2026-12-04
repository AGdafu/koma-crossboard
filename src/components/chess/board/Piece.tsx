import { type Piece as GamePiece, type ShogiKind, isChessKind } from "@cs/shared";
import { useSkins } from "../skins/SkinContext";
import { asset } from "@/lib/basePath";
import "./Piece.css";

const SYMBOL: Record<ShogiKind, string> = {
  OU: "OU", HI: "HI", KAKU: "KA", KIN: "KI", GIN: "GI", KEI: "KE", KYO: "KY", FU: "FU",
};
const PROMOTED: Partial<Record<ShogiKind, string>> = {
  HI: "RY", KAKU: "UM", GIN: "NG", KEI: "NK", KYO: "NY", FU: "TO",
};

export function Piece({ piece, flip = false }: { piece: GamePiece; flip?: boolean }) {
  const { chessSrc, shogi } = useSkins();
  if (isChessKind(piece.kind)) {
    return <img className="piece piece--chess" src={chessSrc(piece.kind, piece.side)} alt={piece.kind} draggable={false} />;
  }
  const symbol = (piece.promoted && PROMOTED[piece.kind]) || SYMBOL[piece.kind];
  const reversedAsset = piece.side === "chess";
  const src = asset(`/pieces/shogi/${shogi.assetDir}/${reversedAsset ? 1 : 0}${symbol}.svg`);
  const rotate = flip !== reversedAsset ? "180deg" : undefined;
  if (shogi.id === "simple-kanji") {
    return (
      <span className="piece piece--ink" data-flipped={flip}>
        <img src={src} alt={piece.kind} style={{ rotate }} draggable={false} />
      </span>
    );
  }
  return <img className="piece piece--wooden" src={src} alt={piece.kind} style={{ rotate }} draggable={false} />;
}
