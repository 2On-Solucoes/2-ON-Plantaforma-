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

(function raceModeServerValidatesAndDeclaresFirstCorrectWinner(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Ana'),b=client('p-b','Bruno');
  action(service,a,'mystery-create',{caseId:'farol-001',mode:'race',name:'Ana'});
  const code=a.lastMessage('mystery-created').roomCode;
  action(service,b,'mystery-join',{roomCode:code,name:'Bruno'});
  action(service,a,'mystery-start');
  assert.equal(state(a).status,'playing');
  assert.equal(Object.hasOwn(state(a).challenge,'answer'),false,'answer must never reach clients');

  const c=CASES.find(x=>x.id==='farol-001');
  for(const id of c.stages[0].targets)action(service,a,'mystery-action',{action:'object',id});
  assert.equal(state(a).progress.clues.length,1);
  action(service,a,'mystery-action',{action:'answer',id:c.stages[1].answer});
  for(const index of [0,2,4,7])action(service,a,'mystery-action',{action:'repair',index});
  action(service,a,'mystery-action',{action:'object',id:c.stages[3].target});
  action(service,a,'mystery-action',{action:'answer',id:c.stages[4].answer});
  assert.equal(state(a).progress.clues.length,5);
  action(service,a,'mystery-accuse',{suspectId:c.culprit});
  assert.equal(state(a).status,'finished');
  assert.equal(state(a).winner.name,'Ana');
  service.shutdown();
})();

(function teamsShareEvidenceAcrossMembers(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Capitã A'),b=client('p-b','Capitão B'),mate=client('p-c','Colega A');
  action(service,a,'mystery-create',{caseId:'mansion-002',mode:'teams',name:'Capitã A'});
  const code=a.lastMessage('mystery-created').roomCode;
  action(service,mate,'mystery-join',{roomCode:code,team:'A',name:'Colega A'});
  action(service,b,'mystery-join',{roomCode:code,team:'B',name:'Capitão B'});
  action(service,a,'mystery-start');
  const c=CASES.find(x=>x.id==='mansion-002');
  for(const id of c.stages[0].targets)action(service,mate,'mystery-action',{action:'object',id});
  assert.equal(state(a).progress.clues.length,1);
  assert.equal(state(mate).progress.clues.length,1);
  assert.equal(state(b).progress.clues.length,0);
  service.shutdown();
})();

(function cooperativeModeCanStartWithOneMember(){
  const service=createMysteryService({log:{error(){}}});
  const a=client('p-a','Investigador');
  action(service,a,'mystery-create',{caseId:'train-003',mode:'cooperative',name:'Investigador'});
  action(service,a,'mystery-start');
  assert.equal(state(a).status,'playing');
  assert.equal(service.handle(a,{type:'unrelated-message'}),false);
  service.shutdown();
})();

console.log('Mystery multiplayer tests: PASS (race, server validation, teams, cooperative mode).');
