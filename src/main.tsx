import { createRoot } from "react-dom/client";
import { useState } from "react";
import { createInitialState, type Side } from "@cs/shared";
import { SkinProvider } from "./components/chess/skins/SkinContext";
import { Board } from "./components/chess/board/Board";
import { LocalGame } from "./components/chess/game/LocalGame";
import { RulesPanel } from "./components/chess/game/RulesPanel";
import AiGame from "./components/chess/AiGame";
import { createRoom, Room } from "./Room";
import "./style.css";

const params = new URLSearchParams(location.search);
const room = params.get("room");
const mode = params.get("mode");
const initial = createInitialState();

function Home() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const last = localStorage.getItem("crossboard-room");

  async function inviteFriend() {
    setBusy(true);
    try { await createRoom(); }
    catch {
      setError("暂时无法创建房间，请再试一次。");
      setBusy(false);
    }
  }

  return <main className="home">
    <section className="cover">
      <div className="intro">
        <h1>国象 <i>×</i> 将棋</h1>
        <p>将棋先行，国象守双王。<br/>隔河布阵，让吃下的棋子再度登场。</p>
        <button className="primary create" disabled={busy} onClick={inviteFriend}>{busy ? "正在创建房间…" : "创建好友房间"}</button>
        <div className="modes"><a href="?mode=local">本地双人</a><a href="?mode=ai">人机对战</a></div>
        {last && <a className="resume" href={"?room=" + encodeURIComponent(last)}>回到上次的房间</a>}
        {error && <p role="alert">{error}</p>}
      </div>
      <figure className="showboard" aria-label="九乘九混合棋盘的开局布局"><div inert><Board position={initial.position}/></div></figure>
    </section>
  </main>;
}

function App() {
  const [side, setSide] = useState<Side | null>(null);
  const [rules, setRules] = useState(false);
  const atHome = !room && mode !== "local" && mode !== "ai";
  return <SkinProvider>
    <div className={atHome ? "site site--cover" : "site site--play"}>
      <header className="top"><a className="brand" href="/"><span className="seal" aria-hidden="true">弈</span>国象 × 将棋</a>
        <nav>{!atHome && <a href="/">返回封面</a>}<button onClick={() => setRules(true)}>对弈规则</button></nav>
      </header>
      {room ? <Room id={room}/> : mode === "local" ? <LocalGame/> : mode === "ai" ?
        (side ? <AiGame side={side}/> : <main className="lobby panel">
          <h1>选择执方</h1><p>将棋走第一步。选好一方，就可以和电脑对弈。</p>
          <div className="modes"><button onClick={() => setSide("shogi")}>执将棋 · 先手</button><button onClick={() => setSide("chess")}>执国象 · 后手</button></div>
        </main>) : <Home/>}
      <footer><details><summary>棋子与画作署名</summary><p>背景取自歌川广重《木曾路之山川》。<a href="https://www.clevelandart.org/art/1930.180">克利夫兰艺术博物馆藏品 · CC0</a></p><p><a href="/pieces/shogi/LISHOGI-COPYING.md">将棋作者与授权</a> · <a href="/pieces/LICHESS-PIECES-COPYING.md">国象作者与授权</a> · <a href="/chess/river/RIVERBEND-LICENSE.txt">水流授权</a></p></details></footer>
    </div>
    {rules && <RulesPanel onClose={() => setRules(false)}/>}
  </SkinProvider>;
}
createRoot(document.getElementById("root")!).render(<App/>);
