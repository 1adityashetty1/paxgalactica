import { useCallback, useEffect, useRef, useState } from 'react';
import { remember, step } from '../../src/ui/history.js';
import { api } from './api.js';
import { Waiting } from './components/Waiting.js';
import { CheatPanel } from './components/CheatPanel.js';
import { ansi256ToHex } from './color.js';
import { BriefingPanel } from './components/BriefingPanel.js';
import { ChannelPanel } from './components/ChannelPanel.js';
import { FactionPicker } from './components/FactionPicker.js';
import { SettingsPanel } from './components/SettingsPanel.js';
import { GalaxyMap } from './components/GalaxyMap.js';
import { OutcomeArt } from './components/OutcomeArt.js';
import { RimEventCard } from './components/RimEventCard.js';
import { rimEventTitle } from '../../src/skin/lexicon.js';
import { helpPage } from '../../src/ui/help.js';
import { commandControls, screenMode } from '../../src/ui/mode.js';
import { EpilogueStage } from './components/EpilogueStage.js';
import { PortraitStage } from './components/PortraitStage.js';
import { BattleStage } from './components/BattleStage.js';
import { BattlePanel } from './components/BattlePanel.js';
import { defaultPosition, type Deployment } from '../../src/domain/battle-rounds.js';
import { moveClass } from '../../src/ui/battlescreen.js';
import { SidePanel } from './components/SidePanel.js';
import { Splitter } from './components/Splitter.js';
import { NO_SIZES, paneStyle, readPanes, type Pane, type PaneSizes } from '../../src/ui/panes.js';
import { useGame, useStickToBottom } from './useGame.js';

/** Where the command line's history is kept in this browser. */
const HISTORY_KEY = 'paxgalactica.history';
const PANES_KEY = 'paxgalactica.panes';

export function App() {
  const game = useGame();
  /** Whether model calls can be paid for; null until asked. Asked when there is no campaign. */
  const [providerReady, setProviderReady] = useState<boolean | null>(null);
  useEffect(() => {
    if (!game.needsCampaign || providerReady !== null) return;
    void api
      .settings()
      .then((s) => setProviderReady(s.ready))
      // Unreadable settings are not a reason to block the picker; a start that
      // cannot be paid for is refused by the server and opens the screen anyway.
      .catch(() => setProviderReady(true));
  }, [game.needsCampaign, providerReady]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // What was sent before, for the up and down arrows — see `src/ui/history.ts`.
  // Per browser, in localStorage: a convenience, and a private window that
  // refuses storage still plays.
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as unknown;
      return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [recallAt, setRecallAt] = useState<number | null>(null);
  // The panes' dragged sizes — the side column's width, the map's height and
  // the briefing's — kept per browser like the history, and the stylesheet's
  // own until dragged.
  const [panes, setPanes] = useState<PaneSizes>(() => {
    try {
      return readPanes(localStorage.getItem(PANES_KEY));
    } catch {
      return { ...NO_SIZES };
    }
  });
  const savePanes = (next: PaneSizes) => {
    try {
      localStorage.setItem(PANES_KEY, JSON.stringify(next));
    } catch {
      // A private window: the sizes hold for this visit.
    }
  };
  const resize = (pane: Pane) => (px: number) => setPanes((p) => ({ ...p, [pane]: px }));
  const resetPane = (pane: Pane) => () =>
    setPanes((p) => {
      const next = { ...p, [pane]: null };
      savePanes(next);
      return next;
    });
  const keepPanes = () => setPanes((p) => (savePanes(p), p));
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const heightOf = (el: Element | null | undefined): number | null => (el ? el.getBoundingClientRect().height : null);
  // The line being written when the player went up into the history, put back
  // when they come down past the last line or press Escape.
  const writing = useRef('');
  // End turn with actions unspent asks once: the button says so, and a second
  // press within a few seconds ends the turn.
  const [confirmEnd, setConfirmEnd] = useState(false);
  useEffect(() => {
    if (!confirmEnd) return;
    const timer = setTimeout(() => setConfirmEnd(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmEnd]);
  // A panel that writes an order for the player (the System tab's fixtures)
  // puts it on the command line to be read and sent, never sends it itself:
  // declaring is the player's act, and costs an action.
  const draft = useCallback((text: string) => {
    setInput(text);
    inputRef.current?.focus();
  }, []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // A channel the player has opened in the UI but not yet spoken into. The
  // server opens it for real on the first message.
  const [draftChannel, setDraftChannel] = useState<string | null>(null);
  // A line for a channel, written by a button — see `ChannelPanel`'s `seed`.
  // Opening the channel and writing the line are one press; sending is not.
  const [channelSeed, setChannelSeed] = useState<{ factionId: string; text: string; n: number } | null>(null);
  const offer = useCallback((factionId: string, text: string) => {
    setDraftChannel(factionId);
    setChannelSeed((s) => ({ factionId, text, n: (s?.n ?? 0) + 1 }));
  }, []);
  const [cheatsOpen, setCheatsOpen] = useState(false);
  /** The player's deployment for the battle waiting, as set on the stage. A new battle starts from where classes usually stand. */
  const [deployment, setDeployment] = useState<Deployment>({});
  const battleId = game.view?.combat?.battleId ?? null;
  useEffect(() => setDeployment({}), [battleId]);
  const feedRef = useStickToBottom(game.messages.length);

  const { view, busy, say } = game;
  const channel = view?.openChannel ?? null;

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setRecallAt(null);
    setHistory((h) => {
      const next = remember(h, text);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // No storage: the history lasts as long as the tab.
      }
      return next;
    });

    if (text.startsWith(':') || text.startsWith('/')) {
      const [head, ...rest] = text.split(/\s+/);
      const typed = (head ?? '').replace(/^[:/]/, '').toLowerCase();
      // `:help-war` is `:help war`, the form the pages are named in.
      const cmd = typed.startsWith('help-') ? 'help' : typed;
      const arg = typed.startsWith('help-') ? [typed.slice(5), ...rest].join(' ') : rest.join(' ');

      switch (cmd) {
        case 'help': {
          // `view` is non-null by the time a command can be typed, but the
          // examples are grounded in real systems so degrade rather than throw.
          const page = helpPage(view?.state ?? null, arg);
          if (!page.found) say(`No help page called "${arg}". The pages are listed below.`, 'error');
          page.lines.forEach((h) => say(h, 'system'));
          return;
        }
        case 'advisor':
        case 'advise':
        case 'counsel':
          // Anything after the command is a question for the counsellor; with
          // nothing after it they say what is worrying them.
          await game.advisor(arg);
          return;
        case 'endturn':
          await game.endTurn();
          return;
        case 'cheat':
        case 'cheats':
          setCheatsOpen((open) => !open);
          return;
        case 'discard':
          await game.discard();
          return;
        case 'export':
        case 'save':
          await game.exportCampaign();
          return;
        case 'talk': {
          const target = view?.state.factions.find(
            (f) =>
              f.id !== view.state.playerFactionId &&
              (f.id === arg.toLowerCase() || f.name.toLowerCase().includes(arg.toLowerCase())),
          );
          if (!arg || !target) {
            say(
              `Who? ${view?.state.factions
                .filter((f) => f.id !== view.state.playerFactionId)
                .map((f) => f.id)
                .join(', ')}`,
              'error',
            );
            return;
          }
          setDraftChannel(target.id);
          return;
        }
        case 'endtalk':
          if (!channel) {
            setDraftChannel(null);
            say('No channel is open.', 'error');
            return;
          }
          await game.endTalk(channel);
          setDraftChannel(null);
          return;
        default:
          say(`Unknown command "${head}". :help for the list.`, 'error');
          return;
      }
    }

    await game.act(text);
  }, [input, busy, channel, game, say, view]);

  // What the screen is doing, once (`screenMode`): every early return below and
  // every control on the command line reads it.
  const mode = screenMode({
    fatal: !!game.fatal,
    settingsOpen: game.settingsOpen,
    needsCampaign: game.needsCampaign,
    providerReady,
    hasView: view !== null,
    ended: !!view?.epilogue,
    channel: view ? (view.openChannel ?? draftChannel) : null,
    busy,
    combat: (view?.combat ?? null) !== null || game.endings.length > 0,
  });

  if (mode === 'fatal') {
    return (
      <div className="fatal">
        <h1>Cannot start</h1>
        <pre>{game.fatal}</pre>
        <p>
          If this is about paying for model calls, open{' '}
          <button type="button" className="link" onClick={game.openSettings}>
            Settings
          </button>{' '}
          — or, for a Claude subscription, run <code>pnpm login</code> then <code>pnpm auth</code>.
        </p>
      </div>
    );
  }

  // Who pays comes before what to play. On a cold start the provider is asked
  // first, so a player with no key lands on the screen that takes one rather
  // than on a faction list whose every choice would be refused.
  if (mode === 'settings') {
    return (
      <SettingsPanel
        firstRun={game.needsCampaign || !view}
        onDone={(s) => {
          setProviderReady(s.ready);
          game.closeSettings();
        }}
      />
    );
  }

  if (mode === 'title' || mode === 'loading' || !view) {
    return mode === 'title' ? (
      <FactionPicker
        onStart={game.start}
        onResume={game.resume}
        onImport={game.importCampaign}
        // Only when a campaign is still loaded — on a cold start there is
        // nothing behind this screen to go back to.
        onBack={view ? () => game.rejoinCampaign() : undefined}
      />
    ) : (
      <div className="loading">Connecting to the server…</div>
    );
  }

  const player = view.state.factions.find((f) => f.id === view.state.playerFactionId);
  // The battle screen holds the stage and the top of the side panel while a
  // battle waits on the player or its ending is still up.
  const inBattle = mode === 'combat';
  const activeChannel = view.openChannel ?? draftChannel;
  const controls = commandControls(mode, { actionsLeft: view.actionPoints.left, input, confirmEnd });
  // After the ending there is nobody left to talk to: a channel opened from a
  // panel would only be refused by the server.
  const ended = mode === 'ended';
  const afterTheEnd = () => say('The campaign has ended: there is nobody left to negotiate with.', 'error');

  return (
    <div className="app" style={paneStyle(panes)}>
      <header className="topbar">
        <span className="title">PAX GALACTICA</span>
        <span className="turn">Turn {view.state.turn}</span>
        {view.sandboxEvent && (
          <span className="pill" title="Only this random event fires, every turn. Not a real campaign.">
            sandbox: {rimEventTitle(view.sandboxEvent).toLowerCase()}
          </span>
        )}
        <span style={{ color: player ? ansi256ToHex(player.displayColor) : undefined }}>
          {player?.name}
        </span>
        <span className="spacer" />
        {view.staged.length > 0 && <span className="pill">{view.staged.length} declared</span>}
        {/* The running total. Under a pasted key this is the player's money. */}
        <span
          className={`spend${view.spend.capUsd !== null && view.spend.usd >= view.spend.capUsd ? ' over' : ''}`}
          title="Spent on model calls since the server started"
        >
          ${view.spend.usd.toFixed(2)}
          {view.spend.capUsd !== null && ` / $${view.spend.capUsd.toFixed(2)}`}
        </span>
        <button type="button" className="ghost-btn" onClick={game.openSettings} title="Provider, API key and spend cap">
          Settings
        </button>
        <button
          type="button"
          className="ghost-btn"
          title="Save this campaign to disk — load it from the title screen, or: pnpm resume <file>"
          onClick={() => void game.exportCampaign()}
        >
          Save
        </button>
        <button
          type="button"
          className="ghost-btn"
          title="Back to the title screen. This campaign stays loaded until you start or load another, and the title screen offers a way back to it."
          onClick={game.leaveCampaign}
        >
          Main menu
        </button>
        <span className={game.connected ? 'dot on' : 'dot off'} title={game.connected ? 'server reachable' : 'cannot reach the server'} />
      </header>

      <main className="grid">
        <div className="left" ref={leftRef}>
          {/* While a channel is open the stage belongs to whoever is on the
              other end of it.
              `activeChannel`, which is the same signal `ChannelPanel` uses, and
              not `view.openChannel`: the server only sets that once a message
              has actually been sent, while the channel surface opens the moment
              the player clicks `talk`. Gating on the server's flag left the map
              up through the whole first exchange — the portrait arrived one
              message late, or never, if the player thought better of it. */}
          {/* The ending outranks both: there are no fleets left to move and
              nobody left to talk to, so it takes the stage outright. */}
          {view.epilogue ? (
            <EpilogueStage epilogue={view.epilogue} onLeave={game.leaveCampaign} />
          ) : inBattle ? (
            <BattleStage
              state={view.state}
              view={view.combat}
              ending={game.endings[0] ?? null}
              deployment={deployment}
              onMove={(hull, to) => setDeployment((d) => moveClass(d, hull, to, defaultPosition))}
            />
          ) : activeChannel ? (
            <PortraitStage state={view.state} factionId={activeChannel} />
          ) : (
            <GalaxyMap
              state={view.state}
              selectedId={selectedId}
              onSelect={setSelectedId}
              holding={view.effective.holding}
            />
          )}
          {!view.epilogue && (
            <Splitter
              pane="stage"
              measure={() => heightOf(leftRef.current?.firstElementChild)}
              onResize={resize('stage')}
              onDone={keepPanes}
              onReset={resetPane('stage')}
            />
          )}
          {/* The orders sit under the battle they command, not in the side
              column: below 900px that column stacks under the feed, and the
              battle read as stuck with its question off the screen. */}
          {inBattle && (
            <BattlePanel
              state={view.state}
              view={view.combat}
              ending={game.endings[0] ?? null}
              endingsLeft={game.endings.length}
              deployment={deployment}
              busy={busy}
              onOrder={(order) => void game.battle(order)}
              onResetDeployment={() => setDeployment({})}
              onMove={(hull, to) => setDeployment((d) => moveClass(d, hull, to, defaultPosition))}
              onDismiss={game.dismissEnding}
            />
          )}
          <div className="feed" ref={feedRef}>
            {game.messages.map((m) => (
              <div key={m.id}>
                {/* A beat, not a mode: the three typed non-outcomes get a
                    picture in the feed above the line that explains them,
                    while the map stays where it is. A missing file renders
                    nothing and the line alone carries it. */}
                {m.art && <OutcomeArt kind={m.art.kind} alt={m.art.alt} />}
                {m.event ? (
                  // The flavour line is written onto the message as it
                  // arrives — see the state handler in `useGame`.
                  <RimEventCard event={m.event} />
                ) : (
                  <p
                    className={`msg ${m.tone}`}
                    style={m.color !== undefined ? { color: ansi256ToHex(m.color) } : undefined}
                  >
                    {m.text}
                  </p>
                )}
              </div>
            ))}
            {busy && (
              <p className="msg busy" role="status" aria-live="polite">
                <Waiting label={busy} />
              </p>
            )}
          </div>
          {cheatsOpen && view && (
            <CheatPanel
              state={view.state}
              busy={busy !== null}
              onCheat={(c) => void game.cheat(c)}
              onClose={() => setCheatsOpen(false)}
            />
          )}
          <form
            className="commandline"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <span className="prompt">turn {view.state.turn} ▸</span>
            {/* The allowance has to be on screen next to the input, or running
                out reads as the app breaking rather than as a rule. Dots, not a
                number: two of anything is faster to read as a shape. */}
            <span
              className={`ap${view.actionPoints.left === 0 ? ' ap-spent' : ''}`}
              title={`${view.actionPoints.left} of ${view.actionPoints.perTurn} actions left this turn`}
            >
              {Array.from({ length: view.actionPoints.perTurn }, (_, i) => (
                <span key={i} className={i < view.actionPoints.left ? 'ap-dot' : 'ap-dot used'} />
              ))}
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setRecallAt(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                  const at = step(history, recallAt, e.key === 'ArrowUp' ? 'up' : 'down');
                  if (at === recallAt) return;
                  e.preventDefault();
                  if (recallAt === null) writing.current = input;
                  setRecallAt(at);
                  setInput(at === null ? writing.current : history[at]!);
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setInput(recallAt === null ? '' : writing.current);
                  setRecallAt(null);
                }
              }}
              placeholder={controls.placeholder}
              disabled={controls.inputDisabled}
              autoFocus
            />
            <button
              type="submit"
              disabled={controls.sendDisabled}
            >
              Send
            </button>
            <button
              type="button"
              className={confirmEnd ? 'endturn confirm' : 'endturn'}
              onClick={() => {
                if (view.actionPoints.left > 0 && !confirmEnd) {
                  setConfirmEnd(true);
                  return;
                }
                setConfirmEnd(false);
                void game.endTurn();
              }}
              disabled={controls.endDisabled}
              title={controls.endTitle}
            >
              {controls.endLabel}
            </button>
          </form>
        </div>

        <Splitter
          pane="side"
          measure={() => rightRef.current?.getBoundingClientRect().width ?? null}
          onResize={resize('side')}
          onDone={keepPanes}
          onReset={resetPane('side')}
        />
        <div className="right" ref={rightRef}>
          {!inBattle && activeChannel && (
            <ChannelPanel
              view={view}
              factionId={activeChannel}
              busy={busy}
              onSend={(text, strike) => void game.talk(activeChannel, text, strike)}
              seed={channelSeed?.factionId === activeChannel ? channelSeed : null}
              onClose={() => {
                if (view.openChannel === activeChannel) void game.endTalk(activeChannel);
                setDraftChannel(null);
              }}
            />
          )}
          <BriefingPanel
            briefing={view.briefing}
            staged={view.staged}
            state={view.state}
            onDiscard={(i) => void game.discard(i)}
          />
          <Splitter
            pane="briefing"
            measure={() => heightOf(rightRef.current?.querySelector('.briefing'))}
            onResize={resize('briefing')}
            onDone={keepPanes}
            onReset={resetPane('briefing')}
          />
          <SidePanel
            state={view.state}
            selectedId={selectedId}
            briefing={view.briefing}
            effective={view.effective}
            onSelect={setSelectedId}
            onTalk={ended ? afterTheEnd : setDraftChannel}
            onDraft={draft}
            onOffer={ended ? afterTheEnd : offer}
            onOrganise={game.organise}
            activeChannel={activeChannel}
          />
        </div>
      </main>
    </div>
  );
}
