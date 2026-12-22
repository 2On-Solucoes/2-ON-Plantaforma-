'use strict';
const assert = require('node:assert/strict');
const {createMysteryService,CASES}=require('../mystery');

function client(id,name){
  const messages=[];
  return {playerId:id,name,closed:false,messages,send:m=>messages.push(m),lastMessage(type){return messages.filter(x=>x.type===type).at(-1)}};
}
function action(service,conn,type,payload={}) {
  assert.equal(service.handle(conn,{type,...payload}),true);
}
function state(conn){const m=conn.lastMessage('mystery-state');assert.ok(m,'expected mystery-state');return m.state;}
function solveAll(service,conn,caseData){
  for(const stage of caseData.stages){
    assert.ok(stage.narrative&&stage.dialogue?.length,'every chapter must include story and dialogue');
    assert.ok(stage.sceneImage?.endsWith('.svg'),'every chapter must have its own illustrated scene');
    if(stage.type==='search')for(const id of stage.targets)action(service,conn,'mystery-action',{action:'object',id});
    else if(stage.type==='detail')action(service,conn,'mystery-action',{action:'object',id:stage.target});
    else if(stage.type==='quiz'||stage.type==='timeline')action(service,conn,'mystery-action',{action:'answer',id:stage.answer});
    else if(stage.type==='repair')for(const index of [0,2,4,7])action(service,conn,'mystery-action',{action:'repair',index});
    else assert.fail('unsupported chapter type: '+stage.type);
  }
}

(function raceModeServerValidatesAndDeclaresFirstCorrectWinner(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Ana'),b=client('p-b','Bruno');
  action(service,a,'mystery-create',{caseId:'livia-1121',mode:'race',name:'Ana'});
  const code=a.lastMessage('mystery-created').roomCode;
  action(service,b,'mystery-join',{roomCode:code,name:'Bruno'});
  action(service,a,'mystery-start');
  assert.equal(state(a).status,'playing');
  assert.equal(Object.hasOwn(state(a).challenge,'answer'),false,'answer must never reach clients');

  const c=CASES.find(x=>x.id==='livia-1121');
  assert.equal(state(a).totalStages,8,'each investigation must have eight chapters');
  assert.ok(state(a).sceneImage.endsWith('livia.svg'),'the case must provide illustrated scenery');
  solveAll(service,a,c);
  assert.equal(state(a).progress.clues.length,c.stages.length);
  action(service,a,'mystery-accuse',{suspectId:c.culprit});
  assert.equal(state(a).status,'finished');
  assert.equal(state(a).winner.name,'Ana');
  service.shutdown();
})();

(function teamsShareEvidenceAcrossMembers(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Capitã A'),b=client('p-b','Capitão B'),mate=client('p-c','Colega A');
  action(service,a,'mystery-create',{caseId:'katherin-2019',mode:'teams',name:'Capitã A'});
  const code=a.lastMessage('mystery-created').roomCode;
  action(service,mate,'mystery-join',{roomCode:code,team:'A',name:'Colega A'});
  action(service,b,'mystery-join',{roomCode:code,team:'B',name:'Capitão B'});
  action(service,a,'mystery-start');
  const c=CASES.find(x=>x.id==='katherin-2019');
  for(const id of c.stages[0].targets)action(service,mate,'mystery-action',{action:'object',id});
  assert.equal(state(a).progress.clues.length,1);
  assert.equal(state(mate).progress.clues.length,1);
  assert.equal(state(b).progress.clues.length,0);
  service.shutdown();
})();

(function cooperativeModeCanStartWithOneMember(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Investigador');
  action(service,a,'mystery-create',{caseId:'casarao-holloway',mode:'cooperative',name:'Investigador'});
  action(service,a,'mystery-start');
  assert.equal(state(a).status,'playing');
  for(const c of CASES){
    const player=client('coop-'+c.id,'Investigador '+c.id);
    action(service,player,'mystery-create',{caseId:c.id,mode:'cooperative',name:player.name});
    action(service,player,'mystery-start');
    assert.equal(state(player).totalStages,8);
    solveAll(service,player,c);
    action(service,player,'mystery-accuse',{suspectId:c.culprit});
    assert.equal(state(player).status,'finished');
  }
  assert.equal(service.handle(a,{type:'unrelated-message'}),false);
  service.shutdown();
})();

console.log('Mystery multiplayer tests: PASS (race, server validation, teams, cooperative mode).');
