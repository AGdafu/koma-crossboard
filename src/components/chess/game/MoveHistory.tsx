import { useEffect, useRef, useState } from "react";
import type { GameState } from "@cs/shared";
import { moveLabel, transcript } from "./moveNotation";
import "./MoveHistory.css";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* 退回 execCommand */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

export interface MoveHistoryProps {
  snaps: GameState[];
  view: number;
  onSelect: (i: number) => void;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  onLast: () => void;
  onFlip: () => void;
}

export function MoveHistory({ snaps, view, onSelect, onFirst, onPrev, onNext, onLast, onFlip }: MoveHistoryProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const list = listRef.current;
    const active = activeRef.current;
    if (!list || !active) return;
    if (view === snaps.length - 1) {
      list.scrollTop = 0;
      return;
    }
    const listRect = list.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (activeRect.top < listRect.top) list.scrollTop -= listRect.top - activeRect.top;
    if (activeRect.bottom > listRect.bottom) list.scrollTop += activeRect.bottom - listRect.bottom;
  }, [view, snaps.length]);

  const hasMoves = snaps.length > 1;
  const onCopy = async () => {
    if (!hasMoves) return;
    if (await copyText(transcript(snaps))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  return (
    <div className="mh">
      <div className="mh__head">
        <span>棋谱</span>
        <div className="mh__head-btns">
          <button className="mh__flip" onClick={onCopy} disabled={!hasMoves} title="复制棋谱文本">
            {copied ? "✓ 已复制" : "⧉ 复制"}
          </button>
          <button className="mh__flip" onClick={onFlip} title="翻转棋盘视角">⟲ 翻转</button>
        </div>
      </div>

      <div className="mh__list" ref={listRef}>
        {snaps.slice(1).map((_, index) => {
          const i = snaps.length - 1 - index;
          const s = snaps[i];
          const m = moveLabel(s, snaps[i - 1]);
          const active = i === view;
          return (
            <button
              key={i}
              ref={active ? activeRef : null}
              className={`mh__row${active ? " mh__row--active" : ""}`}
              onClick={() => onSelect(i)}
            >
              <span className="mh__no">{i}</span>
              <span className={`mh__dot mh__dot--${m?.side ?? "chess"}`} />
              <span className="mh__mv">{m?.text ?? "—"}</span>
            </button>
          );
        })}
        {snaps.length <= 1 && <div className="mh__empty">还没有走子</div>}
      </div>

      <div className="mh__nav">
        <button onClick={onFirst} disabled={view === 0} title="开局 (Home)">⏮</button>
        <button onClick={onPrev} disabled={view === 0} title="上一步 (←)">◀</button>
        <button onClick={onNext} disabled={view >= snaps.length - 1} title="下一步 (→)">▶</button>
        <button onClick={onLast} disabled={view >= snaps.length - 1} title="最新 (End)">⏭</button>
      </div>

      <div className="mh__hint">
        <span>← → 上一步 / 下一步</span>
        <span>Home / End 开局 / 最新</span>
      </div>
    </div>
  );
}
