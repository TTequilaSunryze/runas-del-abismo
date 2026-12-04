/** VS.REL.02: estados serializables y resolución de beneficios personales. */
import { RELIC_CATALOG } from '../relicCatalog';
import type { GameEvent, Unit, StatusKind } from '../state';
import { dist } from './grid';
import { NEGATIVE_STATUSES as negative } from '../statuses';

export interface RelicBattle {
  turns: number; normalTurns:number; extraTurn: boolean; attacks: number; turnAttacks: number; spells: number;turnSpells?:number;
  castDirect: boolean; castNumber: number; turnDamageSpells: number; castFirstDamage: boolean; castPrimaryUsed?: boolean;
  criticalCharge: number; nextDamage: boolean; nextCrit: boolean; gold: number;
  combatKills: number; walked: number; moved?:boolean; dealt: boolean; moveBonus: boolean; pendingAp: number;
  combat: string[]; turn: string[]; reflectStamp?:number; reflectCount?:number;
  spellShieldTargets?:number[];
}
export const initialRelicBattle = (): RelicBattle => ({
  turns:0,normalTurns:0,extraTurn:false,attacks:0,turnAttacks:0,spells:0,castDirect:false,castNumber:0,turnDamageSpells:0,castFirstDamage:false,
  criticalCharge:0,nextDamage:false,nextCrit:false,gold:0,combatKills:0,walked:0,dealt:false,moveBonus:false,pendingAp:0,combat:[],turn:[],
});
export const hasRelic = (u: Pick<Unit,'relics'>, id:string): boolean => !!u.relics?.includes(id);
export const relicCount = (ids:readonly string[] = []): number => new Set(ids.filter(id=>RELIC_CATALOG[id]?.rarity==='legendary')).size;
export function relicStats(ids: readonly string[] = []) {
  const h=(id:string)=>Number(ids.includes(id)), l=h('L22')*relicCount(ids);
  return {hp:8*h('C15')+6*h('R02')-5*h('R07')+18*h('R20')+30*h('L12')+10*l,
    armor:h('C16')+2*h('R14')+4*h('L08'),crit:5*h('C09')+15*h('R07'),ap:h('L14')+l,mp:h('R24')+2*h('L15')+l};
}
export function relicBattle(u:Unit): RelicBattle|undefined {
  if (!u.relics?.length) return undefined;
  return u.relicBattle ??= initialRelicBattle();
}
/** Una marca por ámbito, incluso si varias reliquias reaccionan al mismo evento. */
export function relicOnce(u:Unit,id:string,scope:'turn'|'combat'):boolean {
  if(!hasRelic(u,id))return false;
  const st=relicBattle(u)!;
  if(st[scope].includes(id))return false;
  st[scope].push(id);return true;
}
export function relicShield(u:Unit,n:number,ev:GameEvent[]):void {
  if(n>0&&u.hp>0){u.shield+=n;ev.push({t:'shield',unit:u.id,amount:n});}
}
/** Cáliz de luz: una bonificación por destinatario de cada hechizo, incluso si hay varios efectos de escudo. */
export function relicSpellShield(caster:Unit,target:Unit,amount:number):number {
  if(amount<=0||!hasRelic(caster,'R17'))return amount;
  const targets=relicBattle(caster)!.spellShieldTargets??=[];
  if(targets.includes(target.id))return amount;
  targets.push(target.id);return amount+3;
}
export const relicSpellHealing=(target:Unit,amount:number):number=>amount>0&&hasRelic(target,'R22')?amount+3:amount;
export function relicResources(u:Unit,ap:number,mp:number,ev:GameEvent[]):void {
  if(u.hp>0&&(ap||mp)){u.ap+=ap;u.mp+=mp;ev.push({t:'drain',unit:u.id,ap,mp});}
}
export type RelicHeal = (u:Unit,n:number,ev:GameEvent[])=>number;
export function relicCombatStart(u:Unit,ev:GameEvent[],heal:RelicHeal):void {
  if(relicOnce(u,'C17','combat'))relicShield(u,6,ev);
  if(u.hp<u.maxHp*.3&&relicOnce(u,'C26','combat'))heal(u,5,ev);
}
export function relicTurnStart(u:Unit,ev:GameEvent[],heal:RelicHeal):void {
  const st=relicBattle(u);if(!st)return;
  st.turns++;if(!st.extraTurn)st.normalTurns++;
  st.turn=[];st.turnAttacks=0;st.turnSpells=0;st.turnDamageSpells=0;st.castDirect=false;st.castFirstDamage=false;st.walked=0;st.moved=false;st.dealt=false;st.moveBonus=false;
  const h=(id:string)=>Number(hasRelic(u,id));
  const first=st.turns===1&&!st.extraTurn,third=st.turns===3&&!st.extraTurn;
  relicResources(u,(first?(h('C34')+2*h('R28')+3*h('L17')):0)+(third?h('C35'):0)+(st.turns%2===0?h('R30'):0)+st.pendingAp,
    (first?(h('C28')+2*h('L17')):0)+(third?h('C29'):0),ev);
  st.pendingAp=0;
  relicShield(u,4*h('R13')+8*h('L09'),ev);
  if(h('R19'))heal(u,3,ev);
}
export function relicTurnEnd(u:Unit,ev:GameEvent[],heal:RelicHeal):boolean {
  const st=relicBattle(u);if(!st||u.hp<=0)return false;
  const h=(id:string)=>Number(hasRelic(u,id));
  relicShield(u,(!st.dealt?3*h('C18'):0)+(st.walked>=3?3*h('C30'):0)+(!st.moved&&!st.walked?2*h('C33')+6*h('R26'):0)+(u.ap===0?2*h('C37'):0),ev);
  if(u.ap>=2&&h('C36'))st.pendingAp=1;
  if(u.ap===0&&h('R31'))heal(u,3,ev);
  if(st.extraTurn){st.extraTurn=false;return false;}
  if(h('L18')&&st.normalTurns>0&&st.normalTurns%5===0){st.extraTurn=true;return true;}
  return false;
}
export function relicMoved(u:Unit):void {const st=relicBattle(u);if(st)st.moved=true;}
export function relicWalk(u:Unit,n:number):void {const st=relicBattle(u);if(st&&n>0){st.walked+=n;st.moved=true;}}
export function relicCast(u:Unit,spell:boolean,ev:GameEvent[]):void {
  const st=relicBattle(u);if(!st)return;
  st.castDirect=false;st.castFirstDamage=false;st.castPrimaryUsed=false;
  st.spellShieldTargets=[];
  if(!spell)return;
  st.spells++;st.turnSpells=(st.turnSpells??0)+1;
  if(st.spells%3===0&&relicOnce(u,'R29','turn'))relicResources(u,1,0,ev);
}
export function relicDirectAttack(u:Unit,t:Unit,base:number,rollCrit:(bonus:number)=>boolean,primary:boolean,cast:boolean,critBonus:number):{raw:number;crit:boolean;repeat:boolean} {
  const st=relicBattle(u);
  if(!st){const crit=rollCrit(0);return {raw:base+(crit?critBonus:0),crit,repeat:false};}
  const h=(id:string)=>Number(hasRelic(u,id));
  st.attacks++;st.turnAttacks++;
  if(cast&&!st.castDirect){st.castDirect=true;st.castNumber++;st.turnDamageSpells++;st.castFirstDamage=st.turnDamageSpells===1;}
  const firstPrimary=cast&&primary&&!st.castPrimaryUsed;
  if(firstPrimary)st.castPrimaryUsed=true;
  const far=dist(u.pos,t.pos), low=t.hp<t.maxHp*.25;
  let flat=h('C01')+2*h('R02')+4*h('L01')+(far<=1?h('C02'):0)+(far>=4?h('C03'):0)
    +(low?2*h('C05')+4*h('R03')+8*h('L03'):0)+(t.rank||t.ai==='boss'?h('C08'):0)
    +(t.statuses.slow?2*h('C40'):0)+(t.statuses.poison?h('C41'):0)+(t.statuses.burn?h('C42'):0)
    +(u.hp<u.maxHp*.5?3*h('R01'):0)+(Object.keys(t.statuses).some(k=>negative.has(k as StatusKind))?2*h('R36'):0)
    +h('R06')*st.combatKills+2*h('L02')*(u.relicKills??0)+h('L19')*Math.floor(u.maxHp/10)+2*h('L22')*relicCount(u.relics);
  if(st.attacks===1)flat+=3*h('C04');
  if(st.turns===3&&st.turnAttacks===1)flat+=2*h('C07');
  if(st.nextDamage){flat+=2*h('C06');st.nextDamage=false;}
  if(st.walked>=3&&!st.moveBonus&&h('R25')){flat+=3;st.moveBonus=true;}
  if(cast&&st.castFirstDamage)flat+=4*h('R04');
  if(firstPrimary&&st.castNumber%3===0)flat+=5*h('R05');
  const forced=(st.turnAttacks===1&&h('L06'))||(st.attacks%3===0&&h('R12'));
  const bonus=st.criticalCharge+(st.nextCrit?15*h('C12'):0);st.nextCrit=false;
  const crit=!!forced||rollCrit(bonus);
  if(crit)st.criticalCharge=0;else if(h('R08'))st.criticalCharge+=5;
  const raw=base+flat+(crit?(h('L05')?base+flat:critBonus)+2*h('C10'):0);
  return {raw,crit,repeat:!!(firstPrimary&&st.castFirstDamage&&h('L04'))};
}
export function relicCritical(u:Unit,ev:GameEvent[],heal:RelicHeal):void {
  const st=relicBattle(u);if(!st)return;
  if(hasRelic(u,'C11')&&st.gold<9)st.gold+=3;
  if(relicOnce(u,'C13','turn'))heal(u,2,ev);
  if(relicOnce(u,'C14','turn'))relicResources(u,0,1,ev);
  if(relicOnce(u,'R09','turn'))heal(u,4,ev);
  if(relicOnce(u,'R10','turn'))relicResources(u,1,0,ev);
  if(relicOnce(u,'L07','turn')){relicResources(u,1,1,ev);heal(u,3,ev);}
}
export function relicKill(u:Unit,ev:GameEvent[],heal:RelicHeal):void {
  const st=relicBattle(u);if(!st)return;
  if(hasRelic(u,'C06'))st.nextDamage=true;
  if(hasRelic(u,'C12'))st.nextCrit=true;
  if(hasRelic(u,'C23'))heal(u,2,ev);
  if(hasRelic(u,'R06'))st.combatKills++;
  if(hasRelic(u,'L02'))u.relicKills=(u.relicKills??0)+1;
  if(relicOnce(u,'C32','turn'))relicResources(u,0,1,ev);
  if(relicOnce(u,'R27','turn'))relicResources(u,0,2,ev);
  if(relicOnce(u,'L16','turn'))relicResources(u,2,0,ev);
}
export function relicEnemyDeath(u:Unit,ev:GameEvent[],heal:RelicHeal):void {
  const h=(id:string)=>Number(hasRelic(u,id));
  relicShield(u,2*h('C21')+5*h('R18'),ev);
  const n=4*h('R21')+8*h('L13');if(n)heal(u,n,ev);
}
export function relicThreshold(u:Unit,oldHp:number,ev:GameEvent[]):void {
  if(u.hp<=0)return;
  const crosses=(p:number)=>oldHp>=u.maxHp*p&&u.hp<u.maxHp*p;
  if(crosses(.3)&&relicOnce(u,'C20','combat'))relicShield(u,6,ev);
  if(crosses(.25)&&relicOnce(u,'R16','combat'))relicShield(u,15,ev);
  if(crosses(.5)&&relicOnce(u,'C31','combat'))relicResources(u,0,1,ev);
}
export function relicStatus(u:Unit,kind:StatusKind,turns:number,stacks:number):{turns:number;stacks:number;burn:boolean} {
  if(kind==='poison'){if(relicOnce(u,'C38','turn'))stacks++;if(relicOnce(u,'R33','turn'))stacks+=2;}
  if(turns>0&&negative.has(kind)&&relicOnce(u,'R32','turn'))turns++;
  return {turns,stacks,burn:kind==='burn'&&relicOnce(u,'C39','turn')};
}
