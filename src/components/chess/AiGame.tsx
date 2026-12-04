"use client";
import { useState, useEffect, useCallback } from "react";
import { createInitialState, applyAction, legalActions, otherSide, type Action, type GameState, type Side } from "@cs/shared";
import { GameView } from "@/components/chess/game/GameView";
import { SkinProvider } from "@/components/chess/skins/SkinContext";

const ix = (f:number,r:number) => f + r*9;

function pickMove(s: GameState): Action {
  const acts = legalActions(s);
  const cap = acts.filter(a => a.type==="move" && s.position[ix(a.to.file,a.to.rank)]!==null);
  const pool = cap.length>0 ? cap : acts;
  return pool[Math.floor(Math.random()*pool.length)];
}

function AiGameInner({ side }: { side: Side }) {
  const [s, setS] = useState(createInitialState);
  const ai = otherSide(side);
  const msg = s.result?.kind === "draw" ? "和棋" : s.result?.kind === "win" ? (s.result.winner === side ? "你赢了" : "AI 赢了") : "";

  useEffect(() => {
    if (s.turn !== ai || s.result) return;
    const id = setTimeout(() => {
      setS(prev => applyAction(prev, pickMove(prev)));
    }, 600);
    return () => clearTimeout(id);
  }, [s, ai]);

  const submit = useCallback((a: Action) => {
    setS(prev => applyAction(prev, a));
  }, []);

  return (
    <div>
      {msg && <div className="ai-result">{msg}</div>}
      <GameView live={s} submit={submit} canPlay={s.turn===side&&!s.result} resetKey={`ai-${side}`} basePerspective={side} />
    </div>
  );
}

export default function AiGame({ side }: { side: Side }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setMounted(true), 0); return () => window.clearTimeout(id); }, []);

  if (!mounted) {
    return (
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",color:"#384d45"}}>
        棋盘加载中…
      </div>
    );
  }

  return (
    <SkinProvider>
      <AiGameInner side={side} />
    </SkinProvider>
  );
}
