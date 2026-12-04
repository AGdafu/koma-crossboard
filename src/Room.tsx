import { useEffect, useMemo, useRef, useState } from "react";
import { applyRaw, createInitialState, type Action, type GameState, type Side } from "@cs/shared";
import { GameBoard } from "./components/chess/game/GameBoard";
import { MoveHistory } from "./components/chess/game/MoveHistory";

type RoomState={id:string; side:Side|null; joined:boolean; revision:number; state:GameState; moves:Action[]; offer:{kind:"undo"|"draw";from:Side;target:number}|null; notice:string};
function identity(){
 let key=localStorage.getItem("crossboard-seat");
 if(!key){key=crypto.randomUUID();localStorage.setItem("crossboard-seat",key);}
 return key;
}
async function request(path:string, payload?:object){
 const res=await fetch(path,{method:payload?"POST":"GET",headers:{Authorization:"Bearer "+identity(),"Content-Type":"application/json"},body:payload?JSON.stringify(payload):undefined,cache:"no-store"});
 if(res.status===204)return null;
 const data=await res.json();
 if(!res.ok)throw new Error(data.message??"房间暂时无法连接。");
 return data;
}
export async function createRoom(){
 const {id}=await request("/api/rooms",{}); localStorage.setItem("crossboard-room",id);location.search="?room="+id;
}
export function Room({id}:{id:string}){
 const [room,setRoom]=useState<RoomState|null>(null), [busy,setBusy]=useState(false),[error,setError]=useState(""),[offline,setOffline]=useState(false);
 const [review,setReview]=useState<number|null>(null),[flip,setFlip]=useState(false),[copied,setCopied]=useState(false);
 const revision=useRef(-1);
 const path="/api/rooms/"+encodeURIComponent(id);
 function update(data:RoomState|null){
  if(!data || data.revision<revision.current)return;
  revision.current=data.revision;
  setRoom(data);if(data.side)localStorage.setItem("crossboard-room",id);
 }
 useEffect(()=>{
  let active=true, timer:ReturnType<typeof setTimeout>;
  async function poll(){
   try{
    const data=await request(path+"?since="+revision.current);
    if(active){update(data);setOffline(false);}
   }catch(e){if(active){setOffline(true);if(revision.current<0)setError((e as Error).message);}}
   if(active) timer=setTimeout(poll,1500);
  }
  poll();return()=>{active=false;clearTimeout(timer);};
 },[path]);
 async function act(type:string,action?:Action){
  if(busy || !room)return;
  setBusy(true);setError("");
  try{
   const data=await request(path,{type,revision:room.revision,action});
   update(data);setOffline(false);setReview(null);
  }catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 }
 const movesKey=JSON.stringify(room?.moves??[]);
 const snaps=useMemo(()=>{
  const states=[createInitialState()];
  for(const a of JSON.parse(movesKey))states.push(applyRaw(states[states.length-1],a));
  return states;
 },[movesKey]);
 const last=snaps.length-1, view=Math.min(review??last,last);
 const url=location.origin+"/?room="+encodeURIComponent(id);
 const invite=<div className="invite"><input aria-label="房间邀请链接" value={url} readOnly onFocus={e=>e.target.select()}/><button onClick={async()=>{try{await navigator.clipboard.writeText(url);setCopied(true);}catch{setError("请选中邀请链接后复制。");}}}>{copied?"已复制":"复制邀请链接"}</button></div>;
 if(!room || !room.side || !room.joined)return <section className="lobby panel"><h1>{!room?"正在读取房间":room.side?"等待好友入座":room.joined?"房间已满":"好友邀你对弈"}</h1>
 {room?.side && <><p>你执将棋。把链接发给好友，对方入座后即可走第一步。</p>{invite}</>}
 {room && !room.side && !room.joined && <><p>你将执国象，对方执将棋先行。</p><button className="primary" disabled={busy} onClick={()=>act("join")}>加入房间</button></>}
 {room && !room.side && room.joined && <p>这个房间已有两位棋手，可以返回首页另开一局。</p>}
 {error && <p role="alert">{error}</p>}</section>;
 const mine=room.side, live=room.state, offer=room.offer, playing=!live.result;
 const canMove=playing && !busy && !offline && !offer && live.turn===mine && view===last;
 const showView=(n:number)=>setReview(n===last?null:Math.max(0,Math.min(n,last)));
 const name=offer?.kind==="undo"?"悔棋":"和棋";
 return <section className="remote">
 <div className="matchTools" aria-label="联机操作">
 {offline && <span role="status">连接中断，正在重连…</span>}
 {offer?<><span>{offer.from===mine?"等待对方确认"+name:"对方申请"+name}{offer.kind==="undo"?" · 撤回 "+(last-offer.target)+" 步":""}</span>
 {offer.from===mine?<button disabled={busy} onClick={()=>act("cancel")}>撤回申请</button>:<><button className="primary" disabled={busy} onClick={()=>act("accept")}>同意{name}</button><button disabled={busy} onClick={()=>act("decline")}>拒绝</button></>}</>
 :<><span role="status">{room.notice||"好友对局"}</span>{playing && <><button disabled={busy || last<(live.turn===mine?2:1)} title="申请撤回到自己上一步落子前" onClick={()=>act("undo")}>申请悔棋</button><button disabled={busy} onClick={()=>act("draw")}>提议和棋</button></>}</>}
 {error && <span role="alert">{error}</span>}</div>
 <GameBoard state={view===last?live:snaps[view]} submit={a=>act("move",a)} enabled={canMove} perspective={flip?(mine==="chess"?"shogi":"chess"):mine} replay={view!==last} mySide={mine}
 historyPanel={<MoveHistory snaps={snaps} view={view} onSelect={showView} onFirst={()=>showView(0)} onPrev={()=>showView(view-1)} onNext={()=>showView(view+1)} onLast={()=>showView(last)} onFlip={()=>setFlip(!flip)} />}/>
 </section>;
}
