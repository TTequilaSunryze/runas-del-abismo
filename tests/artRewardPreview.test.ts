import { describe, expect, it } from 'vitest';
import { newRun, heroSpec, applySpellUpgrade, rewardUpgradeChoices, runeSkills, giveRuneOffer, skillOffer } from '../src/game/run';
import { spellOf } from '../src/core/combat/engine';
import { RUNES2, placeProblem } from '../src/core/runes2';
import { socketRune2 } from '../src/game/runes2Loot';
import { upgradePreview, spellRewardData, spellRewardRows } from '../src/ui/spellRewardData';
import { SPELLS } from '../src/core/classes/spells';
import type { ClassId } from '../src/core/state';

describe('Vista previa ornamental de mejoras',()=>{
  it('resuelve con el motor, conserva el estado y muestra los cambios de mejoras anteriores y runas',()=>{
    const classes:ClassId[]=['arquero','pistolero','barbaro','arquitecto','esferas','acechador','zorro','carcelero'];
    let checks=0;
    for(const cls of classes){
      const run=newRun('TEST',4,[{owner:'a',name:'A',cls,routes:['base']}],{abyss:true}),h=run.heroes[0]!;
      const skills=runeSkills(h);
      for(const sk of skills){
        const rune=Object.values(RUNES2).find(r=>!placeProblem(r,sk.def,h.cls,h.skillRunes?.[sk.id]));
        if(rune)socketRune2(h,rune,sk.id,skills);
        for(const up of rewardUpgradeChoices(h,sk.id)){
          const snapshot=JSON.stringify(h),preview=upgradePreview(h,sk.id,up),clone=structuredClone(h);applySpellUpgrade(clone,sk.id,up);
          expect(preview.before).toEqual(spellOf(heroSpec(h),sk.id));expect(preview.after).toEqual(spellOf(heroSpec(clone),sk.id));expect(JSON.stringify(h)).toBe(snapshot);
          const card=spellRewardData(h,{kind:'up',spell:sk.id,up},0);expect(card.rarity).toBeUndefined();expect(card.progressTrack?.total).toBe(3);expect(card.fullDetails?.length).toBeGreaterThan(0);checks++;
        }
      }
    }
    expect(checks).toBeGreaterThan(30);
  });
  it('conserva las ofertas adicionales de las cuatro reliquias de ampliación',()=>{
    for(const [kind,ids] of [['rune',['C47','R38']],['spell',['C48','R40']]] as const){
      const cases:readonly (readonly string[])[]=[[],[ids[0]!],[ids[1]!],ids];
      for(const owned of cases){
        const run=newRun('TEST',4,[{owner:'a',name:'A',cls:'arquero',routes:['base']}],{abyss:true}),h=run.heroes[0]!;
        h.relics=[...owned];h.relicProgress={kills:0};h.runeOffers=[];
        const generate=()=>kind==='rune'?giveRuneOffer(run,h,'combat')!.runes.length:skillOffer(run,h).length;
        expect(generate()).toBe(3+owned.length);expect(generate()).toBe(3+Number(owned.includes(ids[1]!)));
      }
    }
  });
  it('muestra la fracción de área efectiva sin confundirla con 50%',()=>{
    const text=spellRewardRows(SPELLS.t_voluntad!).map(([k,v])=>`${k}: ${v}`).join(' ');
    expect(text).toContain('75% al resto del área');
    expect(text).not.toContain('50% al resto del área');
  });
});
