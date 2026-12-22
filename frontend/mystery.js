(() => {
'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
let ws=null,token=LS.get('2on_session_token')||'',playerId=LS.get('2on_player_id')||'',name=LS.get('2on_player_name')||'',roomCode=LS.get('2on_mystery_room')||'',authed=false,state=null,clockOffset=0,reconnectTimer=null,clockTimer=null,connectPromise=null,lobbyActionTimer=null;
$('playerName').value=name;
function notice(text,good=false){
 const message=String(text||'');
 ['lobbyNotice','notice'].forEach(id=>{
  const el=$(id);if(!el)return;
  el.textContent=message;el.classList.toggle('good',good);
  el.dataset.state=message?(good?'ok':'error'):'';
 });
}
function setConnection(text,online){$('connection').textContent=text;$('connection').classList.toggle('online',online)}
async function initSession(){
 const headers={'content-type':'application/json'};if(token)headers.Authorization='Bearer '+token;
 const r=await fetch('/api/session',{method:'POST',headers,body:JSON.stringify({name:name||'Detective'})});
 const d=await r.json();if(!r.ok||!d.playerId)throw new Error(d.error||'Sessão indisponível');
 token=d.token;playerId=d.playerId;name=d.name||name||'Detective';LS.set('2on_session_token',token);LS.set('2on_player_id',playerId);LS.set('2on_player_name',name);
}
function send(data){if(!ws||ws.readyState!==WebSocket.OPEN||!authed){notice('A ligação ainda não está pronta. Aguarda um instante.');return false}ws.send(JSON.stringify({...data,actionId:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}));return true}
async function connect(){
 if(ws&&ws.readyState===WebSocket.OPEN&&authed)return true;
 if(connectPromise)return connectPromise;
 connectPromise=(async()=>{
  try{await initSession()}catch(e){setConnection('Sem sessão',false);throw new Error(e.message||'Não foi possível iniciar a sessão.')}
  if(ws&&ws.readyState===WebSocket.OPEN&&authed)return true;
  if(ws&&ws.readyState===WebSocket.CONNECTING){
   await new Promise((resolve,reject)=>{
    const started=Date.now();
    const check=()=>{if(ws&&ws.readyState===WebSocket.OPEN&&authed)return resolve();if(!ws||ws.readyState===WebSocket.CLOSED)return reject(new Error('A ligação foi interrompida.'));if(Date.now()-started>12000)return reject(new Error('O servidor demorou demasiado a responder.'));setTimeout(check,100)};
    check();
   });
   return true;
  }
  const protocol=location.protocol==='https:'?'wss:':'ws:';
  const socket=new WebSocket(protocol+'//'+location.host+'/');ws=socket;authed=false;
  return await new Promise((resolve,reject)=>{
   let settled=false;
   const timeout=setTimeout(()=>{try{socket.close()}catch{};finish(new Error('O servidor não respondeu a tempo. Verifica a ligação e tenta novamente.'))},12000);
   const finish=error=>{if(settled)return;settled=true;clearTimeout(timeout);error?reject(error):resolve(true)};
   socket.addEventListener('open',()=>{setConnection('A autenticar…',false);try{socket.send(JSON.stringify({type:'session-auth',token}))}catch{finish(new Error('Não foi possível autenticar a ligação.'))}});
   socket.addEventListener('message',e=>{
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.type==='session-ready'){
     authed=true;setConnection('Ligado',true);finish();
     if(roomCode)send({type:'mystery-rejoin',roomCode});
     return;
    }
    if(m.type==='session-required'){authed=false;setConnection('Sessão expirada',false);finish(new Error('A sessão expirou. Tenta novamente.'));return}
    if(m.type==='mystery-created'||m.type==='mystery-joined'||m.type==='mystery-rejoined'){
     finishLobbyAction();roomCode=m.roomCode;LS.set('2on_mystery_room',roomCode);state=m.state;showRoom();render();return;
    }
    if(m.type==='mystery-state'){state=m.state;clockOffset=(state.serverTime||Date.now())-Date.now();showRoom();render();return}
    if(m.type==='mystery-error'||m.type==='mystery-info'){
     if(m.type==='mystery-error')finishLobbyAction();
     if(m.code==='room-not-found'||m.code==='rejoin-failed'){roomCode='';LS.del('2on_mystery_room')}
     notice(m.message||'Ocorreu um problema.',m.type==='mystery-info');return;
    }
    if(m.type==='mystery-chat'){appendChat(m.message);return}
    if(m.type==='mystery-left'){roomCode='';LS.del('2on_mystery_room');state=null;showHome();return}
   });
   socket.addEventListener('close',()=>{
    if(ws===socket){ws=null;authed=false}
    setConnection('Reconectar…',false);finish(new Error('Ligação interrompida. Confirma a internet e tenta novamente.'));
    clearTimeout(reconnectTimer);reconnectTimer=setTimeout(()=>connect().catch(()=>{}),1800);
   });
   socket.addEventListener('error',()=>{setConnection('A verificar ligação…',false);finish(new Error('Não foi possível ligar ao servidor.'))});
  });
 })().finally(()=>{connectPromise=null});
 return connectPromise;
}
function finishLobbyAction(){
 clearTimeout(lobbyActionTimer);lobbyActionTimer=null;
 const create=$('createRoom'),join=$('joinRoom');
 if(create){create.disabled=false;create.removeAttribute('aria-busy');create.textContent='Criar sala privada'}
 if(join){join.disabled=false;join.removeAttribute('aria-busy');join.textContent='Entrar na investigação'}
}
async function runLobbyAction(button,payload,progressText){
 if(!button||button.disabled)return;
 button.disabled=true;button.setAttribute('aria-busy','true');
 const label=payload.type==='mystery-create'?'A criar…':'A entrar…';
 button.textContent=label;notice('A estabelecer ligação segura ao servidor…',true);
 try{
  await connect();
  if(!send(payload))throw new Error('A ligação ainda não está pronta. Tenta novamente.');
  button.textContent=payload.type==='mystery-create'?'A criar sala…':'A entrar na sala…';
  notice(progressText,true);
  clearTimeout(lobbyActionTimer);
  lobbyActionTimer=setTimeout(()=>{
   finishLobbyAction();
   notice('O servidor não confirmou a operação. Verifica a ligação e tenta novamente.');
  },12000);
 }catch(error){
  finishLobbyAction();notice(error?.message||'Não foi possível concluir a operação.');
 }
}
function updateModeFields(){
 const mode=$('mode').value;
 const a=$('teamAField'),b=$('teamBField'),label=$('teamALabel'),help=$('modeGuidance'),joinTeam=$('joinTeamField');
 if(a)a.classList.toggle('hidden',mode==='race');
 if(b)b.classList.toggle('hidden',mode!=='teams');
 if(joinTeam)joinTeam.classList.toggle('hidden',mode!=='teams');
 if(label)label.textContent=mode==='cooperative'?'Nome do grupo':'Nome da Equipa A';
 if(help)help.textContent=mode==='race'
  ?'Cada detective investiga por conta própria. O resultado é individual.'
  :mode==='teams'
   ?'Duas equipas competem. Dá um nome a cada equipa e escolhe a equipa ao entrar.'
   :'Todos os participantes partilham as mesmas provas e avançam juntos.';
}
function showRoom(){if(state){$('home').classList.add('hidden');$('room').classList.remove('hidden')}else showHome()}
function showHome(){$('home').classList.remove('hidden');$('room').classList.add('hidden');clearInterval(clockTimer)}
function render(){
 if(!state)return;
 $('caseTitle').textContent=state.caseTitle;$('caseMode').textContent=({race:'Corrida individual',teams:'Competição entre equipas',cooperative:'Investigação cooperativa'})[state.mode]||state.mode;
 $('roomCodeView').textContent=state.roomCode;$('intro').textContent=state.intro;
 $('players').innerHTML=state.players.map(p=>'<span class="player '+(p.online?'':'off')+'">'+esc(p.name)+(p.team?' · '+esc(state.teamNames[p.team]||p.team):'')+(p.online?'':' · offline')+'</span>').join('');
 $('startGame').classList.toggle('hidden',state.status!=='lobby'||state.ownerId!==playerId);
 $('lobbyPanel').classList.toggle('hidden',state.status!=='lobby');$('gamePanel').classList.toggle('hidden',state.status!=='playing');$('finishPanel').classList.toggle('hidden',state.status!=='finished');
 $('lobbyHint').textContent=state.mode==='race'?'A corrida individual começa com pelo menos dois detectives.':state.mode==='teams'?'A equipa A e a equipa B precisam de pelo menos um membro.':'Todos os participantes partilham as mesmas provas.';
 $('standings').innerHTML=state.standings.map(s=>'<article><b>'+esc(s.name)+'</b><p>'+s.clues+'/'+(state.totalStages||8)+' provas · '+s.penalty+'s de penalização · '+(s.online?'online':'offline')+'</p></article>').join('');
 $('suspects').innerHTML=state.suspects.map(s=>'<article><b>'+esc(s.name)+'</b><p>'+esc(s.role)+'</p></article>').join('');
 if(state.status==='playing')renderGame();
 if(state.status==='finished')renderFinish();
}
function renderGame(){
 const p=state.progress,c=state.challenge;
 $('stageLabel').textContent=p.stage>=(state.totalStages||8)?'Acusação final':'Capítulo '+(p.stage+1)+'/'+(state.totalStages||8);
 $('challengePrompt').textContent=c?c.prompt:'Reúne as provas, compara os testemunhos e apresenta a acusação final.';
 $('stageProgress').innerHTML=Array.from({length:state.totalStages||8},(_,i)=>'<span class="'+(i<p.stage?'on':'')+'"></span>').join('');
 $('evidenceCount').textContent=p.clues.length;$('evidence').innerHTML=p.clues.map((v,i)=>'<article><b>Prova '+(i+1)+' — '+esc(v.title)+'</b><p>'+esc(v.text)+'</p></article>').join('')||'<p class="tiny">Ainda não recolheste provas.</p>';
 $('chronology').innerHTML=state.chronology.map(x=>'<p>'+esc(x)+'</p>').join('');
 $('sceneImage').src=c?.sceneImage||state.sceneImage||'./assets/mystery/farol.svg';$('sceneImage').alt='Cenário ilustrado de '+state.caseTitle;
 $('sceneLocation').textContent=c?.scene||'DOSSIÊ FINAL';$('sceneChapter').textContent=c?.title||'A acusação final';
 $('storyCard').classList.toggle('hidden',!c);
 $('storyText').textContent=c?.narrative||'';
 $('dialogue').innerHTML=(c?.dialogue||[]).map(d=>'<div class="dialogue-line"><b>'+esc(d.name)+'</b>'+esc('“'+d.text+'”')+'</div>').join('');
 clearInterval(clockTimer);const tick=()=>{const sec=Math.max(0,Math.floor((Date.now()+clockOffset-state.startedAt)/1000)+(p.penalty||0));$('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};tick();clockTimer=setInterval(tick,1000);
 const box=$('challengeArea');box.innerHTML='';
 if(!c){const intro=document.createElement('p');intro.textContent='Reúne as provas, compara os testemunhos e escolhe quem está por trás do mistério.';box.append(intro);state.suspects.forEach(s=>{const b=document.createElement('button');b.className='choice';b.textContent='Apresentar acusação: '+s.name;b.onclick=()=>send({type:'mystery-accuse',suspectId:s.id});box.append(b)});return}
 if(c.type==='search'||c.type==='detail'){
  const found=new Set(c.found||p.objectsFound||[]);const grid=document.createElement('div');grid.className='items';
  c.items.forEach(it=>{const b=document.createElement('button');b.className='item'+(found.has(it.id)?' found':'');b.disabled=found.has(it.id);b.innerHTML='<span class="emoji">'+esc(it.icon)+'</span><small>'+esc(it.label)+'</small>';b.onclick=()=>send({type:'mystery-action',action:'object',id:it.id});grid.append(b)});box.append(grid);
 }else if(c.type==='quiz'||c.type==='timeline'){
  const list=document.createElement('div');list.className='choices';c.options.forEach(o=>{const b=document.createElement('button');b.className='choice';b.textContent=o.text;b.onclick=()=>send({type:'mystery-action',action:'answer',id:o.id});list.append(b)});box.append(list);
 }else if(c.type==='repair'){
  const grid=document.createElement('div');grid.className='circuit';(p.board||c.board).forEach((v,i)=>{const b=document.createElement('button');b.className=v?'lit':'';b.textContent=v?'✦':'·';b.setAttribute('aria-label','Circuito '+(i+1));b.onclick=()=>send({type:'mystery-action',action:'repair',index:i});grid.append(b)});box.append(grid);
 }
}
function renderFinish(){
 clearInterval(clockTimer);const winner=state.winner||{};
 $('finishTitle').textContent=winner.name?'Vitória: '+winner.name:winner.player?'Vitória de '+winner.player:'Investigação concluída';
 $('finishText').textContent=(state.solution?'Responsável identificado: '+state.solution+'. ':'')+(state.finale||'O caso foi concluído.');
}
function appendChat(m){const p=document.createElement('p');p.textContent=(m.name||'Detective')+': '+(m.text||'');$('chatlog').append(p);$('chatlog').scrollTop=$('chatlog').scrollHeight}
function setLobbyTab(tab){
 const create=tab==='create';
 const createPanel=$('createPanel'),joinPanel=$('joinPanel');
 const createTab=$('lobbyTabCreate'),joinTab=$('lobbyTabJoin');
 createPanel.hidden=!create;createPanel.classList.toggle('hidden',!create);
 joinPanel.hidden=create;joinPanel.classList.toggle('hidden',create);
 createTab.classList.toggle('active',create);joinTab.classList.toggle('active',!create);
 createTab.setAttribute('aria-selected',String(create));joinTab.setAttribute('aria-selected',String(!create));
}
$('lobbyTabCreate').addEventListener('click',()=>setLobbyTab('create'));
$('lobbyTabJoin').addEventListener('click',()=>setLobbyTab('join'));
$('mode').addEventListener('change',updateModeFields);
updateModeFields();
$('createRoom').onclick=async()=>{
 name=$('playerName').value.trim().slice(0,24);
 if(!name){notice('Escreve o teu nome antes de criar a investigação.');$('playerName').focus();return}
 LS.set('2on_player_name',name);
 const mode=$('mode').value;
 const teamA=$('teamA').value.trim().slice(0,32),teamB=$('teamB').value.trim().slice(0,32);
 await runLobbyAction($('createRoom'),{
  type:'mystery-create',name,caseId:$('caseId').value,mode,
  teamA:teamA||(mode==='cooperative'?'Grupo cooperativo':'Equipa A'),
  teamB:teamB||'Equipa B'
 },'A criar a sala privada…');
};
$('joinRoom').onclick=async()=>{
 name=$('playerName').value.trim().slice(0,24);
 if(!name){notice('Escreve o teu nome antes de entrar na investigação.');$('playerName').focus();return}
 const code=$('roomCode').value.trim().toUpperCase();
 if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code)){notice('Introduz o código de seis caracteres que recebeste.');$('roomCode').focus();return}
 LS.set('2on_player_name',name);
 await runLobbyAction($('joinRoom'),{type:'mystery-join',name,roomCode:code,team:$('joinTeam').value},'A procurar a sala e a validar o código…');
};
$('startGame').onclick=()=>send({type:'mystery-start'});
$('leaveRoom').onclick=()=>send({type:'mystery-leave'});
$('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(state.roomCode);notice('Código copiado.',true)}catch{notice('Código da sala: '+state.roomCode)}};
// A cronologia usa o elemento nativo <details>; não precisa de handler JavaScript.
$('chatform').onsubmit=e=>{e.preventDefault();const text=$('chatText').value.trim();if(text){send({type:'mystery-chat',text});$('chatText').value=''}};
$('backArchive').onclick=()=>{send({type:'mystery-leave'});showHome()};
$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase());
connect().catch(e=>{setConnection('Sem ligação',false);notice(e.message||'Não foi possível ligar ao servidor.')});
setInterval(()=>{if(ws&&ws.readyState===WebSocket.OPEN&&authed)ws.send(JSON.stringify({type:'ping',t:Date.now()}))},20000);
})();