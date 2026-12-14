import { useState } from 'react';
import type { BattleOrderRequest } from '../../../src/api/contract.js';
import { defaultPosition, type Deployment, type Focus, type Position, type Posture } from '../../../src/domain/battle-rounds.js';
import { hullsIn, type HullClass } from '../../../src/domain/hulls.js';
import { countUnits } from '../../../src/skin/lexicon.js';
import type { BattleReport, BattleRound, EngagementView } from '../../../src/domain/battle.js';
import { getFaction, type WorldState } from '../../../src/domain/state.js';
import { say } from '../../../src/skin/lexicon.js';
import {
  answerChoices,
  approachChoices,
  BAND_LABEL,
  bandMeaning,
  bandsOf,
  formationRows,
  endingOf,
  focusChoices,
  needHeading,
  oddsFor,
  postureChoices,
  termLabel,
  termsInOrder,
} from '../../../src/ui/battlescreen.js';
import { ansi256ToHex, NEUTRAL } from '../color.js';
import { FactionAvatar } from './FactionAvatar.js';
import { Waiting } from './Waiting.js';

/**
 * The battle's orders, in the side panel (`docs/design-2026-12-07-combat.md`
 * §6): the parley, the opening, each round's orders, the landing, and how each
 * battle ended. Every button sends one choice; the server re-runs the tick and
 * answers with the next thing it needs.
 */
export function BattlePanel({
  state,
  view,
  ending,
  endingsLeft,
  deployment,
  busy,
  onOrder,
  onResetDeployment,
  onMove,
  onDismiss,
}: {
  state: WorldState;
  view: EngagementView | null;
  ending: BattleReport | null;
  endingsLeft: number;
  deployment: Deployment;
  busy: string | null;
  onOrder: (order: BattleOrderRequest) => void;
  onResetDeployment: () => void;
  onMove: (hull: HullClass, to: Position) => void;
  onDismiss: () => void;
}) {
  if (ending) {
    const e = endingOf(ending);
    return (
      <section className={`battle-panel bp-ending bs-${e.tone}`}>
        <header>
          <span className="bp-heading">{ending.systemName}</span>
        </header>
        <h3>{e.headline}</h3>
        {e.lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
        <button type="button" className="bp-go" onClick={onDismiss} autoFocus>
          {endingsLeft > 1 || view ? 'Next battle' : 'Continue'}
        </button>
      </section>
    );
  }
  if (!view) return null;
  // Keyed on the stop, so a choice half-made at one stop never carries into the next.
  return (
    <Orders
      key={`${view.battleId}:${view.need.what}:${view.need.round}`}
      state={state}
      view={view}
      deployment={deployment}
      busy={busy}
      onOrder={onOrder}
      onResetDeployment={onResetDeployment}
      onMove={onMove}
    />
  );
}

function Orders({
  state,
  view,
  deployment,
  busy,
  onOrder,
  onResetDeployment,
  onMove,
}: {
  state: WorldState;
  view: EngagementView;
  deployment: Deployment;
  busy: string | null;
  onOrder: (order: BattleOrderRequest) => void;
  onResetDeployment: () => void;
  onMove: (hull: HullClass, to: Position) => void;
}) {
  const [posture, setPosture] = useState<Posture>('steady');
  const [focus, setFocus] = useState<Focus>('line');
  const [commit, setCommit] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  const id = view.battleId;
  const waiting = busy !== null;
  const odds = oddsFor(view);
  const committed = view.side === 'attack' ? view.committed.attack : view.committed.defend;
  const reserve = (view.side === 'attack' ? view.attackers : view.defenders).reduce(
    (n, c) => n + hullsIn(c.positions?.reserve ?? {}),
    0,
  );

  return (
    <section className="battle-panel">
      <header>
        <span className="bp-heading">{needHeading(view)}</span>
        <span className="muted">{say` · ${view.siteName}`}</span>
      </header>

      <div className="bp-odds" title="Your side's share of the fighting weight on the field, with might">
        <span className="bp-odds-bar">
          <span className="bp-odds-mine" style={{ width: `${Math.round(odds * 100)}%` }} />
        </span>
        <span className="muted">{Math.round(odds * 100)}% of the weight is yours</span>
      </div>

      {view.need.what === 'approach' && (
        <div className="bp-choices">
          <p className="bp-note">
            {say`Your {group} has arrived over ${view.siteName}, held by a power you are not at war with.`}
            {view.breaks ? ` ${view.breaks}` : ''}
          </p>
          <button type="button" className="bp-choice" disabled={waiting} onClick={() => onOrder({ battleId: id, approach: 'attack' })}>
            <strong>Attack</strong>
            <span>Open fire. This is an act of war.</span>
          </button>
          <button type="button" className="bp-choice" disabled={waiting} onClick={() => onOrder({ battleId: id, approach: 'standoff' })}>
            <strong>Stand off</strong>
            <span>{say`Hold the {presence} and fire on nobody. The {group} stays here, free to {move} on.`}</span>
          </button>
        </div>
      )}

      {view.need.what === 'parley' && <Parley state={state} view={view} disabled={waiting} onOrder={onOrder} />}
      {view.need.what === 'parley' && (
        <Formation state={state} view={view} deployment={deployment} onMove={onMove} onReset={onResetDeployment} />
      )}

      {view.need.what === 'opening' && (
        <Formation state={state} view={view} deployment={deployment} onMove={onMove} onReset={onResetDeployment} />
      )}
      {view.need.what === 'opening' && (
        <div className="bp-choices">
          {(view.side === 'attack' ? approachChoices() : answerChoices()).map((c) => (
            <button
              key={c.id}
              type="button"
              className="bp-choice"
              disabled={waiting}
              onClick={() => onOrder({ battleId: id, opening: c.id, deployment })}
            >
              <strong>{c.label}</strong>
              <span>{c.does}</span>
            </button>
          ))}
          <p className="muted bp-note">
            {view.side === 'attack'
              ? 'They choose how to meet you without seeing your choice.'
              : 'They have chosen how to come in; you will see it once you answer.'}
          </p>
        </div>
      )}

      {view.need.what === 'round' && (
        <div className="bp-orders">
          <Pick label="Posture" value={posture} choices={postureChoices()} onPick={setPosture} />
          <Pick label="Fire at" value={focus} choices={focusChoices()} onPick={setFocus} />
          <label className="bp-check">
            <input type="checkbox" checked={committed || commit} disabled={committed || reserve === 0} onChange={(e) => setCommit(e.target.checked)} />
            {committed ? 'Reserve committed' : reserve === 0 ? 'Nothing in reserve' : 'Commit the reserve: it fights from this round'}
          </label>
          {view.mayWithdraw ? (
            <label className="bp-check bp-withdraw">
              <input type="checkbox" checked={withdraw} onChange={(e) => setWithdraw(e.target.checked)} />
              Withdraw this round: the engaged lose a share getting clear, an uncommitted reserve leaves whole
            </label>
          ) : (
            <p className="muted bp-note">Your doctrine will not break off.</p>
          )}
          <button
            type="button"
            className="bp-go"
            disabled={waiting}
            onClick={() => onOrder({ battleId: id, round: { posture, focus, commit: commit && !committed && reserve > 0, withdraw: withdraw && view.mayWithdraw } })}
          >
            {withdraw ? 'Withdraw' : `Fight round ${view.need.round}`}
          </button>
        </div>
      )}

      {view.need.what === 'ground' && (
        <div className="bp-choices">
          <p className="bp-note">
            {say`${view.troops} troops aboard against a {defence} of ${view.garrison}.`}
          </p>
          {view.holdWarning && <p className="bp-note bp-warning">{view.holdWarning}</p>}
          <button type="button" className="bp-choice" disabled={waiting} onClick={() => onOrder({ battleId: id, ground: 'take' })}>
            <strong>{say`Take the {node}`}</strong>
            <span>Put every troop down. The ground is fought on its own roll.</span>
          </button>
          <button type="button" className="bp-choice" disabled={waiting} onClick={() => onOrder({ battleId: id, ground: 'hold' })}>
            <strong>Hold over it</strong>
            <span>Stay overhead and land nobody.</span>
          </button>
        </div>
      )}

      {waiting && (
        <p className="msg busy" role="status" aria-live="polite">
          <Waiting label={busy!} />
        </p>
      )}

      {view.rounds.length > 0 && <RoundLog view={view} />}
    </section>
  );
}

function Parley({
  state,
  view,
  disabled,
  onOrder,
}: {
  state: WorldState;
  view: EngagementView;
  disabled: boolean;
  onOrder: (order: BattleOrderRequest) => void;
}) {
  const speaker = view.speakerFactionId ? getFaction(state, view.speakerFactionId) : undefined;
  const colour = speaker ? ansi256ToHex(speaker.displayColor) : NEUTRAL;
  return (
    <div className="bp-parley">
      <div className="bp-speaker" style={{ color: colour }}>
        {speaker && <FactionAvatar faction={speaker} size={34} />}
        <span>{view.speaker ?? speaker?.name ?? 'The other side'}</span>
      </div>
      {view.speech && <blockquote style={{ borderLeftColor: colour }}>{view.speech}</blockquote>}
      <div className="bp-terms">
        {termsInOrder(view.terms).map((t) => (
          <button
            key={t.term}
            type="button"
            className={`bp-term${t.term === 'fight' ? ' bp-fight' : ''}`}
            disabled={disabled || !t.open}
            title={t.open ? undefined : t.why}
            onClick={() =>
              onOrder({ battleId: view.battleId, parley: t.term === 'pay' ? { term: 'pay', pay: t.price } : { term: t.term } })
            }
          >
            {termLabel(t.term, t.price)}
            {!t.open && t.why && <span className="bp-why">{t.why}</span>}
            {t.open && t.costs && <span className="bp-why">your people will object: {t.costs}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Where each of the player's classes stands, set by a chip per band, with what
 * each band does written out: the stage's click-to-cycle is quick, this is
 * where the choice is explained. Shown from the parley; sent with the opening.
 */
function Formation({
  state,
  view,
  deployment,
  onMove,
  onReset,
}: {
  state: WorldState;
  view: EngagementView;
  deployment: Deployment;
  onMove: (hull: HullClass, to: Position) => void;
  onReset: () => void;
}) {
  const rows = formationRows(view, state.playerFactionId, deployment, defaultPosition);
  const bands = bandsOf(view.side);
  if (rows.length === 0) return null;
  return (
    <div className="bp-formation">
      <span className="bp-pick-label">Formation</span>
      <p className="muted bp-note">
        {view.need.what === 'opening'
          ? 'Where each class stands is sent with your opening.'
          : 'Set it now or at the opening; it is sent with your opening.'}{' '}
        You can also click a class on the stage to move it along.
      </p>
      {rows.map((r) => (
        <div key={r.unit} className="bp-formation-row">
          <span className="bp-formation-class">{countUnits(r.unit, r.count)}</span>
          <div className="bp-pick-row">
            {bands.map((b) => (
              <button
                key={b}
                type="button"
                className={b === r.at ? 'chip on' : 'chip'}
                title={bandMeaning(b)}
                onClick={() => onMove(r.unit, b)}
              >
                {BAND_LABEL[b]}
                {b === r.usual ? '*' : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      <dl className="bp-bands">
        {bands.map((b) => (
          <div key={b}>
            <dt>{BAND_LABEL[b]}</dt>
            <dd>{bandMeaning(b)}</dd>
          </div>
        ))}
      </dl>
      <p className="muted bp-note">
        * where the class usually stands.{' '}
        {Object.keys(deployment).length > 0 && (
          <button type="button" className="link" onClick={onReset}>
            Put every class back
          </button>
        )}
      </p>
    </div>
  );
}

function Pick<T extends string>({
  label,
  value,
  choices,
  onPick,
}: {
  label: string;
  value: T;
  choices: { id: T; label: string; does: string }[];
  onPick: (v: T) => void;
}) {
  return (
    <div className="bp-pick">
      <span className="bp-pick-label">{label}</span>
      <div className="bp-pick-row">
        {choices.map((c) => (
          <button key={c.id} type="button" className={c.id === value ? 'chip on' : 'chip'} title={c.does} onClick={() => onPick(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <span className="muted bp-note">{choices.find((c) => c.id === value)?.does}</span>
    </div>
  );
}

/** The rounds fought so far: the roll, what each side lost, and what happened. */
function RoundLog({ view }: { view: EngagementView }) {
  const lost = (cs: BattleRound['attackers']) => cs.reduce((n, c) => n + Math.max(0, c.before - c.after), 0);
  const mine = (r: BattleRound) => (view.side === 'attack' ? lost(r.attackers) : lost(r.defenders));
  const theirs = (r: BattleRound) => (view.side === 'attack' ? lost(r.defenders) : lost(r.attackers));
  return (
    <div className="bp-log">
      <span className="bp-pick-label">So far</span>
      {view.rounds.map((r, i) => (
        <p key={i}>
          <strong>{r.round !== undefined ? `Round ${r.round}` : r.phase === 'strike' ? say`The {volley}` : 'Before the rounds'}</strong>
          {r.roll !== undefined && <span className="muted"> · d20 {r.roll}</span>}
          {say` · you lost ${mine(r)}, they lost ${theirs(r)}`}
          {r.note && <span className="muted"> — {r.note}</span>}
        </p>
      ))}
    </div>
  );
}
