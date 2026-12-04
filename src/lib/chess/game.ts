import {
  type Position, type Square, type Piece, type Side, type PieceKind, type ChessKind,
  idx, otherSide, forward, inBounds, pieceAt, isChessKind, inShogiPromoZone, chessPromoRank,
} from "./types";
import { createInitialPosition } from "./initialPosition";
import { pieceTargets, isAttackedBy } from "./moves";

// ---- 行棋动作 ----
export interface BoardMove {
  type: "move";
  from: Square;
  to: Square;
  promote?: boolean;          // 将棋升变
  promoteTo?: ChessKind;      // 国象兵升变目标(Q/R/B/N)
  castle?: "left" | "right";  // 王车易位(仅国象):左 = 与 file0 车,右 = 与 file8 车
}
export interface DropMove {
  type: "drop";
  kind: PieceKind;
  fromChess: boolean;
  to: Square;
}
export type Action = BoardMove | DropMove;

// ---- 手牌 / 对局状态 ----
export interface HandGroup { kind: PieceKind; fromChess: boolean; count: number }
export type GameResult =
  | { kind: "win"; winner: Side; reason: "checkmate" | "king-captured" }
  | { kind: "draw" };

export interface GameState {
  position: Position;
  turn: Side;
  hands: { chess: HandGroup[]; shogi: HandGroup[] };
  lastMove?: Square;
  enPassant?: Square;   // 吃过路兵目标格:国象式兵刚走两格时被越过的中间格,仅对下一手有效
  result?: GameResult;
}

export function createInitialState(): GameState {
  return {
    position: createInitialPosition(),
    turn: "shogi",
    hands: { chess: [], shogi: [] },
  };
}

// ---- 王 / 将军 ----
function isRoyal(p: Piece): boolean {
  return p.kind === (p.side === "chess" ? "K" : "OU");
}
export function kingCount(pos: Position, side: Side): number {
  let n = 0;
  for (const p of pos) if (p && p.side === side && isRoyal(p)) n++;
  return n;
}
export function inCheck(pos: Position, side: Side): boolean {
  return pos.some((p, i) => !!p && p.side === side && isRoyal(p) &&
    isAttackedBy(pos, { file: i % 9, rank: Math.floor(i / 9) }, otherSide(side)));
}
export function checkedKingSquares(pos: Position): Square[] {
  const checked: Square[] = [];
  pos.forEach((p, i) => {
    if (!p || !isRoyal(p)) return;
    const square = { file: i % 9, rank: Math.floor(i / 9) };
    if (isAttackedBy(pos, square, otherSide(p.side))) checked.push(square);
  });
  return checked;
}

// ---- 升变判定 ----
function isShogiPromotable(p: Piece): boolean {
  if (p.promoted) return false;
  return p.kind === "HI" || p.kind === "KAKU" || p.kind === "GIN"
    || p.kind === "KEI" || p.kind === "KYO" || p.kind === "FU";
}
// 将棋小子落在无法再走的格 → 强制升变
function shogiMustPromote(kind: PieceKind, toRank: number): boolean {
  if (kind === "FU" || kind === "KYO") return toRank === 8;
  if (kind === "KEI") return toRank >= 7;
  return false;
}
function chessPawnPromotes(p: Piece, toRank: number): boolean {
  return isChessKind(p.kind) && p.kind === "P" && toRank === chessPromoRank(p.side);
}

// ---- 生成某格的走子动作(含升变变体)----
function boardMovesFromSquare(pos: Position, from: Square, enPassant?: Square): BoardMove[] {
  const p = pos[idx(from.file, from.rank)];
  if (!p) return [];
  const acts: BoardMove[] = [];
  for (const to of pieceTargets(pos, from, false)) {
    if (chessPawnPromotes(p, to.rank)) {
      // 国象兵到底线:强制升变,默认后(UI 可改)
      acts.push({ type: "move", from, to, promoteTo: "Q" });
      continue;
    }
    if (p.side === "shogi" && isShogiPromotable(p) &&
        (inShogiPromoZone(from.rank) || inShogiPromoZone(to.rank))) {
      const must = shogiMustPromote(p.kind, to.rank);
      acts.push({ type: "move", from, to, promote: true });
      if (!must) acts.push({ type: "move", from, to });
      continue;
    }
    acts.push({ type: "move", from, to });
  }
  // 吃过路兵:国象式兵(kind "P",含被将棋打入仍走国象的兵)斜前一格正好落在 enPassant 空格
  if (p.kind === "P" && enPassant) {
    const r1 = from.rank + forward(p.side);
    if (enPassant.rank === r1 && Math.abs(enPassant.file - from.file) === 1
        && inBounds(enPassant.file, r1) && !pieceAt(pos, enPassant.file, r1)) {
      acts.push({ type: "move", from, to: { file: enPassant.file, rank: r1 } });
    }
  }
  return acts;
}

// ---- 打入(仅将棋方)----
function fileHasUnpromotedShogiPawn(pos: Position, file: number, side: Side): boolean {
  for (let r = 0; r < 9; r++) {
    const p = pos[idx(file, r)];
    if (p && p.side === side && p.kind === "FU" && !p.promoted && !p.fromChess) return true;
  }
  return false;
}
function canDropOn(pos: Position, g: HandGroup, side: Side, to: Square): boolean {
  if (pieceAt(pos, to.file, to.rank)) return false; // 必须空格
  // 落子后无法再走的格(以所有者前进方向计)
  const dir = forward(side);
  const lastRank = dir === 1 ? 8 : 0;
  const secondLast = dir === 1 ? 7 : 1;
  if (!g.fromChess) {
    if ((g.kind === "FU" || g.kind === "KYO") && to.rank === lastRank) return false;
    if (g.kind === "KEI" && (to.rank === lastRank || to.rank === secondLast)) return false;
    if (g.kind === "FU" && fileHasUnpromotedShogiPawn(pos, to.file, side)) return false; // 二步
  } else {
    // 国象兵不得打入对方底线后两排(行8/行9,镜像行1/行2):落地即升变或无法走子
    if (g.kind === "P" && (to.rank === lastRank || to.rank === secondLast)) return false;
  }
  return true;
}
function dropMoves(pos: Position, side: Side, hands: HandGroup[]): DropMove[] {
  const acts: DropMove[] = [];
  for (const g of hands) {
    if (g.count <= 0) continue;
    for (let r = 0; r < 9; r++) for (let f = 0; f < 9; f++) {
      const to = { file: f, rank: r };
      if (canDropOn(pos, g, side, to)) acts.push({ type: "drop", kind: g.kind, fromChess: g.fromChess, to });
    }
  }
  return acts;
}

// ---- 应用动作 ----
function cloneHands(h: GameState["hands"]): GameState["hands"] {
  return { chess: h.chess.map((g) => ({ ...g })), shogi: h.shogi.map((g) => ({ ...g })) };
}
function addHand(hand: HandGroup[], kind: PieceKind, fromChess: boolean): void {
  const g = hand.find((x) => x.kind === kind && x.fromChess === fromChess);
  if (g) g.count++; else hand.push({ kind, fromChess, count: 1 });
}
function removeHand(hand: HandGroup[], kind: PieceKind, fromChess: boolean): void {
  const i = hand.findIndex((x) => x.kind === kind && x.fromChess === fromChess);
  if (i < 0) return;
  hand[i].count--;
  if (hand[i].count <= 0) hand.splice(i, 1);
}

// 不计算胜负的纯应用(供合法性过滤复用,避免递归)
export function applyRaw(state: GameState, a: Action): GameState {
  const pos = state.position.slice();
  const side = state.turn;
  const hands = cloneHands(state.hands);

  if (a.type === "move") {
    const p = pos[idx(a.from.file, a.from.rank)]!;
    // 王车易位:同时移动王与车并标记 moved;无吃子、不留过路兵。车的方位由王的行进方向推导,
    // 不信任 castle 标签的字面值(防伪造方向)。
    if (a.castle) {
      const left = a.to.file < a.from.file;
      const rookFrom = left ? 0 : 8;
      const rookTo = left ? a.to.file + 1 : a.to.file - 1;
      pos[idx(a.to.file, a.from.rank)] = { ...p, moved: true };
      pos[idx(a.from.file, a.from.rank)] = null;
      const rook = pos[idx(rookFrom, a.from.rank)];
      if (rook) {
        pos[idx(rookTo, a.from.rank)] = { ...rook, moved: true };
        pos[idx(rookFrom, a.from.rank)] = null;
      }
      return { position: pos, turn: otherSide(side), hands, lastMove: a.to };
    }
    const captured = pos[idx(a.to.file, a.to.rank)];
    if (captured && !isRoyal(captured)) {
      // 双方吃子均可入己方驹台:国象子保留 kind 标 fromChess,将棋子去升变;唯独后(Q)永久移除
      if (captured.kind === "Q") {
        /* 后不可打入,永久移除,不入任何一方驹台 */
      } else if (isChessKind(captured.kind)) {
        addHand(hands[side], captured.kind, true);
      } else {
        addHand(hands[side], captured.kind, false);
      }
    }
    // 吃过路兵:国象式兵斜走到 enPassant 空格 → 移除被越过的兵(落点同列、起点同行)
    if (p.kind === "P" && !captured && a.to.file !== a.from.file
        && state.enPassant && sameSq(a.to, state.enPassant)) {
      const epPawn = pos[idx(a.to.file, a.from.rank)];
      if (epPawn) addHand(hands[side], epPawn.kind, true); // 被吃的必是国象兵,入捕获方驹台
      pos[idx(a.to.file, a.from.rank)] = null;
    }
    let np: Piece = { ...p };
    if (a.promoteTo) np = { side: p.side, kind: a.promoteTo };
    else if (a.promote) np.promoted = true;
    // 国象王/车一经移动即失去易位权利
    if (np.side === "chess" && (np.kind === "K" || np.kind === "R")) np.moved = true;
    pos[idx(a.to.file, a.to.rank)] = np;
    pos[idx(a.from.file, a.from.rank)] = null;
    // 记录新的过路兵格:国象式兵直进两格,留下被越过的中间格供对方下一手吃
    let enPassant: Square | undefined;
    if (p.kind === "P" && a.to.file === a.from.file && Math.abs(a.to.rank - a.from.rank) === 2) {
      enPassant = { file: a.from.file, rank: (a.from.rank + a.to.rank) / 2 };
    }
    return { position: pos, turn: otherSide(side), hands, lastMove: a.to, enPassant };
  }
  // drop
  removeHand(hands[side], a.kind, a.fromChess);
  pos[idx(a.to.file, a.to.rank)] = { side, kind: a.kind, ...(a.fromChess ? { fromChess: true } : {}) };
  return { position: pos, turn: otherSide(side), hands, lastMove: a.to };
}

// ---- 王车易位(仅国象方,双王各自独立)----
// 国象底线 rank8 初始:file0 车 / file3 王 / file5 王 / file8 车。
// 左王(file3)向左与 file0 车易位;右王(file5)向右与 file8 车易位 —— 不跨越中央皇后。
const CHESS_HOME_RANK = 8;
function castleMoves(state: GameState): BoardMove[] {
  const pos = state.position;
  const r = CHESS_HOME_RANK;
  const out: BoardMove[] = [];

  const at = (f: number): Piece | null => pos[idx(f, r)];
  const unmovedKing = (f: number): boolean => { const p = at(f); return !!p && p.side === "chess" && p.kind === "K" && !p.moved; };
  const unmovedRook = (f: number): boolean => { const p = at(f); return !!p && p.side === "chess" && p.kind === "R" && !p.moved; };
  const empty = (...fs: number[]): boolean => fs.every((f) => !at(f));
  // 王起步格 + 经过格不被将棋攻击(落点安全由 legalActions 的应将过滤兜底)
  const pathSafe = (...fs: number[]): boolean =>
    fs.every((f) => !isAttackedBy(pos, { file: f, rank: r }, "shogi"));

  if (unmovedKing(3) && unmovedRook(0) && empty(1, 2) && pathSafe(3, 2))
    out.push({ type: "move", from: { file: 3, rank: r }, to: { file: 1, rank: r }, castle: "left" });
  if (unmovedKing(5) && unmovedRook(8) && empty(6, 7) && pathSafe(5, 6))
    out.push({ type: "move", from: { file: 5, rank: r }, to: { file: 7, rank: r }, castle: "right" });
  return out;
}

// 打步诘(uchifuzume):任一方"打入"兵(P)/步(FU)若直接把对方将死,则该打入非法。
// inCheck 自然为 false)。复用 legalActionsRaw(不含打步诘过滤)以避免递归。
function isPawnDropMate(state: GameState, a: Action): boolean {
  if (a.type !== "drop" || (a.kind !== "FU" && a.kind !== "P")) return false;
  const opp = otherSide(state.turn);
  const next = applyRaw(state, a); // next.turn = opp
  return inCheck(next.position, opp) && legalActionsRaw(next).length === 0;
}

// ---- 合法动作 ----
// legalActionsRaw:不含打步诘过滤的合法动作(供 isPawnDropMate 复用,避免递归)
function legalActionsRaw(state: GameState): Action[] {
  const side = state.turn;
  const pos = state.position;
  let acts: Action[] = [];
  for (let r = 0; r < 9; r++) for (let f = 0; f < 9; f++) {
    const p = pos[idx(f, r)];
    if (p && p.side === side) acts.push(...boardMovesFromSquare(pos, { file: f, rank: r }, state.enPassant));
  }
  // 双方均可打入己方驹台中的子;王车易位仅国象方
  acts.push(...dropMoves(pos, side, state.hands[side]));
  if (side === "chess") acts.push(...castleMoves(state));

  return acts.filter((a) => !inCheck(applyRaw(state, a).position, side));
}
export function legalActions(state: GameState): Action[] {
  // 打步诘禁手:双方均不得打入兵/步造成将死
  return legalActionsRaw(state).filter((a) => !isPawnDropMate(state, a));
}

function sameSq(a: Square, b: Square): boolean { return a.file === b.file && a.rank === b.rank; }

// UI 用:某格的合法落点(去重)
export function legalDestinations(state: GameState, from: Square): Square[] {
  const seen = new Set<number>();
  const out: Square[] = [];
  for (const a of legalActions(state)) {
    if (a.type === "move" && sameSq(a.from, from)) {
      const k = idx(a.to.file, a.to.rank);
      if (!seen.has(k)) { seen.add(k); out.push(a.to); }
    }
  }
  return out;
}
// UI 用:某手牌的合法落点
export function legalDropDestinations(state: GameState, kind: PieceKind, fromChess: boolean): Square[] {
  const out: Square[] = [];
  for (const a of legalActions(state))
    if (a.type === "drop" && a.kind === kind && a.fromChess === fromChess) out.push(a.to);
  return out;
}
// UI 用:某步是否可升 / 是否必须升
export function promotionOptions(state: GameState, from: Square, to: Square): { canPromote: boolean; canStay: boolean; isChessPawn: boolean } {
  let canPromote = false, canStay = false, isChessPawn = false;
  for (const a of legalActions(state)) {
    if (a.type !== "move" || !sameSq(a.from, from) || !sameSq(a.to, to)) continue;
    if (a.promoteTo) { isChessPawn = true; canPromote = true; }
    else if (a.promote) canPromote = true;
    else canStay = true;
  }
  return { canPromote, canStay, isChessPawn };
}

// ---- 应用动作并计算胜负 ----
export function applyAction(state: GameState, a: Action): GameState {
  const next = applyRaw(state, a);
  next.result = computeResult(next);
  return next;
}

// 评估当前局面胜负(side = state.turn 视角)
export function status(state: GameState): GameResult | undefined {
  return computeResult(state);
}

// 服务器权威校验:某动作是否在当前合法动作集中
export function isLegalAction(state: GameState, a: Action): boolean {
  const acts = legalActions(state);
  if (a.type === "drop") {
    return acts.some((b) => b.type === "drop" && b.kind === a.kind
      && b.fromChess === a.fromChess && sameSq(b.to, a.to));
  }
  // 国象兵升变:目标 kind 任选 Q/R/B/N,只要该 from→to 升变步合法
  if (a.promoteTo) {
    if (!(["Q", "R", "B", "N"] as string[]).includes(a.promoteTo)) return false;
    return acts.some((b) => b.type === "move" && sameSq(b.from, a.from) && sameSq(b.to, a.to) && !!b.promoteTo);
  }
  return acts.some((b) => b.type === "move" && sameSq(b.from, a.from)
    && sameSq(b.to, a.to) && !!b.promote === !!a.promote && !b.promoteTo
    && !!b.castle === !!a.castle);
}

function computeResult(state: GameState): GameResult | undefined {
  const pos = state.position;
  if (kingCount(pos, "chess") < 2) return { kind: "win", winner: "shogi", reason: "king-captured" };
  if (kingCount(pos, "shogi") === 0) return { kind: "win", winner: "chess", reason: "king-captured" };
  const side = state.turn;
  const moves = legalActions(state);
  if (moves.length === 0) {
    if (inCheck(pos, side)) return { kind: "win", winner: otherSide(side), reason: "checkmate" };
    return { kind: "draw" };
  }
  return undefined;
}

// 便捷:在 legalActions 里找一个匹配 from→to(+升变意向)的动作
export function findMove(state: GameState, from: Square, to: Square, promote?: boolean, promoteTo?: ChessKind): BoardMove | undefined {
  let fallback: BoardMove | undefined;
  for (const a of legalActions(state)) {
    if (a.type !== "move" || !sameSq(a.from, from) || !sameSq(a.to, to)) continue;
    if (promoteTo) { if (a.promoteTo) return { ...a, promoteTo }; continue; }
    if (promote === true && a.promote) return a;
    if (promote === false && !a.promote && !a.promoteTo) return a;
    fallback = a;
  }
  return fallback;
}

export { inBounds };
