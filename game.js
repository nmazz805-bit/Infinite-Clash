const templates=[['Scout',1,1,2,''],['Guardian',2,2,4,'Shield'],['Sky Rider',2,3,2,'Flight'],['Marksman',2,2,3,'Range'],['Brawler',3,4,4,''],['Sentinel',4,4,6,'Protection'],['Titan',5,6,5,''],['Immortal',6,5,5,'Indestructible'],['Vanguard',3,3,5,'Shield'],['Stormwing',4,5,3,'Flight']];const official=[['Batman',1,1,3,''],['Hawkgirl',2,3,2,''],['The Flash',3,3,2,''],['Green Lantern',4,3,4,'Flight'],['Wonder Woman',4,4,4,''],['Martian Manhunter',5,4,5,'Flight'],['Superman',6,6,6,'Flight']];const bosses=[['Batman – Final Armor',6,5,7,'Batman',5],['Black Racer – Flash',7,7,5,'The Flash',4],['Fernus',8,7,6,'Martian Manhunter',3],['Godstorm – Green Lantern',8,7,7,'Green Lantern',4],['Anti-Crisis Wonder Woman',9,8,9,'Wonder Woman',5],['Cosmic Armor Superman',10,10,10,'Superman',4]];const extras=[['GL Power Ring',2,0,0,'Equipment'],['Lasso of Truth',2,0,0,'Equipment'],['League Assemble',2,0,0,'Fast'],['Power Surge',1,0,0,'Fast']];const art={"Batman": "assets/cards/batman.jpg", "Superman": "assets/cards/superman.jpg", "Martian Manhunter": "assets/cards/martian-manhunter.jpg", "The Flash": "assets/cards/the-flash.jpg", "Green Lantern": "assets/cards/green-lantern.jpg", "Wonder Woman": "assets/cards/wonder-woman.jpg", "Hawkgirl": "assets/cards/hawkgirl.jpg"};
let p,round,initiative,phase,attSide,attackers,blocks,chosen,logs,over,passes;const $=id=>document.getElementById(id);function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function player(side){return {life:40,energy:1,deck:shuffle([...official.flatMap(t=>Array(4).fill(t)),...extras.flatMap(t=>Array(3).fill(t))].map(t=>({name:t[0],cost:t[1],atk:t[2],def:t[3],kw:t[4],damage:0,tap:false}))),extra:bosses.slice(),hand:[],field:Array(6).fill(null),discard:[]}}
function log(s){logs.unshift(s)}
function draw(x){if(x.deck.length)x.hand.push(x.deck.pop())}
function start(){if($('resultDialog').open)$('resultDialog').close();resultShown=false;p=[player(0),player(1)];round=1;initiative=Math.random()<.5?0:1;logs=[];over=false;attackers=[];blocks={};chosen=null;p.forEach(x=>{for(let i=0;i<4;i++)draw(x)});log((initiative?'Computer takes':'You take')+' the first turn this round.');begin(false)}
function begin(drawForRound=true){p.forEach(x=>{if(drawForRound)draw(x);x.energy=Math.min(round,20)+(x.nextEnergy||0);x.nextEnergy=0});phase='Build';passes=0;log('Round '+round+(drawForRound?': both players draw 1 card.':': both players start with 4 cards.'));if(initiative===1)aiBuild();render()}let pending=[];function choose(s,opts,label,cb,multi=1){if(!opts.length)return;if(s){opts.slice(0,multi).forEach(cb);return}pending.push({opts,label,cb,multi});}
function drain(done){if(!pending.length){done();return}let {opts,label,cb,multi}=pending.shift();let d=document.createElement('dialog');d.setAttribute('aria-label',label);d.style.cssText='max-width:85vw;background:#18263b;color:white;border:1px solid #789;padding:20px';let h=document.createElement('h3');h.textContent=label;d.append(h);let count=0;function finish(){d.close();d.remove();drain(done)}for(let v of opts){let b=document.createElement('button');b.textContent=v.name+' · Cost '+v.cost;b.onclick=()=>{cb(v);b.disabled=true;if(++count>=multi)finish()};d.append(b)}let cancel=document.createElement('button');cancel.textContent='Done / Skip';cancel.onclick=finish;d.append(cancel);d.oncancel=e=>{e.preventDefault();finish()};document.body.append(d);d.showModal()}
function pick(s,opts,label){if(!opts.length)return null;if(s)return opts[0];let k=prompt(label+'\n'+opts.map((v,i)=>(i+1)+'. '+v.name).join('\n'));return k===null?null:opts[Number(k)-1]||null}
function tutor(s,test){let x=p[s],v=pick(s,x.deck.filter(test),'Search deck');if(!v)return false;x.deck.splice(x.deck.indexOf(v),1);x.hand.push(v);shuffle(x.deck);log((s?'Computer':'You')+' added '+v.name+' to hand.');return true}
function equipCost(c,v){return c.name==='GL Power Ring'&&v.name==='Green Lantern'?1:c.name==='Lasso of Truth'&&v.name==='Wonder Woman'?0:c.cost}
function equipTargets(s,c){return p[s].field.filter(v=>isJL(v)&&equipCost(c,v)<=p[s].energy)}
function price(s,c){if(c.kw==='Equipment'){let targets=p[s].field.filter(isJL);if(targets.length)return Math.min(...targets.map(v=>equipCost(c,v)))}return c.cost}
function legal(s,i){let x=p[s],c=x.hand[i];return !!c&&price(s,c)<=x.energy&&(c.kw==='Equipment'?equipTargets(s,c).length>0:c.name==='League Assemble'?x.field.some(isJL)&&x.deck.some(isJL):c.kw==='Fast'||x.field.includes(null))}
function attach(s,c,v){let x=p[s];if(!x.hand.includes(c)||!equipTargets(s,c).includes(v))return false;let cost=equipCost(c,v);v.atk+=c.name==='GL Power Ring'?2:3;v.def+=c.name==='GL Power Ring'?2:1;if(c.name==='GL Power Ring')v.shield=true;else v.kw='Flight';(v.equip??=[]).push(c);x.hand.splice(x.hand.indexOf(c),1);x.energy-=cost;log((s?'Computer':'You')+' equipped '+c.name+' to '+v.name+' for '+cost+' energy.');return true}
function play(s,i){if(!legal(s,i))return false;let x=p[s],c=x.hand[i],cost=c.cost;if(c.kw==='Equipment'){let v=equipTargets(s,c)[0];return !!v&&attach(s,c,v)}else if(c.name==='Power Surge'){x.energy+=3;x.discard.push(c);log((s?'Computer':'You')+' gained 3 energy (net +2).')}else if(c.name==='League Assemble'){if(!tutor(s,isJL))return false;x.discard.push(c)}else{x.field[x.field.indexOf(null)]=c;enter(s,c)}x.hand.splice(x.hand.indexOf(c),1);x.energy-=cost;log((s?'Computer':'You')+' played '+c.name);return true}
function searchAbility(s,test,label){let x=p[s];choose(s,x.deck.filter(test),label,v=>{if(!x.deck.includes(v))return;x.deck.splice(x.deck.indexOf(v),1);x.hand.push(v);shuffle(x.deck);log(v.name+' added to hand.');})}
function stun(v,n=1){if(v.protectUntil>=round)return;v.lock=true;v.lockUntil=Math.max(v.lockUntil||0,round+n-1);log(v.name+' stunned.')}
function enter(s,c){let x=p[s],enemy=p[1-s];switch(c.name){case 'Batman':searchAbility(s,v=>isJL(v)&&p.some(y=>y.field.some(w=>isJL(w)&&[1,2].includes(v.cost-w.cost))),'Batman — search JL character');break;case 'Wonder Woman':searchAbility(s,v=>v.name==='GL Power Ring','Blessed Arsenal — search JL Equipment');break;case 'Green Lantern':choose(s,x.field.filter(isJL),'Emerald Shield — choose ally',v=>{v.counter=true;log(v.name+' receives Shield Counter.')});break;case 'Martian Manhunter':choose(s,enemy.field.filter(Boolean),'Psychic Assault — stun enemy',v=>stun(v));break;case 'Batman – Final Armor':choose(s,enemy.field.filter(Boolean),'Tactical Lockdown',v=>stun(v,2));x.nextEnergy=(x.nextEnergy||0)+3;break;case 'Fernus':return; // Pyroclasm is an activated ability.
case 'Godstorm – Green Lantern':for(let v of x.field.filter(v=>v&&v!==c)){v.atk+=5;v.def+=5;v.protection=true}buff(c,8);break;case 'Anti-Crisis Wonder Woman':for(let v of enemy.field.filter(Boolean))v.phasedUntil=round;buff(c,10);c.protectUntil=round+1;break;case 'Cosmic Armor Superman':enemy.field.forEach((v,i)=>{if(v)destroy(enemy,i,true)});break;}log(c.name+' ability triggered.')}
function buff(c,n){c.atk+=n;c.def+=n;c.temp=(c.temp||0)+n}
function isPhased(c){return !!c && (c.phasedUntil ?? -1)>=round}
function pyroclasmTargets(s){return p[1-s].field.filter(v=>v && !isPhased(v) && !(v.protectUntil>=round))}
function canPyroclasm(s,c){return phase==='Build'&&!over&&c?.name==='Fernus'&&!c.used&&!isPhased(c)&&pyroclasmTargets(s).length>0}
function fernus(s,c){
  if(!canPyroclasm(s,c))return false;
  const targets=pyroclasmTargets(s);
  choose(s,targets,'Pyroclasm — stun up to two enemies',v=>{c.used=true;stun(v)},Math.min(2,targets.length));
  return true;
}
function destroy(x,i,force=false){let v=x.field[i];if(!v)return false;if(!force&&(immune(v)||v.protectUntil>=round||v.protection)){v.protection=false;v.damage=0;return false}x.discard.push(v,...(v.equip||[]));x.field[i]=null;log(v.name+' destroyed.');return true}
function mergeOptions(s,b){let x=p[s],sets=[];for(let base of x.field.filter(v=>v?.name===b[4])){let pool=x.field.filter(v=>v&&v!==base&&isJL(v));for(let m=1;m<(1<<pool.length);m++){let q=pool.filter((v,i)=>m>>i&1);if(q.reduce((n,v)=>n+v.cost,0)===b[5])sets.push([base,...q])}}return sets}
function merge(s,b){let x=p[s],sets=mergeOptions(s,b);if(!sets.length)return false;let q=s?sets[0]:sets.length===1?sets[0]:sets[Number(prompt(sets.map((q,i)=>(i+1)+'. '+q.map(v=>v.name).join(' + ')).join('\n')))-1];if(!q)return false;for(let v of q){x.field[x.field.indexOf(v)]=null;x.discard.push(v,...(v.equip||[]))}let c={name:b[0],cost:b[1],atk:b[2],def:b[3] ,kw:'',damage:0,tap:false,boss:true};c.def=b[3]; // corrected below
c.def=b[3];x.field[x.field.indexOf(null)]=c;x.extra.splice(x.extra.indexOf(b),1);log('Merge: '+c.name);enter(s,c);return true}
function aiBuild(){for(let c of p[1].field)if(canPyroclasm(1,c))fernus(1,c);if(p[1].extra.some(b=>merge(1,b))){for(const c of p[1].field)if(canPyroclasm(1,c))fernus(1,c);passes=0;return;}let a=p[1].hand.map((c,i)=>i).filter(i=>legal(1,i)).sort((a,b)=>p[1].hand[b].cost-p[1].hand[a].cost);if(a.length){play(1,a[0]);passes=0}else{passes++;log('Computer passes.')}}
function handClick(i){if(phase!=='Build'||over||!legal(0,i))return;let c=p[0].hand[i];if(c.kw==='Equipment'){let d=$('equipDialog'),list=$('equipChoices');$('equipTitle').textContent='Equip '+c.name+' — choose a character';list.replaceChildren();for(let v of equipTargets(0,c)){let b=document.createElement('button');b.textContent=v.name+' · '+equipCost(c,v)+' energy';b.onclick=()=>{if(phase==='Build'&&!over&&attach(0,c,v)){d.close();passes=0;aiBuild();render()}else d.close()};list.append(b)}d.showModal();return}if(c.name==='League Assemble'){let d=$('searchDialog'),list=$('searchChoices');list.replaceChildren();for(let v of p[0].deck.filter(isJL)){let b=document.createElement('button');b.textContent=v.name+' · Cost '+v.cost;b.onclick=()=>{if(!legal(0,p[0].hand.indexOf(c))||!p[0].deck.includes(v)){d.close();return}p[0].deck.splice(p[0].deck.indexOf(v),1);p[0].hand.splice(p[0].hand.indexOf(c),1);p[0].hand.push(v);p[0].discard.push(c);p[0].energy-=c.cost;shuffle(p[0].deck);log('You played League Assemble and added '+v.name+' to hand.');d.close();passes=0;aiBuild();render()};list.append(b)}d.showModal();return}if(!play(0,i))return;drain(()=>{passes=0;aiBuild();render()})}
function isJL(c){return c&&Object.prototype.hasOwnProperty.call(art,c.name)}
function ally(c){return p[0].field.some(v=>v&&v!==c&&isJL(v))}
function defense(c,blocking=false){return c.def+(blocking&&c.counter?2:0)+(blocking&&c.name==='Hawkgirl'?3:0)}
function immune(c){return c.name==='Superman'}
function cardText(c){return ({'Batman':'On entry, search JL character costing 1 or 2 more than a JL character on the field.','Hawkgirl':'When blocking, +1 ATK / +3 DEF this turn.','The Flash':'May attack twice, separately.','Green Lantern':'Flight. On entry, give an ally JL character a Shield Counter (+2 DEF when attacked).','Wonder Woman':'On entry, search for JL Equipment.','Martian Manhunter':'Flight. On entry, stun an enemy this turn.','Superman':'Flight. Immune to combat and Fast Spell destruction. +3 ATK attacking; breakthrough applies.','Batman – Final Armor':'On entry, stun an enemy for two turns; gain 3 energy next turn.','Black Racer – Flash':'When attacking, force up to two blockers and destroy them ignoring protection.','Fernus':'Pyroclasm: Once per turn during Build, stun up to two enemies.','Godstorm – Green Lantern':'All other allies gain +5/+5 and Protection Counter. Self +8/+8 this turn.','Anti-Crisis Wonder Woman':'Phase enemy board out for one turn; +10/+10 this turn; protection from effects for two turns.','Cosmic Armor Superman':'Destroy all enemy characters ignoring protection. At end of turn, win if enemy life is 10 or less.','Power Surge':'Fast Play · Gain 3 energy this round (net +2).','League Assemble':'Fast Play · Search for a JL character and add it to your hand. Requires a JL ally.','GL Power Ring':'Equipment · +2 ATK / +2 DEF and Shield.','Lasso of Truth':'Equipment · +3 ATK / +1 DEF and Flight.'})[c.name]||''}
function pic(c){return art[c.name]?`<img class="art" src="${art[c.name]}" alt="${c.name}">`:''}
function viewCard(n){$('large').src=art[n];$('preview').showModal()}
function canFight(c){return !!c&&!isPhased(c)&&!c.lock}
function canAttack(c){return canFight(c)&&!c.tap}
function canBlock(a,b){return canFight(a)&&canAttack(b)&&(a.kw!=='Flight'||['Flight','Range'].includes(b.kw))}
function beginAttack(s){attSide=s;attackers=[];blocks={};chosen=null;if(s===0){phase='Declare attackers'}else{attackers=p[1].field.map((c,i)=>canAttack(c)?i:-1).filter(i=>i>=0);attackers.forEach(i=>p[1].field[i].tap=true);phase='Assign blockers';chosen=attackers[0]??null;log('Computer attacks with '+attackers.length+' characters.')}render()}
function clickField(s,i){if(over)return;let c=p[s].field[i];if(phase==='Build'&&s===0&&c?.name==='Fernus'&&!isPhased(c)){inspectFernus(c);return}if(phase==='Declare attackers'&&s===0&&canAttack(c)){attackers=attackers.includes(i)?attackers.filter(j=>j!==i):[...attackers,i]}else if(phase==='Assign blockers'){if(s===1&&attackers.includes(i)&&canFight(c))chosen=i;else if(s===0&&chosen!==null&&canBlock(p[1].field[chosen],c)){for(let k in blocks)if(blocks[k]===i)delete blocks[k];blocks[chosen]=i;chosen=attackers.find(a=>blocks[a]===undefined)??chosen}}render()}
function resolve(){let a=p[attSide],d=p[1-attSide];for(let i of attackers){let c=a.field[i];if(!canFight(c))continue;const assigned=d.field[blocks[i]];let b=canBlock(c,assigned)?assigned:null;if(c.name==='Black Racer – Flash'){let victims=d.field.map((v,j)=>canAttack(v)?j:-1).filter(j=>j>=0).slice(0,2);if(victims.length){victims.forEach(j=>destroy(d,j,true));continue}}let power=c.atk+(c.name==='Superman'?3:0);let hits=c.name==='The Flash'?2:1;for(let h=0;h<hits;h++){if(!c||(!immune(c)&&c.kw!=='Indestructible'&&c.damage>=defense(c)))break;if(!b){d.life-=power;log(c.name+' deals '+power+' direct damage.')}else{let bd=defense(b,true);let excess=(b.kw==='Shield'||b.shield)?0:Math.max(0,power-Math.max(0,bd-b.damage));d.life-=excess;if(!immune(b))b.damage+=power;if(!immune(c))c.damage+=b.atk+(b.name==='Hawkgirl'?1:0);log(c.name+' clashes with '+b.name+'; '+excess+' breakthrough.');if(!immune(b)&&b.kw!=='Indestructible'&&b.damage>=bd){if(destroy(d,blocks[i]))b=null;}}if(!immune(c)&&c.kw!=='Indestructible'&&c.damage>=defense(c)){destroy(a,i);break;}if(d.life<=0)break;}if(d.life<=0)break;}if(p.some(x=>x.life<=0)){over=true;phase=p[0].life<=0?'Defeat':'Victory';render();return}for(let side=0;side<2;side++)if(p[side].field.some(v=>v?.name==='Cosmic Armor Superman')&&p[1-side].life<=10){over=true;phase=side?'Defeat':'Victory';log('World Ender wins the match.');render();return}if(attSide===initiative)beginAttack(1-initiative);else{phase='Cleanup';render()}}
function advance(){if(over)return;if(phase==='Build'){passes++;log('You pass.');if(passes>=2){beginAttack(initiative);return}aiBuild();if(passes>=2)beginAttack(initiative);else render()}else if(phase==='Declare attackers'){attackers=attackers.filter(i=>canAttack(p[0].field[i]));blocks={};attackers.forEach(i=>p[0].field[i].tap=true);let used=[];for(let i of attackers){let a=p[0].field[i];let j=p[1].field.findIndex((b,j)=>!used.includes(j)&&canBlock(a,b));if(j>=0){blocks[i]=j;used.push(j)}}resolve()}else if(phase==='Assign blockers'){resolve()}else if(phase==='Cleanup'){p.forEach(x=>x.field.forEach(c=>{if(c){c.tap=false;c.damage=0;c.boost=0;c.costBonus=0;c.used=false;c.lock=(c.lockUntil||0)>round;if(c.temp){c.atk-=c.temp;c.def-=c.temp;c.temp=0}}}));round++;initiative=1-initiative;begin()}}let resultShown=false;function showResult(){if(!over||resultShown)return;resultShown=true;const win=phase==='Victory',d=$('resultDialog');d.style.setProperty('--result',win?'#ffcc58':'#ff6474');$('resultTitle').textContent=win?'VICTORY':'DEFEAT';$('resultDetail').textContent='Round '+round+' · Your life: '+Math.max(0,p[0].life)+' · Opponent life: '+Math.max(0,p[1].life);d.showModal()}const touchLayout=matchMedia("(max-width: 900px), (pointer: coarse)");
function cannotPlay(i){
  if(over)return 'The match is over.';
  if(phase!=='Build')return 'Cards can only be played during Build.';
  const cost=price(0,p[0].hand[i]);
  if(p[0].energy<cost)return 'Needs '+cost+' energy.';
  return 'No valid target or open slot.';
}
// Hand tiles show the artwork and numbers, not the card's rules.
function handTile(card,playable){
  const special=card.kw==='Fast'||card.kw==='Equipment';
  const type=card.kw==='Equipment'?'equipment':card.kw==='Fast'?'fast':'hero';
  const cost=price(0,card);
  const stats=special?card.kw:card.atk+' attack, '+card.def+' defense';
  const artPath=art[card.name];
  const portrait=artPath? `<img class="hand-portrait" src="${artPath}" alt="" draggable="false">` :
    `<span class="hand-emblem">${type==='fast'?'ϟ':type==='equipment'?'◇':'✦'}</span>`;
  return `<button type="button" class="${type}" data-playable="${playable}" ${!touchLayout.matches&&!playable?'disabled':''} aria-label="${touchLayout.matches?'Inspect':'Play'} ${card.name}" aria-description="${cost} energy, ${stats}"><span class="hand-face" aria-hidden="true">
    <span class="hand-art">${portrait}</span>
    <span class="hand-cost">${cost}</span>
    ${special? `<span class="hand-type">${card.kw}</span>` : `<span class="hand-stats"><span>${card.atk}<small>ATK</small></span><span>${card.def}<small>DEF</small></span></span>`}
    <span class="hand-name">${card.name}</span></span></button>`;
}
function render(){
for(let s=0;s<2;s++){let x=p[s];$(s?'enemyStats':'ownStats').textContent=(s?'Computer':'You')+' · '+Math.max(0,x.life)+' LIFE · '+(phase==='Build'?x.energy:0)+' ENERGY · Deck '+x.deck.length+' · Discard '+x.discard.length;$(s?'enemy':'own').innerHTML=x.field.map((c,i)=>'<div class="slot">'+(c?`<button class="unit ${c.tap?'tapped':''} ${isPhased(c)?'phased':''} ${(phase==='Declare attackers'&&s===0&&attackers.includes(i))||(phase==='Assign blockers'&&s===1&&chosen===i)?'selected':''}" ${isPhased(c)?"disabled":""} onclick="clickField(${s},${i})">${pic(c)}<strong>${c.name}</strong><br><b>${c.atk} ATK / ${Math.max(0,defense(c)-c.damage)} DEF</b><br><small>${c.kw||'Character'}${c.lock?' · Stunned':''}${isPhased(c)?' · Phased out':''}${c.counter?' · Shield Counter':''}${c.protection?' · Protection':''} · Cost ${c.cost+(c.costBonus||0)}${c.tap?' · Tapped':''}${c.equip?.length?'<br>Equipped: '+c.equip.map(e=>e.name).join(', '):''}${phase==='Assign blockers'&&s===0&&Object.values(blocks).includes(i)?' · Blocking':''}</small><br><small>${cardText(c)}</small>${s===0&&phase==='Build'&&c.name==='Fernus'&&!isPhased(c)?'<small class="ability-chip">Pyroclasm</small>':''}</button>`:'<small>Empty slot</small>')+(c&&art[c.name]?`<button onclick="viewCard('${c.name}')">View</button>`:'')+'</div>').join('')} $('phase').textContent='Round '+round+' · '+phase;const active=!over;const defending=phase==='Assign blockers';$('turnStatus').textContent=over?'Match complete':defending?'YOUR TURN TO BLOCK':phase==='Declare attackers'?'YOUR TURN TO ATTACK':phase==='Cleanup'?'ROUND COMPLETE':'YOUR TURN';$('turnStatus').classList.toggle('active',active);$('own').classList.toggle('active-zone',active&&phase!=='Cleanup');$('handPanel').classList.toggle('active-zone',active&&phase==='Build');$('enemy').classList.toggle('enemy-attacking',active&&defending);$('hint').textContent=over?'Start a new match to replay.':phase==='Build'?(p[0].hand.some((c,i)=>legal(0,i))?'Click a highlighted card to play.':'No affordable legal cards. Pass to continue.'):phase==='Declare attackers'?'Select your attackers.':phase==='Assign blockers'?'Select enemy attacker, then your blocker.':'Restore DEF and untap.';$('next').textContent=phase==='Build'?'Pass':phase==='Cleanup'?'Next round':'Confirm combat';$('next').disabled=over;$('hand').innerHTML=p[0].hand.map((c,i)=>{const playable=phase==='Build'&&!over&&legal(0,i);
return handTile(c,playable)}).join('');$('extra').innerHTML=p[0].extra.map((b,i)=>phase!=='Build'||over||!mergeOptions(0,b).length?'':`<button ${phase!=='Build'||over?'disabled':''} onclick="if(merge(0,p[0].extra[${i}])){drain(()=>{passes=0;aiBuild();render()})}else alert('Required materials unavailable or selection cancelled')"><b>${b[1]} · ${b[0]}</b><br>${b[2]} ATK / ${b[3]} DEF<br>${b[4]} + JL cost ${b[5]}<br><small>${cardText({name:b[0]})}</small></button>`).join('');$('mergePanel').hidden=!$('extra').children.length;$('hand').querySelectorAll('button').forEach((btn,i)=>{
  btn.onclick=()=>touchLayout.matches?inspectMobile(i):handClick(i);
  btn.title=touchLayout.matches?'Inspect '+p[0].hand[i].name:btn.disabled?cannotPlay(i):'Play '+p[0].hand[i].name;
});
$('log').textContent=logs.join('\n');layoutHand();showResult()}
function showCardInspector(c,{status,action,available,activate}){
  const panel=$('mobileInspect'),button=$('mobilePlay');
  if(panel.open)return;
  const image=$('inspectArt');
  image.hidden=!art[c.name];
  if(art[c.name])image.src=art[c.name];else image.removeAttribute('src');
  $('inspectTitle').textContent=c.name;
  $('inspectDetail').textContent=cardText(c);
  $('inspectStatus').textContent=status;
  button.textContent=action;
  button.disabled=!available;
  button.onclick=()=>{panel.close();activate()};
  panel.showModal();
}
function inspectMobile(i){
  const c=p[0].hand[i];
  if(!c)return;
  const available=phase==='Build'&&!over&&legal(0,i);
  showCardInspector(c,{
    status:available?'Ready to play.':cannotPlay(i),
    action:'Play · '+price(0,c)+' energy',
    available,
    activate:()=>{const current=p[0].hand.indexOf(c);if(current>=0)handClick(current)}
  });
}
function inspectFernus(c){
  const available=canPyroclasm(0,c);
  showCardInspector(c,{
    status:available?'Choose up to two enemies to stun.':c.used?'Already used this turn.':'No valid enemies to stun.',
    action:'Activate Pyroclasm',
    available,
    activate:()=>{if(p[0].field.includes(c)&&fernus(0,c))drain(render)}
  });
}
$('mobileClose').onclick=()=>$('mobileInspect').close();
touchLayout.addEventListener('change',()=>{if($('mobileInspect').open)$('mobileInspect').close();render()});
function layoutHand(){
  const cards=[...$('hand').children],n=cards.length;
  const width=Math.min(150,Math.max(106,innerWidth*.115));
  const step=n>1?Math.max(18,Math.min(width*.87,(innerWidth-60-width)/(n-1))):width;
  cards.forEach((card,i)=>{
    const offset=n>1?(2*i/(n-1)-1):0;
    const fan=Math.min(n-1,4)/4;
    card.style.setProperty('--cw',width+'px');
    card.style.setProperty('--overlap',(step-width)+'px');
    card.style.setProperty('--angle',(offset*13*fan)+'deg');
    card.style.setProperty('--drop',(offset*offset*32*fan)+'px');
  });
}
window.addEventListener('resize',layoutHand);
start();
