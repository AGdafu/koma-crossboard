import { useState, useCallback, useEffect } from "react";
import { createInitialState, applyAction, type Action, type Side } from "@cs/shared";
import { GameView } from "./GameView";
import { loadLocalGame, saveLocalGame, clearLocalGame } from "./localPersist";

export function LocalGame() {
  const [state, setState] = useState(() => loadLocalGame() ?? createInitialState());
  const [epoch, setEpoch] = useState(0);
  const [perspective, setPerspective] = useState<Side>(state.turn);
  const [rotating, setRotating] = useState(false);
  const handoff = perspective !== state.turn;

  useEffect(() => { saveLocalGame(state); }, [state]);

  const submit = useCallback((a: Action) => {
    setRotating(true);
    setState((s) => applyAction(s, a));
  }, []);
  const finishTurn = useCallback(() => {
    setPerspective(state.turn);
    setRotating(false);
  }, [state.turn]);
  const reset = useCallback(() => {
    clearLocalGame();
    const initial = createInitialState();
    setState(initial);
    setPerspective(initial.turn);
    setRotating(false);
    setEpoch((e) => e + 1);
  }, []);

  return <GameView live={state} submit={submit} canPlay={!handoff} resetKey={`local-${epoch}`} onReset={reset} basePerspective={perspective} handoff={handoff} rotating={rotating} onTurnEnd={finishTurn} historyStorageKey="cs:local-history:v1" />;
}
