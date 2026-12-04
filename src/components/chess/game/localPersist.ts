import type { GameState, Side } from "@cs/shared";

// 本地"双人同机"对局的断点续存:意外刷新不丢局。
// 版本化 key —— 若日后 GameState 结构变化,递增版本即可让旧存档自然失效。
const STORAGE_KEY = "cs:local-game:v1";

function isSide(v: unknown): v is Side {
  return v === "chess" || v === "shogi";
}

// 只做"形状"校验:够格被 React 当成 GameState 渲染即可。
// 规则合法性由引擎在落子时保证,这里不重复。
function looksLikeState(v: unknown): v is GameState {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  if (!Array.isArray(s.position) || s.position.length !== 81) return false;
  if (!isSide(s.turn)) return false;
  const hands = s.hands as Record<string, unknown> | undefined;
  if (!hands || typeof hands !== "object") return false;
  if (!Array.isArray(hands.chess) || !Array.isArray(hands.shogi)) return false;
  return true;
}

export function loadLocalGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return looksLikeState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalGame(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 隐私模式 / 配额已满 —— 存不下就算了,不影响对局。
  }
}

export function clearLocalGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 同上,忽略。
  }
}
