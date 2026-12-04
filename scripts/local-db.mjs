import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
export function localDB(file=":memory:"){
 const sqlite=new DatabaseSync(file);
 sqlite.exec("CREATE TABLE IF NOT EXISTS applied_migrations(name TEXT PRIMARY KEY)");
 for(const name of readdirSync("drizzle").filter(n=>n.endsWith(".sql")).sort()){
  if(sqlite.prepare("SELECT 1 FROM applied_migrations WHERE name=?").get(name))continue;
  sqlite.exec(readFileSync("drizzle/"+name,"utf8"));sqlite.prepare("INSERT INTO applied_migrations VALUES (?)").run(name);
 }
 return {prepare(sql){const stmt=sqlite.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})};}};}};
}
