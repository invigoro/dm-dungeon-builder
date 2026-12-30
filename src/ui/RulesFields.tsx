import { useId } from 'react';
import { LONGEST, RULES, type Dungeon, type Rules } from '../engine/dungeon';
import { RULES_NAMES, USUAL_MONEY } from '../rules/names';

/** Which rules a dungeon's for, and what money's called if they don't say. */
export type Game = Pick<Dungeon, 'rules' | 'money'>;

export function RulesFields({ game: { rules, money }, onRules, onMoney }: { game: Game; onRules(rules: Rules): void; onMoney(money: string): void }) {
  const id = useId();
  return (
    <div className="row">
      <label htmlFor={`${id}-rules`}>Rules</label>
      <select id={`${id}-rules`} value={rules} onChange={(event) => onRules(event.target.value as Rules)}>
        {RULES.map((each) => (
          <option key={each} value={each}>
            {RULES_NAMES[each]}
          </option>
        ))}
      </select>
      {rules === 'other' && (
        <span className="labelled">
          <label htmlFor={`${id}-money`}>Its money</label>
          <input id={`${id}-money`} className="money" value={money} maxLength={LONGEST.money} placeholder={USUAL_MONEY} onChange={(event) => onMoney(event.target.value)} />
        </span>
      )}
    </div>
  );
}
