import { useState } from "react";
import type { ReactNode } from "react";
import { otherSide, checkedKingSquares, inCheck, type Action, type GameState, type Side, type Profile, type Piece, type Square } from "@cs/shared";
// perspective: 谁在棋盘下方
import { Board } from "../board/Board";
import { Hands } from "./Hands";
import { PromotionDialog } from "./PromotionDialog";
import { Avatar } from "../profile/Avatar";
import { useBoardInteraction } from "./useBoardInteraction";
import { ResetButton } from "./ResetButton";
import { RulesPanel } from "./RulesPanel";
import { SkinPicker } from "../skins/SkinPicker";
import "./GameBoard.css";

export interface GameBoardProps {
  state: GameState;
  submit: (a: Action) => void;
  enabled: boolean;
  mySide?: Side;          // 联机:本方执边
  opponent?: Profile;     // 联机:对手档案
  myProfile?: Profile;    // 联机:本方档案
  onReset?: () => void;   // 本地:重新开局
  onRematch?: () => void; // 联机:再来一局
  onLeave?: () => void;   // 联机:离开房间
  note?: string;
  perspective?: Side;     // 谁在下方(默认将棋方)
  replay?: boolean;       // 正在回放历史(非最新)
  handoff?: boolean;
  rotating?: boolean;
  onTurnEnd?: () => void;
  captureFx?: { piece: Piece; square: Square; key: number } | null;
  historyPanel?: ReactNode;
}

const sideName = (s: Side) => (s === "chess" ? "国象方" : "将棋方");

export function GameBoard(props: GameBoardProps) {
  const { state, submit, enabled, mySide, opponent, myProfile, onReset, onRematch, onLeave, note, perspective, replay, handoff, rotating, captureFx } = props;
  const ui = useBoardInteraction(state, submit, enabled);
  const [showRules, setShowRules] = useState(false);
  const result = state.result;
  const online = !!mySide;
  const checkSquares = checkedKingSquares(state.position);
  const checking = !result && inCheck(state.position, state.turn); // 行棋方最后一王被将

  let banner: string;
  if (result) {
    banner = result.kind === "draw"
      ? "和棋"
      : `${sideName(result.winner)}胜 · ${result.reason === "checkmate" ? "将死" : "擒王"}`;
  } else if (online) {
    banner = replay ? "正在回看棋谱" : state.turn === mySide ? `你的回合 · ${sideName(mySide!)}` : "等待对手落子";
  } else if (handoff) {
    banner = rotating ? `棋盘正转向${sideName(state.turn)}` : `请将鼠标交给${sideName(state.turn)}`;
  } else {
    banner = `轮到 ${sideName(state.turn)}`;
  }

  return (
    <div className="game">
      {online && mySide && (
        <div className="game__players">
          <span className={`game__player${state.turn === mySide && !result ? " game__player--turn" : ""}`}>
            {myProfile && <Avatar id={myProfile.avatar} size={30} />}
            <span>{myProfile?.nickname ?? "你"} · 执{sideName(mySide)}</span>
          </span>
          <span className="game__vs">VS</span>
          <span className={`game__player${state.turn !== mySide && !result ? " game__player--turn" : ""}`}>
            {opponent && <Avatar id={opponent.avatar} size={30} />}
            <span>{opponent?.nickname ?? "对手"} · 执{sideName(otherSide(mySide))}</span>
          </span>
        </div>
      )}

      <div className="game__bar">
        <span className={`game__status${result ? " game__status--result" : ` game__turn--${state.turn}`}`}>
          {result ? "🏁 " : "● "}{banner}
        </span>
        {checking && <span className="game__check">⚠ 将军</span>}
        <div className="game__controls">
          <SkinPicker />
          <button className="game__btn" onClick={() => setShowRules(true)}>📖 规则</button>
          {replay && <span className="game__note game__note--replay">🔁 回放中 · 点 ⏭ 回到最新</span>}
          {note && <span className="game__note">{note}</span>}
          {!online && onReset && <ResetButton onReset={onReset} needsConfirm={!!state.lastMove && !result} />}
          {online && result && onRematch && <button className="game__btn game__btn--accent" onClick={onRematch}>再来一局</button>}
          {online && onLeave && <button className="game__btn" onClick={onLeave}>离开</button>}
        </div>
      </div>

      <div className="game__play">
      <Board
        position={state.position}
        selected={ui.selectedSquare}
        destinations={ui.destinations}
        lastMove={state.lastMove}
        checkSquares={checkSquares}
        perspective={perspective}
        onCellClick={ui.clickCell}
        rotating={rotating}
        onTurnEnd={props.onTurnEnd}
        captureFx={captureFx}
      />

      <aside className="game__side" aria-label="对局信息">
      <Hands
        hand={state.hands.chess}
        active={enabled && state.turn === "chess" && !result}
        side="chess"
        selected={ui.handSelected}
        onSelect={ui.selectHand}
      />
      <Hands
        hand={state.hands.shogi}
        active={enabled && state.turn === "shogi" && !result}
        side="shogi"
        selected={ui.handSelected}
        onSelect={ui.selectHand}
      />
      {props.historyPanel}
      </aside>
      </div>

      {ui.pendingPromo && (
        <PromotionDialog promo={ui.pendingPromo} onChoose={ui.choosePromo} onCancel={ui.cancelPromo} />
      )}

      {showRules && <RulesPanel onClose={() => setShowRules(false)} />}
    </div>
  );
}
