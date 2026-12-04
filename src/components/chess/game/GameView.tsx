import { useEffect, useRef, useState } from "react";
import { otherSide, type Action, type GameState, type Side, type Profile, type Piece, type Square } from "@cs/shared";
import { GameBoard } from "./GameBoard";
import { MoveHistory } from "./MoveHistory";
import { useHistory } from "./useHistory";
import "./GameView.css";

export interface GameViewProps {
  live: GameState;
  submit: (a: Action) => void;
  canPlay: boolean;        // 当前用户此刻有权落子(本地=true;联机=轮到我)
  resetKey: string;        // 一局标识,变化即新对局
  basePerspective?: Side;  // 默认下方一侧(联机=mySide;本地=将棋方)
  mySide?: Side;
  opponent?: Profile;
  myProfile?: Profile;
  onReset?: () => void;
  onRematch?: () => void;
  onLeave?: () => void;
  note?: string;
  handoff?: boolean;
  rotating?: boolean;
  onTurnEnd?: () => void;
  historyStorageKey?: string;
}

export function GameView(props: GameViewProps) {
  const { live, submit, canPlay, resetKey, basePerspective } = props;
  const hist = useHistory(live, resetKey, props.historyStorageKey);
  const display = hist.snaps[hist.view];
  const replay = !hist.atLatest;
  const enabled = canPlay && hist.atLatest && !live.result;

  const [flipped, setFlipped] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setFlipped(false), 0); return () => window.clearTimeout(id); }, [resetKey]);
  const base = basePerspective ?? "shogi";
  const perspective = flipped ? otherSide(base) : base;
  const [captureFx, setCaptureFx] = useState<{ piece: Piece; square: Square; key: number } | null>(null);
  const previousLive = useRef(live);
  useEffect(() => {
    const before = previousLive.current;
    previousLive.current = live;
    if (before === live) return;
    const capturedAt = before.position.findIndex((piece, i) =>
      piece?.side !== before.turn && piece != null && live.position[i]?.side !== piece.side
    );
    if (capturedAt < 0) return;
    const piece = before.position[capturedAt]!;
    const id = window.requestAnimationFrame(() => setCaptureFx({ piece, square: { file: capturedAt % 9, rank: Math.floor(capturedAt / 9) }, key: Date.now() }));
    return () => window.cancelAnimationFrame(id);
  }, [live]);
  useEffect(() => {
    if (!captureFx) return;
    const id = window.setTimeout(() => setCaptureFx(null), 760);
    return () => window.clearTimeout(id);
  }, [captureFx]);

  // 键盘回放导航:← 上一步 / → 下一步 / Home 开局 / End 最新。histRef 取最新闭包,避免重复挂载监听。
  const histRef = useRef(hist);
  useEffect(() => { histRef.current = hist; }, [hist]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const h = histRef.current;
      switch (e.key) {
        case "ArrowLeft": h.prev(); break;
        case "ArrowRight": h.next(); break;
        case "Home": h.first(); break;
        case "End": h.last(); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="gameview">
      <div className="gameview__main">
        <GameBoard
          state={display}
          submit={submit}
          enabled={enabled}
          perspective={perspective}
          replay={replay}
          mySide={props.mySide}
          opponent={props.opponent}
          myProfile={props.myProfile}
          onReset={props.onReset}
          onRematch={props.onRematch}
          onLeave={props.onLeave}
          note={props.note}
          handoff={props.handoff}
          rotating={props.rotating}
          onTurnEnd={props.onTurnEnd}
          captureFx={captureFx}
          historyPanel={<MoveHistory
            snaps={hist.snaps}
            view={hist.view}
            onSelect={hist.setView}
            onFirst={hist.first}
            onPrev={hist.prev}
            onNext={hist.next}
            onLast={hist.last}
            onFlip={() => setFlipped((f) => !f)}
          />}
        />
      </div>
    </div>
  );
}
