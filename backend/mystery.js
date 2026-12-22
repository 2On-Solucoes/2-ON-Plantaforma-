'use strict';

const crypto = require('crypto');

const CASES = [
  {
    id: 'farol-001', kind: 'campaign', title: 'O Mistério do Farol',
    synopsis: 'Uma lente histórica desapareceu durante uma tempestade.',
    intro: 'A ilha ficou isolada. Às 22h17, o farol apagou-se por alguns minutos. Quando a luz regressou, a lente de cristal tinha desaparecido. Seis pessoas estavam no edifício.',
    chronology: ['21h40 — O jantar terminou.', '21h55 — A energia falhou por instantes.', '22h05 — Ouviu-se uma porta metálica no piso superior.', '22h17 — A luz principal apagou-se.', '22h24 — A ausência da lente foi confirmada.'],
    suspects: [
      {id:'rosa',name:'Rosa — cozinheira',role:'Trabalhava na cozinha e serviu o jantar.'},
      {id:'mateus',name:'Mateus — pescador',role:'Conhece as rochas e os acessos à ilha.'},
      {id:'luena',name:'Luena — historiadora',role:'Estudava a origem e as inscrições da lente.'},
      {id:'nelson',name:'Nelson — jardineiro',role:'Cuida do terreno e das entradas exteriores.'},
      {id:'brito',name:'Capitão Brito',role:'Comandava o barco de abastecimento.'},
      {id:'kiara',name:'Kiara — fotógrafa',role:'Registava a tempestade e os acontecimentos.'}
    ],
    culprit:'luena',
    finale:'Luena escondeu a lente para examinar uma inscrição gravada na base e provar uma teoria histórica. O registo do painel, o tecido azul e os testemunhos confirmaram a sua passagem.',
    stages: [
      {type:'search',title:'Cena do farol',prompt:'Encontra os três elementos ligados à última manutenção da lente.',items:[
        {id:'shell',label:'Concha',icon:'🐚'},{id:'key',label:'Chave antiga',icon:'🗝️'},{id:'rope',label:'Corda',icon:'🪢'},
        {id:'log',label:'Livro de registos',icon:'📓'},{id:'fish',label:'Peixe de madeira',icon:'🐟'},{id:'lens',label:'Pano da lente',icon:'🔍'},
        {id:'bottle',label:'Garrafa',icon:'🍾'},{id:'map',label:'Mapa de manutenção',icon:'🗺️'},{id:'feather',label:'Pena',icon:'🪶'}],
        targets:['key','log','map'],clue:{title:'Vestígios no corredor',text:'Uma chave antiga e o mapa de manutenção foram retirados do armário. O livro confirma que alguém consultou o mecanismo de segurança.'}},
      {type:'quiz',title:'O quadro eléctrico',prompt:'O que explica a interrupção da luz principal?',options:[{id:'a',text:'Uma avaria causada pela chuva.'},{id:'b',text:'Uma intervenção manual no painel interno.'},{id:'c',text:'O barco desligou a alimentação.'}],answer:'b',
        clue:{title:'Registo eléctrico',text:'A falha foi provocada manualmente a partir do painel interno, não pela tempestade.'}},
      {type:'repair',title:'Reparar o circuito',prompt:'Restaura o circuito. Cada toque altera a lâmpada escolhida e as vizinhas.',clue:{title:'Circuito restaurado',text:'O circuito confirma que o painel foi usado a partir do corredor superior.'}},
      {type:'detail',title:'Fotografia ampliada',prompt:'Encontra o detalhe que não pertence ao padrão da fotografia.',items:[
        {id:'d1',label:'Relógio',icon:'🕰️'},{id:'d2',label:'Janela',icon:'🪟'},{id:'d3',label:'Luvas azuis',icon:'🧤'},{id:'d4',label:'Livro',icon:'📕'},
        {id:'d5',label:'Cadeira',icon:'🪑'},{id:'d6',label:'Lâmpada',icon:'💡'},{id:'d7',label:'Mapa',icon:'🗺️'},{id:'d8',label:'Quadro',icon:'🖼️'}],
        target:'d3',clue:{title:'Fotografia ampliada',text:'A fotografia mostra luvas azuis junto à porta pouco antes da falha.'}},
      {type:'timeline',title:'Reconstruir a cronologia',prompt:'Qual destes acontecimentos ocorreu imediatamente antes de a luz principal se apagar?',options:[{id:'a',text:'O jantar terminou.'},{id:'b',text:'Ouviu-se uma porta metálica no piso superior.'},{id:'c',text:'A ausência da lente foi confirmada.'}],answer:'b',
        clue:{title:'Testemunhos cruzados',text:'Duas testemunhas confirmam que a historiadora esteve sozinha no corredor superior antes da falha.'}}
    ]
  },
  {
    id:'mansion-002',kind:'independent',title:'A Mansão Silenciosa',
    synopsis:'Um testamento desapareceu de um escritório fechado.',
    intro:'Na manhã da leitura do testamento, o documento original desapareceu do escritório. Não há sinais de arrombamento. A família e os funcionários passaram a noite na mansão.',
    chronology:['19h00 — A família reuniu-se para jantar.','20h15 — O escritório foi trancado.','21h10 — O gerador foi ligado.','21h30 — Um criado ouviu passos na galeria.','07h00 — O testamento não foi encontrado.'],
    suspects:[
      {id:'helena',name:'Helena — sobrinha',role:'Herdeira indicada no rascunho.'},
      {id:'artur',name:'Artur — mordomo',role:'Conhece todas as divisões da mansão.'},
      {id:'marta',name:'Marta — arquivista',role:'Organizava os documentos e inventários.'},
      {id:'duarte',name:'Duarte — advogado',role:'Preparava a leitura do testamento.'},
      {id:'ines',name:'Inês — cozinheira',role:'Trabalhou até tarde na cozinha.'},
      {id:'tomas',name:'Tomás — jardineiro',role:'Fechou as janelas antes da noite.'}
    ],
    culprit:'marta',
    finale:'Marta retirou o testamento para substituir uma página que revelava uma falsificação antiga. O inventário e o rasto de papel denunciaram a sua passagem.',
    stages:[
      {type:'search',title:'O escritório',prompt:'Localiza três objectos relacionados com os documentos e o arquivo.',items:[
        {id:'seal',label:'Selo',icon:'📜'},{id:'key',label:'Chave de arquivo',icon:'🗝️'},{id:'cup',label:'Chávena',icon:'☕'},
        {id:'catalog',label:'Catálogo',icon:'📚'},{id:'flower',label:'Flor',icon:'🌹'},{id:'magnifier',label:'Lupa',icon:'🔍'},
        {id:'clock',label:'Relógio',icon:'🕰️'},{id:'ink',label:'Tinteiro',icon:'🖋️'},{id:'glove',label:'Luva',icon:'🧤'}],
        targets:['key','catalog','ink'],clue:{title:'Marcas no escritório',text:'A chave de arquivo, o catálogo e o tinteiro foram usados depois de o escritório ser trancado.'}},
      {type:'quiz',title:'O inventário',prompt:'Que informação era conhecida apenas pela pessoa responsável pelo arquivo?',options:[{id:'a',text:'A existência de uma cópia catalogada.'},{id:'b',text:'A cor das cortinas.'},{id:'c',text:'A hora do jantar.'}],answer:'a',
        clue:{title:'Inventário do arquivo',text:'A arquivista sabia que existia uma cópia catalogada do documento.'}},
      {type:'repair',title:'Fechadura do arquivo',prompt:'Reorganiza o mecanismo. Cada toque altera a peça escolhida e as vizinhas.',clue:{title:'Fechadura reactivada',text:'O mecanismo foi aberto com uma chave de arquivo, não com uma chave de uso doméstico.'}},
      {type:'detail',title:'A galeria',prompt:'Identifica o objecto que destoa da fotografia da galeria.',items:[
        {id:'g1',label:'Vaso',icon:'🏺'},{id:'g2',label:'Retrato',icon:'🖼️'},{id:'g3',label:'Fita verde',icon:'🎗️'},{id:'g4',label:'Candelabro',icon:'🕯️'},
        {id:'g5',label:'Tapete',icon:'🧶'},{id:'g6',label:'Espelho',icon:'🪞'},{id:'g7',label:'Mesa',icon:'🪑'},{id:'g8',label:'Janela',icon:'🪟'}],
        target:'g3',clue:{title:'Pó na galeria',text:'Uma fita verde ficou presa na estante do arquivo e combina com o material visto junto ao escritório.'}},
      {type:'timeline',title:'Organizar os acontecimentos',prompt:'Qual foi o último acontecimento confirmado antes de o testamento ser dado como desaparecido?',options:[{id:'a',text:'O gerador foi ligado.'},{id:'b',text:'Um criado ouviu passos na galeria.'},{id:'c',text:'O escritório foi trancado.'}],answer:'b',
        clue:{title:'Depoimento do mordomo',text:'A arquivista regressou à galeria depois de todos se recolherem.'}}
    ]
  },
  {
    id:'train-003',kind:'independent',title:'O Último Comboio',
    synopsis:'Uma mala com documentos foi trocada durante uma viagem nocturna.',
    intro:'Durante uma viagem nocturna, uma mala com documentos científicos foi trocada. O comboio não fez paragens não programadas. Todos os passageiros do compartimento têm algo a explicar.',
    chronology:['23h05 — O comboio partiu.','23h40 — As luzes do corredor oscilaram.','00h10 — O revisor verificou os bilhetes.','00h25 — Uma mala foi vista junto à carruagem-restaurante.','00h50 — A troca foi descoberta.'],
    suspects:[
      {id:'eva',name:'Eva — investigadora',role:'Proprietária dos documentos.'},
      {id:'rui',name:'Rui — revisor',role:'Controlava os acessos às carruagens.'},
      {id:'sofia',name:'Sofia — jornalista',role:'Viajava para uma entrevista.'},
      {id:'paulo',name:'Paulo — músico',role:'Transportava instrumentos.'},
      {id:'lidia',name:'Lídia — médica',role:'Regressava de um congresso.'},
      {id:'nuno',name:'Nuno — passageiro',role:'Mudou de lugar durante a viagem.'}
    ],
    culprit:'sofia',
    finale:'Sofia trocou as malas para obter uma informação exclusiva. A anotação, o reflexo e os testemunhos colocaram-na junto à bagagem.',
    stages:[
      {type:'search',title:'Carruagem-restaurante',prompt:'Encontra três objectos relacionados com a bagagem e os registos da viagem.',items:[
        {id:'tag',label:'Etiqueta',icon:'🏷️'},{id:'ticket',label:'Bilhete',icon:'🎫'},{id:'recorder',label:'Gravador',icon:'🎙️'},
        {id:'bag',label:'Fecho da mala',icon:'🧳'},{id:'cup',label:'Chávena',icon:'☕'},{id:'note',label:'Bloco de notas',icon:'📓'},
        {id:'lamp',label:'Candeeiro',icon:'💡'},{id:'map',label:'Mapa da carruagem',icon:'🗺️'},{id:'scarf',label:'Cachecol',icon:'🧣'}],
        targets:['tag','bag','note'],clue:{title:'Etiqueta rasgada',text:'A etiqueta da mala foi removida e o bloco de notas contém detalhes sobre o conteúdo da bagagem.'}},
      {type:'quiz',title:'Acesso à bagagem',prompt:'Que registo ajudaria a confirmar quem abriu o compartimento auxiliar?',options:[{id:'a',text:'O menu da carruagem.'},{id:'b',text:'O registo de utilização da chave triangular.'},{id:'c',text:'A lista de refeições.'}],answer:'b',
        clue:{title:'Registo do revisor',text:'A chave triangular abriu o compartimento auxiliar durante a viagem.'}},
      {type:'repair',title:'Fecho da mala',prompt:'Repara o fecho codificado. Cada toque altera a peça escolhida e as vizinhas.',clue:{title:'Fecho recuperado',text:'O mecanismo foi aberto sem danificar a mala; a pessoa conhecia o fecho.'}},
      {type:'detail',title:'Reflexo na janela',prompt:'Encontra o detalhe diferente no reflexo da janela.',items:[
        {id:'w1',label:'Casaco escuro',icon:'🧥'},{id:'w2',label:'Cachecol amarelo',icon:'🧣'},{id:'w3',label:'Relógio',icon:'⌚'},{id:'w4',label:'Mala cinzenta',icon:'🧳'},
        {id:'w5',label:'Janela',icon:'🪟'},{id:'w6',label:'Banco',icon:'💺'},{id:'w7',label:'Candeeiro',icon:'💡'},{id:'w8',label:'Bilhete',icon:'🎫'}],
        target:'w2',clue:{title:'Reflexo na janela',text:'O reflexo mostra um cachecol amarelo junto ao suporte das malas.'}},
      {type:'timeline',title:'Reconstruir a viagem',prompt:'Qual foi o último acontecimento confirmado antes de a troca ser descoberta?',options:[{id:'a',text:'O comboio partiu.'},{id:'b',text:'A mala foi vista junto à carruagem-restaurante.'},{id:'c',text:'O revisor verificou os bilhetes.'}],answer:'b',
        clue:{title:'Testemunho cruzado',text:'O músico ouviu o gravador da jornalista a funcionar perto da meia-noite.'}}
    ]
  }
];

const clone = value => JSON.parse(JSON.stringify(value));
const cross = (board, index) => {
  const row = Math.floor(index / 3), col = index % 3;
  [index, ...(row ? [index - 3] : []), ...(row < 2 ? [index + 3] : []), ...(col ? [index - 1] : []), ...(col < 2 ? [index + 1] : [])]
    .forEach(i => { board[i] = board[i] ? 0 : 1; });
};
function initialBoard() {
  const board = Array(9).fill(1);
  [0, 2, 4, 7].forEach(i => cross(board, i));
  return board;
}
function createProgress() { return {stage:0, clues:[], objectsFound:[], board:initialBoard(), penalty:0, completedAt:null}; }
function publicChallenge(stage, progress) {
  if (!stage) return null;
  const out = {...stage};
  delete out.answer; delete out.targets; delete out.target;
  if (stage.type === 'repair') out.board = progress.board.slice();
  if (stage.type === 'search') out.found = progress.objectsFound.slice();
  return out;
}
function createMysteryService({log=console}={}) {
  const rooms = new Map();
  const clean = (v,n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
  const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => { let s=''; for(let i=0;i<6;i++) s += codeAlphabet[crypto.randomInt(codeAlphabet.length)]; return s; };
  const progressFor = (room, member) => room.mode === 'race' ? room.progress.get(member.playerId) : room.teamProgress[member.team];
  const teamFor = room => room.mode === 'race' ? null : 'A';
  function publicState(room, playerId) {
    const member = room.members.get(playerId);
    const progress = member ? progressFor(room,member) : null;
    const stage = progress && room.status === 'playing' ? room.caseData.stages[progress.stage] : null;
    const standings = room.mode === 'race'
      ? [...room.members.values()].map(m => ({id:m.playerId,name:m.name,team:null,clues:(room.progress.get(m.playerId)||createProgress()).clues.length,online:!!m.conn,penalty:(room.progress.get(m.playerId)||createProgress()).penalty}))
      : Object.entries(room.teamProgress).map(([team,p]) => ({id:team,name:room.teamNames[team],team,clues:p.clues.length,online:[...room.members.values()].some(m=>m.team===team&&m.conn),penalty:p.penalty}));
    return {
      roomCode:room.code, mode:room.mode, caseId:room.caseData.id, caseTitle:room.caseData.title,
      synopsis:room.caseData.synopsis, intro:room.caseData.intro, chronology:room.caseData.chronology,
      suspects:room.caseData.suspects, status:room.status, ownerId:room.ownerId,
      players:[...room.members.values()].map(m=>({id:m.playerId,name:m.name,team:m.team,online:!!m.conn})),
      teamNames:room.teamNames, standings, self:{id:playerId,team:member?.team||null},
      progress:progress ? {stage:progress.stage,clues:progress.clues,penalty:progress.penalty,objectsFound:progress.objectsFound,board:progress.board} : null,
      challenge:publicChallenge(stage,progress||{}), winner:room.winner,
      startedAt:room.startedAt, serverTime:Date.now(),
      finale:room.status==='finished' ? room.caseData.finale : null,
      solution:room.status==='finished' ? room.caseData.suspects.find(s=>s.id===room.caseData.culprit)?.name : null
    };
  }
  function sendState(room) {
    for(const member of room.members.values()) if(member.conn && !member.conn.closed)
      member.conn.send({type:'mystery-state',state:publicState(room,member.playerId)});
  }
  function sendError(conn,message,code='mystery-error') { conn.send({type:'mystery-error',message,code}); }
  function addMember(room,conn,team) {
    const existing=room.members.get(conn.playerId);
    if(existing && existing.conn && existing.conn!==conn) {
      existing.conn.mysteryRoomCode=null;
      existing.conn.send({type:'mystery-info',message:'A tua sessão foi retomada noutro dispositivo.'});
    }
    const member=existing||{playerId:conn.playerId,name:conn.name||'Detective',team,conn:null,joinedAt:Date.now(),lastChatAt:0};
    member.name=clean(conn.name,24)||member.name;
    member.team=team;member.conn=conn;room.members.set(conn.playerId,member);
    conn.mysteryRoomCode=room.code;
  }
  function broadcastChat(room,member,text) {
    const msg={name:member.name,text:clean(text,240),at:new Date().toISOString()};
    if(!msg.text)return;
    for(const m of room.members.values()) if(m.conn&&!m.conn.closed)m.conn.send({type:'mystery-chat',message:msg});
  }
  function makeRoom(conn,m) {
    conn.name=clean(m.name,24)||conn.name||'Detective';
    if(conn.mysteryRoomCode) leave(conn);
    if(rooms.size>=1500)return sendError(conn,'O servidor está cheio. Tenta mais tarde.','room-full');
    const caseData=CASES.find(c=>c.id===clean(m.caseId,40));
    if(!caseData)return sendError(conn,'Investigação inválida.','bad-case');
    const mode=['race','teams','cooperative'].includes(m.mode)?m.mode:'race';
    let code=newCode(),attempts=0;while(rooms.has(code)&&attempts++<20)code=newCode();
    if(rooms.has(code))return sendError(conn,'Não foi possível gerar um código de sala.','code-failed');
    const room={code,caseData,mode,status:'lobby',ownerId:conn.playerId,members:new Map(),progress:new Map(),
      teamNames:{A:clean(m.teamA,32)||'Equipa A',B:clean(m.teamB,32)||'Equipa B'},
      teamProgress:{A:createProgress(),B:createProgress()},winner:null,startedAt:null,lastActive:Date.now()};
    addMember(room,conn,'A');
    room.progress.set(conn.playerId,createProgress());
    rooms.set(code,room);
    conn.send({type:'mystery-created',roomCode:code,state:publicState(room,conn.playerId)});
    sendState(room);
  }
  function joinRoom(conn,m) {
    conn.name=clean(m.name,24)||conn.name||'Detective';
    const code=clean(m.roomCode,12).toUpperCase(),room=rooms.get(code);
    if(!room)return sendError(conn,'Sala não encontrada. Confirma o código.','room-not-found');
    if(room.status==='finished')return sendError(conn,'Esta investigação já terminou.','room-finished');
    if(conn.mysteryRoomCode&&conn.mysteryRoomCode!==code)leave(conn);
    if(room.members.has(conn.playerId)) {
      const old=room.members.get(conn.playerId);addMember(room,conn,old.team);
      conn.send({type:'mystery-rejoined',roomCode:code,state:publicState(room,conn.playerId)});sendState(room);return;
    }
    if(room.members.size>=12)return sendError(conn,'A sala atingiu o limite de 12 participantes.','room-full');
    let team='A';
    if(room.mode==='teams') {
      team=m.team==='B'?'B':'A';
      const count=[...room.members.values()].filter(x=>x.team===team).length;
      if(count>=6)return sendError(conn,'Esta equipa já atingiu o limite de participantes.','team-full');
    } else if(room.mode==='race') team='A';
    else team='A';
    addMember(room,conn,team);
    room.progress.set(conn.playerId,createProgress());
    conn.send({type:'mystery-joined',roomCode:code,state:publicState(room,conn.playerId)});
    sendState(room);
  }
  function startRoom(conn) {
    const room=rooms.get(conn.mysteryRoomCode);
    if(!room)return sendError(conn,'Não estás numa sala.','not-in-room');
    if(room.ownerId!==conn.playerId)return sendError(conn,'Só quem criou a sala pode iniciar.','not-owner');
    if(room.status!=='lobby')return sendError(conn,'A investigação já foi iniciada.','already-started');
    if(room.mode==='race'&&room.members.size<2)return sendError(conn,'A corrida precisa de pelo menos dois detectives.','need-players');
    if(room.mode==='teams'&&(![...room.members.values()].some(m=>m.team==='A')||![...room.members.values()].some(m=>m.team==='B')))
      return sendError(conn,'Adiciona pelo menos um participante à Equipa B.','need-teams');
    room.status='playing';room.startedAt=Date.now();room.lastActive=Date.now();sendState(room);
  }
  function completeStage(room,member,progress,stage) {
    progress.clues.push(clone(stage.clue));
    progress.stage++;
    progress.objectsFound=[];
    progress.board=initialBoard();
    if(progress.stage>=room.caseData.stages.length) progress.stage=room.caseData.stages.length;
    sendState(room);
  }
  function action(conn,m) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(!room||!member)return sendError(conn,'Entra numa sala antes de investigar.','not-in-room');
    if(room.status!=='playing')return sendError(conn,'A investigação ainda não começou.','not-playing');
    if(room.winner)return sendError(conn,'A partida já terminou.','game-finished');
    const progress=progressFor(room,member),stage=room.caseData.stages[progress.stage];
    if(!stage)return sendError(conn,'Já recolheste todas as provas. Faz a acusação final.','all-clues-found');
    const actionType=clean(m.action,20);
    if(stage.type==='search'&&actionType==='object') {
      const id=clean(m.id,24);
      if(!stage.items.some(x=>x.id===id))return sendError(conn,'Objecto inválido.','bad-object');
      if(stage.targets.includes(id)) {
        if(!progress.objectsFound.includes(id))progress.objectsFound.push(id);
        if(stage.targets.every(x=>progress.objectsFound.includes(x)))completeStage(room,member,progress,stage);
        else sendState(room);
      } else {progress.penalty+=5;conn.send({type:'mystery-info',message:'Esse objecto não é uma pista. (+5 segundos)'});sendState(room);}
      return;
    }
    if(stage.type==='detail'&&actionType==='object') {
      const id=clean(m.id,24);
      if(id===stage.target)completeStage(room,member,progress,stage);
      else {progress.penalty+=5;conn.send({type:'mystery-info',message:'Esse detalhe não corresponde. (+5 segundos)'});sendState(room);}
      return;
    }
    if((stage.type==='quiz'||stage.type==='timeline')&&actionType==='answer') {
      const id=clean(m.id,12);
      if(id===stage.answer)completeStage(room,member,progress,stage);
      else {progress.penalty+=10;conn.send({type:'mystery-info',message:'Resposta incorrecta. (+10 segundos)'});sendState(room);}
      return;
    }
    if(stage.type==='repair'&&actionType==='repair') {
      const index=Number(m.index);
      if(!Number.isInteger(index)||index<0||index>8)return sendError(conn,'Movimento inválido.','bad-move');
      cross(progress.board,index);
      if(progress.board.every(v=>v===1))completeStage(room,member,progress,stage);else sendState(room);
      return;
    }
    sendError(conn,'Acção não permitida nesta fase.','bad-action');
  }
  function accuse(conn,m) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(!room||!member)return sendError(conn,'Não estás numa sala.','not-in-room');
    if(room.status!=='playing')return sendError(conn,'A investigação ainda não começou.','not-playing');
    if(room.winner)return sendError(conn,'A partida já terminou.','game-finished');
    const progress=progressFor(room,member);
    if(progress.stage<room.caseData.stages.length)return sendError(conn,'Ainda faltam provas para a acusação final.','missing-clues');
    const suspect=clean(m.suspectId,32);
    if(suspect!==room.caseData.culprit) {
      progress.penalty+=30;
      conn.send({type:'mystery-info',message:'Acusação incorrecta. Revê as provas. (+30 segundos)'});
      sendState(room);return;
    }
    progress.completedAt=Date.now();
    if(room.mode==='cooperative')room.winner={team:'A',name:room.teamNames.A,completedAt:progress.completedAt};
    else if(room.mode==='teams')room.winner={team:member.team,name:room.teamNames[member.team],completedAt:progress.completedAt,player:member.name};
    else room.winner={playerId:member.playerId,name:member.name,completedAt:progress.completedAt};
    room.status='finished';room.lastActive=Date.now();sendState(room);
  }
  function leave(conn) {
    const code=conn.mysteryRoomCode,room=rooms.get(code);
    if(!room){conn.mysteryRoomCode=null;return;}
    const member=room.members.get(conn.playerId);
    if(member&&member.conn===conn)room.members.delete(conn.playerId);
    conn.mysteryRoomCode=null;
    if(room.ownerId===conn.playerId){const next=[...room.members.values()].find(m=>m.conn)||[...room.members.values()][0];room.ownerId=next?.playerId||null;}
    room.lastActive=Date.now();
    if(!room.members.size)rooms.delete(code);else sendState(room);
    conn.send({type:'mystery-left'});
  }
  function onClose(conn) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(member&&member.conn===conn){
      member.conn=null;room.lastActive=Date.now();
      if(room.ownerId===conn.playerId){const next=[...room.members.values()].find(m=>m.conn);if(next)room.ownerId=next.playerId;}
      sendState(room);
    }
    conn.mysteryRoomCode=null;
  }
  function handle(conn,m) {
    if(!m||typeof m.type!=='string')return false;
    if(!m.type.startsWith('mystery-'))return false;
    switch(m.type){
      case 'mystery-create': makeRoom(conn,m);break;
      case 'mystery-join': joinRoom(conn,m);break;
      case 'mystery-start': startRoom(conn);break;
      case 'mystery-action': action(conn,m);break;
      case 'mystery-accuse': accuse(conn,m);break;
      case 'mystery-chat': {
        const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
        if(!member)return sendError(conn,'Não estás numa sala.','not-in-room');
        const text=clean(m.text,240);
        if(text&&Date.now()-member.lastChatAt>500){member.lastChatAt=Date.now();broadcastChat(room,member,text);}
        break;
      }
      case 'mystery-leave': leave(conn);break;
      case 'mystery-rejoin': {
        const room=rooms.get(clean(m.roomCode,12).toUpperCase()),member=room&&room.members.get(conn.playerId);
        if(!room||!member)return sendError(conn,'Não foi possível recuperar a sala.','rejoin-failed');
        addMember(room,conn,member.team);conn.send({type:'mystery-rejoined',roomCode:room.code,state:publicState(room,conn.playerId)});sendState(room);break;
      }
      default:return false;
    }
    return true;
  }
  const sweeper=setInterval(()=>{
    const now=Date.now();
    for(const room of rooms.values()){
      if(![...room.members.values()].some(m=>m.conn)&&now-room.lastActive>10*60*1000)rooms.delete(room.code);
    }
  },60000);
  if(sweeper.unref)sweeper.unref();
  function shutdown(){clearInterval(sweeper);for(const room of rooms.values())for(const m of room.members.values())if(m.conn){m.conn.mysteryRoomCode=null;m.conn.send({type:'mystery-info',message:'O servidor está a reiniciar. Podes voltar a entrar com o código.'});}}
  return {handle,onClose,shutdown,_rooms:rooms};
}
module.exports={createMysteryService,CASES};
