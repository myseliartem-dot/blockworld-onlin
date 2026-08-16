const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto"),WebSocket=require("ws");
const PORT=process.env.PORT||8080, DB=path.join(__dirname,"data.json");
let db=fs.existsSync(DB)?JSON.parse(fs.readFileSync(DB)): {users:{},games:[]};
function save(){fs.writeFileSync(DB,JSON.stringify(db,null,2))}
function send(res,code,obj){res.writeHead(code,{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":"*"});res.end(JSON.stringify(obj))}
function body(req){return new Promise((ok,bad)=>{let s="";req.on("data",x=>s+=x);req.on("end",()=>{try{ok(JSON.parse(s||"{}"))}catch(e){bad(e)}})})}
function token(){return crypto.randomBytes(24).toString("hex")}
function rank(x){return ["Новичок","Игрок","Создатель","Разработчик","Мастер","Легенда"][Math.min(5,Math.floor(x/100))]}
const server=http.createServer(async(req,res)=>{
 if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type"});return res.end()}
 if(req.url==="/"||req.url==="/index.html"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end(fs.readFileSync(path.join(__dirname,"index.html")))}
 if(req.url==="/manifest.webmanifest"){res.writeHead(200,{"Content-Type":"application/manifest+json"});return res.end(fs.readFileSync(path.join(__dirname,"manifest.webmanifest")))}
 if(req.url==="/sw.js"){res.writeHead(200,{"Content-Type":"application/javascript","Cache-Control":"no-cache"});return res.end(fs.readFileSync(path.join(__dirname,"sw.js")))}
 if(req.url==="/icon-192.png"||req.url==="/icon-512.png"){res.writeHead(200,{"Content-Type":"image/png"});return res.end(fs.readFileSync(path.join(__dirname,req.url.slice(1))))}
 if(req.url==="/api/register"&&req.method==="POST"){let b=await body(req),u=String(b.username||"").trim().slice(0,20),p=String(b.password||"");if(u.length<3||p.length<4)return send(res,400,{error:"Имя от 3 символов, пароль от 4"});if(db.users[u])return send(res,409,{error:"Пользователь уже существует"});let t=token();db.users[u]={password:p,token:t,xp:0,friends:[]};save();return send(res,200,{username:u,token:t,xp:0,rank:"Новичок"})}
 if(req.url==="/api/login"&&req.method==="POST"){let b=await body(req),u=db.users[b.username];if(!u||u.password!==b.password)return send(res,401,{error:"Неверные данные"});u.token=token();save();return send(res,200,{username:b.username,token:u.token,xp:u.xp,rank:rank(u.xp)})}
 if(req.url==="/api/games"&&req.method==="GET")return send(res,200,db.games.slice().reverse());
 if(req.url==="/api/publish"&&req.method==="POST"){let b=await body(req),u=Object.entries(db.users).find(([,x])=>x.token===b.token);if(!u)return send(res,401,{error:"Войдите в аккаунт"});let g={id:crypto.randomUUID(),title:String(b.title||"Моя игра").slice(0,50),description:String(b.description||"").slice(0,300),genre:String(b.genre||"Build"),owner:u[0],plays:0,likes:0,objects:Array.isArray(b.objects)?b.objects.slice(0,500):[],created:Date.now()};db.games.push(g);u[1].xp+=50;save();return send(res,200,{game:g,xp:u[1].xp,rank:rank(u[1].xp)})}
 if(req.url.startsWith("/api/play/")&&req.method==="POST"){let id=req.url.split("/").pop(),g=db.games.find(x=>x.id===id);if(!g)return send(res,404,{error:"Игра не найдена"});g.plays++;save();return send(res,200,g)}
 if(req.url==="/api/profile"&&req.method==="POST"){let b=await body(req),u=Object.entries(db.users).find(([,x])=>x.token===b.token);if(!u)return send(res,401,{error:"Войдите"});return send(res,200,{username:u[0],xp:u[1].xp,rank:rank(u[1].xp),friends:u[1].friends})}
 if(req.url==="/api/friend"&&req.method==="POST"){let b=await body(req),u=Object.entries(db.users).find(([,x])=>x.token===b.token);if(!u)return send(res,401,{error:"Войдите"});let target=String(b.username||"");if(!db.users[target])return send(res,404,{error:"Игрок не найден"});if(!u[1].friends.includes(target))u[1].friends.push(target);save();return send(res,200,{ok:true})}
 res.writeHead(404);res.end("Not found")
});
const wss=new WebSocket.Server({server}),rooms=new Map();
wss.on("connection",ws=>{let room="lobby",id=crypto.randomUUID(),player={id,x:100,y:100,name:"Player"};function broadcast(){let a=[...rooms.get(room)||[]].filter(x=>x.ws.readyState===1).map(x=>({id:x.id,x:x.player.x,y:x.player.y,name:x.player.name}));for(const x of rooms.get(room)||[])if(x.ws.readyState===1)x.ws.send(JSON.stringify({type:"players",players:a}))}
ws.on("message",raw=>{try{let m=JSON.parse(raw);if(m.type==="join"){room=String(m.room||"lobby").slice(0,40);player.name=String(m.name||"Player").slice(0,20);if(!rooms.has(room))rooms.set(room,new Set());rooms.get(room).add({ws,id,player});broadcast()}if(m.type==="move"){player.x=Number(m.x)||0;player.y=Number(m.y)||0;broadcast()}}catch{}});
ws.on("close",()=>{let set=rooms.get(room);if(set){for(const x of set)if(x.id===id)set.delete(x.id);set.forEach(x=>{if(x.ws===ws)set.delete(x)});broadcast()}})
});
server.listen(PORT,()=>console.log("BlockWorld Online: http://localhost:"+PORT));