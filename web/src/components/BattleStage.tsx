import type { Approach, Deployment, Position, Positions } from '../../../src/domain/battle-rounds.js';
import { defaultPosition } from '../../../src/domain/battle-rounds.js';
import type { BattleReport, EngagementContingent, EngagementView } from '../../../src/domain/battle.js';
import type { HullClass } from '../../../src/domain/hulls.js';
import { getFaction, type WorldState } from '../../../src/domain/state.js';
import { countUnits, say } from '../../../src/skin/lexicon.js';
import {
  battleSteps,
  needHeading,
  answerLabel,
  approachLabel,
  BAND_LABEL,
  bandMeaning,
  bandsOf,
  classesIn,
  endingOf,
  nextBand,
  positionsOf,
} from '../../../src/ui/battlescreen.js';
import { ansi256ToHex, NEUTRAL } from '../color.js';
import { GarrisonIcon } from './BattleIcons.js';
import { UnitSprite } from './UnitSprite.js';
import { WorldSprite } from './WorldSprite.js';

/**
 * The battle, where the map was (`docs/design-2026-12-07-combat.md` §6).
 *
 * The attack on the left, the defence on the right with the world behind it,
 * and each side drawn in its bands — van nearest the enemy, reserve furthest.
 * While the player is drawing up, each class of theirs is a button that moves
 * it to the next band. The approach is drawn between the two sides once both
 * openings are revealed.
 */
export function BattleStage({
  state,
  view,
  ending,
  deployment,
  onMove,
}: {
  state: WorldState;
  view: EngagementView | null;
  ending: BattleReport | null;
  deployment: Deployment;
  onMove: (hull: HullClass, to: Position) => void;
}) {
  if (ending) return <EndingStage state={state} report={ending} />;
  if (!view) return null;

  const drawingUp = view.need.what === 'opening' || view.need.what === 'parley' || view.need.what === 'approach';
  const editable = view.need.what === 'opening' || view.need.what === 'parley';
  const site = state.systems.find((s) => s.id === view.siteId);
  const holder = view.holder ? getFaction(state, view.holder) : undefined;

  const side = (which: 'attack' | 'defend') => {
    const mine = which === view.side;
    const contingents = which === 'attack' ? view.attackers : view.defenders;
    // Before the fight the player's own deployment is drawn as they set it;
    // the other side as it usually stands, since its choices are not seen.
    const wing = which === 'attack' && (mine || view.approach === 'flank');
    const placed = contingents.map((c) => ({
      c,
      at: positionsOf(c, mine && drawingUp ? deployment : undefined, wing),
    }));
    const bands = bandsOf(which);
    const ordered = which === 'attack' ? [...bands].reverse() : bands;
    return (
      <div className={`bs-side bs-${which}${mine ? ' bs-mine' : ''}`}>
        <div className="bs-side-head">
          {which === 'attack' ? 'Attack' : 'Defence'}
          {mine ? ' · yours' : ''}
          <span className="muted"> · might {(which === 'attack' ? view.attackMod : view.defendMod) >= 0 ? '+' : ''}
            {which === 'attack' ? view.attackMod : view.defendMod}</span>
        </div>
        <div className="bs-bands">
          {ordered.map((band) => (
            <Band
              key={band}
              band={band}
              state={state}
              placed={placed}
              editable={editable && mine}
              side={which}
              onMove={onMove}
              reserveIn={which === 'attack' ? view.committed.attack : view.committed.defend}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="battle-stage" style={{ borderLeftColor: holder ? ansi256ToHex(holder.displayColor) : NEUTRAL }}>
      <div className="bs-plate">
        <span className="bs-title">{say`Battle over ${view.siteName}`}</span>
        <span className="muted">
          {' '}· you {view.side === 'attack' ? 'attack' : 'defend'}
          {view.need.what === 'round' ? ` · round ${view.need.round} of ${view.maxRounds}` : ''}
        </span>
      </div>
      <div className="bs-steps" aria-label="Where the battle is">
        {battleSteps(view).map((st, i) => (
          <span key={st.label} className={`bs-step bs-step-${st.state}`}>
            {i > 0 && <span className="bs-step-sep">›</span>}
            {st.label}
          </span>
        ))}
        <span className="bs-stop">{needHeading(view)}</span>
      </div>
      <div className="bs-field">
        {side('attack')}
        <ApproachMark approach={view.approach} answer={view.answer ? answerLabel(view.answer) : null} />
        {side('defend')}
        <div className="bs-site" title={say`The {node} and its {defence}`}>
          {site && <WorldSprite type={site.worldType} size={72} />}
          <span className="bs-site-name" style={{ color: holder ? ansi256ToHex(holder.displayColor) : NEUTRAL }}>
            {view.siteName}
          </span>
          <span className="ob-strength" title={say`{Defence}: ${view.garrison} of ${view.garrisonMax}`}>
            <GarrisonIcon />
            <span className="ob-count">×{view.garrison}</span>
          </span>
          {view.troops > 0 && <span className="muted">{view.troops} troops aboard</span>}
        </div>
      </div>
      {editable && (
        <p className="bs-hint">
          Click a class of yours to move it to the next band, or set each in Formation in the battle panel.
        </p>
      )}
      {view.need.what === 'approach' && (
        <p className="bs-hint">If you attack, you set where each class stands after the parley, before the opening.</p>
      )}
    </div>
  );
}

function Band({
  band,
  state,
  placed,
  editable,
  side,
  onMove,
  reserveIn,
}: {
  band: Position;
  state: WorldState;
  placed: { c: EngagementContingent; at: Positions }[];
  editable: boolean;
  side: 'attack' | 'defend';
  onMove: (hull: HullClass, to: Position) => void;
  reserveIn: boolean;
}) {
  const rows = placed.filter(({ at }) => classesIn(at[band]).length > 0);
  const label = band === 'reserve' && reserveIn ? `${BAND_LABEL.reserve} · committed` : BAND_LABEL[band];
  return (
    <div className={`bs-band bs-band-${band}`} title={bandMeaning(band)}>
      <span className="bs-band-label">{label}</span>
      {rows.length === 0 && <span className="bs-empty">—</span>}
      {rows.map(({ c, at }) => {
        const colour = ansi256ToHex(getFaction(state, c.factionId)?.displayColor ?? 0) || NEUTRAL;
        const facing = side === 'attack' ? 'right' : 'left';
        return (
          <div key={c.factionId} className="bs-contingent" style={{ color: colour }}>
            {editable ? (
              classesIn(at[band]).map((hull) => (
                <button
                  key={hull}
                  type="button"
                  className="bs-class"
                  title={`${countUnits(hull, at[band][hull] ?? 0)} — click to move to ${BAND_LABEL[nextBand(band, side)].toLowerCase()}${
                    band === defaultPosition(hull) ? '' : ' (usually ' + BAND_LABEL[defaultPosition(hull)].toLowerCase() + ')'
                  }`}
                  onClick={() => onMove(hull, nextBand(band, side))}
                >
                  <UnitSprite kind={hull} colour={colour} count={at[band][hull] ?? 0} facing={facing} />
                  <span className="ob-count">×{at[band][hull]}</span>
                </button>
              ))
            ) : (
              classesIn(at[band]).map((hull) => (
                <span key={hull} className="bs-class bs-class-fixed" title={countUnits(hull, at[band][hull] ?? 0)}>
                  <UnitSprite kind={hull} colour={colour} count={at[band][hull] ?? 0} facing={facing} />
                  <span className="ob-count">×{at[band][hull]}</span>
                </span>
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The approach between the lines: straight, round the end, or held at range. Blank until revealed. */
function ApproachMark({ approach, answer }: { approach: Approach | null; answer: string | null }) {
  return (
    <div className="bs-approach">
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        {approach === 'direct' && <path d="M6 32 H54 M46 24 L56 32 L46 40" className="bs-arrow" />}
        {approach === 'flank' && <path d="M6 44 C 24 62, 46 58, 56 34 M48 36 L56 32 L58 42" className="bs-arrow" />}
        {approach === 'standoff' && (
          <>
            <path d="M6 32 H34 M28 26 L36 32 L28 38" className="bs-arrow" />
            <path d="M46 12 V52" className="bs-arrow bs-range" />
          </>
        )}
        {approach === null && <text x="32" y="38" textAnchor="middle" className="bs-unknown">?</text>}
      </svg>
      <span>{approach ? approachLabel(approach) : 'not yet chosen'}</span>
      {answer && <span className="muted">met by {answer.toLowerCase()}</span>}
    </div>
  );
}

/** A settled battle: how it ended, over the stage, until the player moves on. */
function EndingStage({ state, report }: { state: WorldState; report: BattleReport }) {
  const ending = endingOf(report);
  const site = state.systems.find((s) => s.id === report.systemId);
  const holder = report.holderAfter ? getFaction(state, report.holderAfter) : undefined;
  return (
    <div className={`battle-stage bs-ending bs-${ending.tone}`}>
      <div className="bs-ending-body">
        {site && <WorldSprite type={site.worldType} size={96} />}
        <div>
          <span className="bs-title">{report.systemName}</span>
          <h2 className="bs-headline">{ending.headline}</h2>
          {ending.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <p className="muted">
            Held by{' '}
            <span style={{ color: holder ? ansi256ToHex(holder.displayColor) : NEUTRAL }}>{holder?.name ?? 'nobody'}</span>
            {say` · {defence} ${report.garrisonAfter}`}
          </p>
        </div>
      </div>
    </div>
  );
}
