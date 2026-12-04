import assets from "site-assets";
import { createInitialState, applyRaw, applyAction, legalActions, type Action, type GameState, type Side } from "../src/lib/chess";
type Offer = {kind:"undo"|"draw"; from:Side; target:number};
type Match = {state:GameState; moves:Action[]; offer:Offer|null; notice:string};
const json = (value:unknown, status=200) => Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
const fail = (message:string,status=409) => json({message},status);
function canonicalMove(s:GameState, input:Action) {
 if(!input || !input.to) return;
 for(const a of legalActions(s)){
  if(a.type!==input.type || a.to.file!==input.to.file || a.to.rank!==input.to.rank)continue;
  if(a.type==="drop" && input.type==="drop" && a.kind===input.kind && a.fromChess===input.fromChess)return a;
  if(a.type!=="move" || input.type!=="move" || !input.from || a.from.file!==input.from.file || a.from.rank!==input.from.rank)continue;
  if(a.promoteTo && ["Q","R","B","N"].includes(input.promoteTo??""))return {...a,promoteTo:input.promoteTo};
  if(!a.promoteTo && !input.promoteTo && !!a.promote===!!input.promote && a.castle===input.castle)return a;
 }
}
async function api(req:Request,db:any,url:URL){
 const token=req.headers.get("Authorization")?.replace(/^Bearer /,"");
 if(!token || !/^[a-f0-9-]{36}$/.test(token))return fail("请用进入房间时的浏览器重试。",401);
 const path=url.pathname;
 if(path==="/api/rooms" && req.method==="POST"){
  const id=crypto.randomUUID();
  const match:Match={state:createInitialState(),moves:[],offer:null,notice:""};
  await db.prepare("INSERT INTO rooms(id,host,revision,data) VALUES (?,?,0,?)").bind(id,token,JSON.stringify(match)).run();
  return json({id},201);
 }
 const id=path.match(/^\/api\/rooms\/([a-f0-9-]{36})$/)?.[1];
 if(!id)return fail("找不到这个房间。",404);
 const row=await db.prepare("SELECT host,guest,revision,data FROM rooms WHERE id=?").bind(id).first();
 if(!row)return fail("找不到这个房间，请核对邀请链接。",404);
 const side:Side|null=row.host===token?"shogi":row.guest===token?"chess":null;
 const match:Match=JSON.parse(row.data);
 const view=(viewer:Side|null)=>({id,side:viewer,joined:!!row.guest,revision:row.revision,...(viewer?match:{})});
 if(req.method==="GET"){
  if(side && url.searchParams.get("since")===String(row.revision))return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
  return json(view(side));
 }
 if(req.method!=="POST")return fail("请求方式不支持。",405);
 const input=await req.json().catch(()=>null);
 if(!input || typeof input!=="object")return fail("请求内容有误。",400);
 if(input.type==="join"){
  if(side)return json(view(side));
  if(row.guest)return fail("两位棋手均已入座。");
  const joined=await db.prepare("UPDATE rooms SET guest=?, revision=revision+1 WHERE id=? AND guest IS NULL").bind(token,id).run();
  if(!joined.meta.changes)return fail("两位棋手均已入座。");
  row.guest=token;row.revision++; return json(view("chess"));
 }
 if(!side)return fail("只有本局棋手可以操作。",403);
 if(!row.guest)return fail("等待好友加入。");
 if(input.revision!==row.revision)return fail("棋局已更新，请查看最新局面。");
 if(input.type==="move"){
  if(match.offer || match.state.result || match.state.turn!==side)return fail("当前无法落子。");
  const action=canonicalMove(match.state,input.action);
  if(!action)return fail("这一步不符合规则。",422);
  match.state=applyAction(match.state,action); match.moves.push(action);match.notice="";
 }else if(input.type==="undo" || input.type==="draw"){
  if(match.offer || match.state.result)return fail("当前无法发起请求。");
  const target=match.moves.length-(match.state.turn===side?2:1);
  if(input.type==="undo" && target<0)return fail("你还没有可撤回的落子。");
  match.offer={kind:input.type,from:side,target};
  match.notice="";
 }else if(input.type==="accept" || input.type==="decline" || input.type==="cancel"){
  const offer=match.offer;
  if(!offer || (input.type==="cancel"?offer.from!==side:offer.from===side))return fail("只有对应的棋手可以处理这项请求。",403);
  if(input.type==="accept" && offer.kind==="undo"){
   match.moves=match.moves.slice(0,offer.target);
   match.state=match.moves.reduce(applyRaw,createInitialState());
   match.notice="双方已同意悔棋，轮到申请方重新落子。";
  }else if(input.type==="accept"){
   match.state.result={kind:"draw"}; match.notice="双方已同意和棋。";
  }else{
   match.notice=(offer.kind==="undo"?"悔棋":"和棋")+(input.type==="cancel"?"申请已撤回。":"申请已被拒绝，继续对局。");
  }
  match.offer=null;
 }else return fail("未知操作。",400);
 const result=await db.prepare("UPDATE rooms SET data=?,revision=revision+1 WHERE id=? AND revision=?").bind(JSON.stringify(match),id,row.revision).run();
 if(!result.meta.changes)return fail("棋局已更新，请查看最新局面。");
 row.revision++;return json(view(side));
}
export default {async fetch(req:Request,env:any){
 const url=new URL(req.url);
 if(url.pathname.startsWith("/api/"))return api(req,env.DB,url);
 const asset=assets[url.pathname];
 if(!asset)return new Response("Not found",{status:404});
 return new Response(req.method==="HEAD"?null:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),{headers:{"Content-Type":asset[0],"Cache-Control":"public,max-age=0,must-revalidate","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
}};
