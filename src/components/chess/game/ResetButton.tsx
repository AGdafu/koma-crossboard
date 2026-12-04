import { useState } from "react";

export interface ResetButtonProps {
  onReset: () => void;
  needsConfirm?: boolean; // 对局已开始时才二次确认,空局直接重开不打扰
  label?: string;
}

// 本地对战现在会断点续存,误点"重新开局"会清掉真实存档 —— 故进行中需两步确认。
export function ResetButton({ onReset, needsConfirm = true, label = "重新开局" }: ResetButtonProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        className="game__btn"
        onClick={() => (needsConfirm ? setConfirming(true) : onReset())}
      >
        {label}
      </button>
    );
  }

  return (
    <span className="game__confirm">
      <span className="game__confirm-q">放弃当前对局?</span>
      <button
        className="game__btn game__btn--warn"
        onClick={() => { setConfirming(false); onReset(); }}
      >
        确认
      </button>
      <button className="game__btn" onClick={() => setConfirming(false)}>取消</button>
    </span>
  );
}
