import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import worker from "../dist/server/index.js";
import { localDB } from "./local-db.mjs";
mkdirSync(".preview",{recursive:true});const DB=localDB(".preview/rooms.sqlite");
createServer(async(req,res)=>{
 try{const chunks=[];for await(const chunk of req)chunks.push(chunk);
 const response=await worker.fetch(new Request("http://127.0.0.1:3194"+req.url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}),{DB});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){console.error(e);res.writeHead(500);res.end();}
}).listen(3194,"127.0.0.1",()=>console.log("http://127.0.0.1:3194"));

