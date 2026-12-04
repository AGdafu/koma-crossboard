export interface BoardTheme {
  id: string;
  name: string;
  woodLight: string;
  woodDark: string;
  chessLight: string;
  chessDark: string;
  river: string;
  border: string;
  texture: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: "maple", name: "A · 枫木", woodLight: "#d9bb88", woodDark: "#aa7547", chessLight: "#eadbc1", chessDark: "#74533a", river: "#8daeb0", border: "#4b301f", texture: "/chess/boards/maple.jpg" },
  { id: "marble", name: "B · 黑白大理石", woodLight: "#d8b982", woodDark: "#c8a56e", chessLight: "#ffffff", chessDark: "#555a60", river: "#8daeb0", border: "#202224", texture: "/chess/boards/marble-bw.jpg" },
  { id: "leather", name: "C · 皮革", woodLight: "#d8c58f", woodDark: "#966f3d", chessLight: "#eee4c4", chessDark: "#756044", river: "#8daeb0", border: "#4c3923", texture: "/chess/boards/leather.jpg" },
];

export interface ChessSet { id: string; name: string }
// id 即 public/pieces/<id>/ 目录名
export const CHESS_SETS: ChessSet[] = [
  { id: "minimal-warmth", name: "A · Minimal Warmth" },
  { id: "firi", name: "B · Firi" },
  { id: "chessnut", name: "C · Chessnut" },
  { id: "shapes", name: "D · Shapes" },
];

export type ShogiGlyph = "single" | "double";
export interface ShogiStyle { id: string; name: string; bg: string; text: string; glyph: ShogiGlyph; surface: "wood" | "native"; assetDir?: string }
export const SHOGI_STYLES: ShogiStyle[] = [
  { id: "kanji3d", name: "A · 立体汉字木棋", bg: "none", text: "#2a1606", glyph: "single", surface: "native", assetDir: "1kanji_3d" },
  { id: "kanji2-3d", name: "B · 双字立体木棋", bg: "none", text: "#241204", glyph: "double", surface: "native", assetDir: "2kanji_3d" },
  { id: "simple-kanji", name: "E · 简体汉字棋", bg: "none", text: "#241204", glyph: "single", surface: "native", assetDir: "simple_kanji" },
];

export interface Skins { board: string; chessSet: string; shogiStyle: string }
export const DEFAULT_SKINS: Skins = { board: "marble", chessSet: "chessnut", shogiStyle: "kanji3d" };

export const SKINS_KEY = "cs_skins";

export function loadSkins(): Skins {
  try {
    const raw = localStorage.getItem(SKINS_KEY);
    if (raw) {
      const saved = { ...DEFAULT_SKINS, ...JSON.parse(raw) } as Skins;
      if (!BOARD_THEMES.some((item) => item.id === saved.board)) saved.board = DEFAULT_SKINS.board;
      if (!CHESS_SETS.some((item) => item.id === saved.chessSet)) saved.chessSet = DEFAULT_SKINS.chessSet;
      if (!SHOGI_STYLES.some((item) => item.id === saved.shogiStyle)) saved.shogiStyle = DEFAULT_SKINS.shogiStyle;
      return saved;
    }
  } catch { /* ignore */ }
  return DEFAULT_SKINS;
}
export function boardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
export function shogiStyle(id: string): ShogiStyle {
  return SHOGI_STYLES.find((s) => s.id === id) ?? SHOGI_STYLES[0];
}
