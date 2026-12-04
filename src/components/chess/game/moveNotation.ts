import { idx, inCheck, type GameState, type Position } from "@cs/shared";

const KANJI: Record<string, string> = {
  OU: "玉", HI: "飛", KAKU: "角", KIN: "金", GIN: "銀", KEI: "桂", KYO: "香", FU: "歩",
  K: "K", Q: "Q", R: "R", B: "B", N: "N", P: "P",
};
const FILES = "abcdefghi";

function boardCount(pos: Position): number {
  let n = 0;
  for (const p of pos) if (p) n++;
  return n;
}

export interface MoveLabel {
  side: "chess" | "shogi";
  text: string;
}

/**
 * 由一手的快照(及其前一手快照)推导棋谱记号。纯函数,便于单测。
 * 记号:升变前缀 "+",吃子 "×"(含吃过路兵),打入 "*",将军后缀 "+"。
 * @param snap 这一手之后的局面
 * @param prev 这一手之前的局面(用于判定吃子/打入;缺省则不标这两类)
 */
export function moveLabel(snap: GameState, prev?: GameState): MoveLabel | null {
  const lm = snap.lastMove;
  if (!lm) return null;
  const p = snap.position[idx(lm.file, lm.rank)];
  const coord = `${FILES[lm.file]}${lm.rank + 1}`;
  // snap.turn = 这一手之后轮到的一方,即被将的一方;若其最后一王被攻击则这一手是将军
  const check = inCheck(snap.position, snap.turn) ? "+" : "";
  if (!p) return { side: snap.turn === "chess" ? "shogi" : "chess", text: coord + check };

  const k = (p.promoted ? "+" : "") + (KANJI[p.kind] ?? p.kind);
  let sep = "";
  if (prev) {
    const d = boardCount(snap.position) - boardCount(prev.position);
    if (d < 0) sep = "×";       // 吃子(普通吃子与吃过路兵都使盘面少一子)
    else if (d > 0) sep = "*";  // 打入(盘面多一子)
  }
  return { side: p.side, text: `${k}${sep}${coord}${check}` };
}

/** 把整局快照序列转成可复制/分享的文本棋谱,每手一行。纯函数。 */
export function transcript(snaps: GameState[]): string {
  const lines: string[] = [];
  for (let i = 1; i < snaps.length; i++) {
    const m = moveLabel(snaps[i], snaps[i - 1]);
    lines.push(`${i}. ${m?.text ?? "—"}`);
  }
  return lines.join("\n");
}
