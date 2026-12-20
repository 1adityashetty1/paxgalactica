import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { isCampaignName } from './names.js';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { EpilogueViewSchema } from './epilogue.js';
import { JournalVersionSchema } from './journal.js';
import { configDir } from '../model/settings.js';
import type { SaveSummary } from '../api/contract.js';

/**
 * Campaign persistence, behind an interface.
 *
 * The engine used to call `node:fs` directly, which tied it to a process with a
 * filesystem and a fixed layout. A server wants the same engine with different
 * storage (and tests want none at all), so persistence is now injected.
 *
 * Deliberately async throughout. A synchronous variant existed only for the Ink
 * TUI, which is being retired; carrying a sync/async duality forever to serve a
 * frontend that is about to be deleted would be permanent complexity bought for
 * nothing.
 */

const ChatMessageSchema = z.object({
  /**
   * `record` is not a voice. It is the engine writing down what became of the
   * conversation — used when an accord was refused, so the transcript replayed
   * into a persona says so rather than reading as an agreement that stands.
   */
  speaker: z.enum(['player', 'faction', 'record']),
  text: z.string(),
});

export const SaveFileSchema = z.object({
  version: z.literal(1),
  journal: z.object({
    // Every version loads, and each replays under the rule that was in force
    // when it was written — see `replay`. v1 predates `form_treaty` requiring
    // the `extraction` source; v1 and v2 both predate batches being atomic, and
    // recorded batches that really did apply in part; v1-v3 predate an
    // overbuy's surplus being cut out of the batch's own gain.
    // Restating the union here is what made bumping the journal version break
    // every save that already existed; there is one definition now.
    version: JournalVersionSchema,
    entries: z.array(z.unknown()),
  }),
  /**
   * Diplomatic transcripts, per faction. Kept beside the journal rather than
   * inside world state: they are conversation history, not world facts, and
   * only the extraction pass turns them into ops.
   */
  transcripts: z.record(z.string(), z.array(z.array(ChatMessageSchema))),
  /**
   * The ending, once a campaign has one. Optional, so every save written
   * before endings existed still loads — and an unfinished campaign simply has
   * none.
   */
  epilogue: EpilogueViewSchema.optional(),
});
export type SaveFile = z.infer<typeof SaveFileSchema>;


/** A save's summary, read loosely: a save too old or odd to read still lists, by name. */
/**
 * A session snapshot written to the same directory (the playtest harness does)
 * carries its save one level down; anything else is the save itself.
 */
function unwrapSave(data: unknown): unknown {
  const outer = data as { journal?: unknown; campaign?: { save?: unknown } } | null;
  return outer?.journal === undefined && outer?.campaign?.save ? outer.campaign.save : data;
}

export function summarise(name: string, data: unknown, savedAt: string | null): SaveSummary {
  type Shape = { journal?: { entries?: unknown[] }; epilogue?: unknown };
  const save = unwrapSave(data) as Shape | null;
  const entries = (save?.journal?.entries ?? []) as { kind?: string; playerFactionId?: string; maxTurns?: number }[];
  const seed = entries.find((e) => e?.kind === 'seed');
  const turn = entries.filter((e) => e?.kind === 'tick').length;
  const maxTurns = seed?.maxTurns ?? null;
  return {
    name,
    playerFactionId: seed?.playerFactionId ?? null,
    turn,
    maxTurns,
    savedAt,
    finished: save?.epilogue !== undefined || (maxTurns !== null && turn >= maxTurns),
  };
}

export interface CampaignStore {
  load(name: string): Promise<SaveFile | null>;
  save(name: string, data: SaveFile): Promise<void>;
  list(): Promise<string[]>;
  exists(name: string): Promise<boolean>;
  /** Every save with what the title screen shows of it, newest first. */
  describe(): Promise<SaveSummary[]>;
  /** Delete a save, and its trace with it. False when there was none. */
  remove(name: string): Promise<boolean>;
  /**
   * Where this campaign's performance trace is appended, or nothing to record
   * none. Optional, so a store that has no disk — the in-memory one the suite
   * uses — simply never writes a trace. Lives on the store rather than beside
   * `SAVE_DIR` so that wherever saves move to, the trace moves with them.
   * See `src/model/telemetry.ts`.
   */
  tracePath?(name: string): string;
}

const HERE = dirname(fileURLToPath(import.meta.url));
/** The checkout or installed package this module is running from. */
const PACKAGE_ROOT = join(HERE, '..', '..');

/**
 * Where campaigns live (docs/architecture.md A.7).
 *
 * - **`PAXGALACTICA_SAVE_DIR`**, when set, wins — for a second set of saves, or
 *   a test that wants a real disk.
 * - **A clone keeps `saves/` in the repo**, the layout every campaign, trace
 *   and doc reference to date assumes. A clone is recognised by its `.git`.
 * - **Anything else uses `~/.paxgalactica/saves`** (or `$PAXGALACTICA_HOME/saves`).
 *   An installed package's directory may be read-only, and is replaced on
 *   every upgrade, which is no place for a player's campaigns.
 *
 * The clone and an installed copy deliberately do NOT share a directory by
 * luck. Moving a campaign between them is what an exported archive and
 * `paxgalactica resume <file>` are for — the same answer as moving one between
 * machines.
 */
export function resolveSaveDir(env: NodeJS.ProcessEnv = process.env, root: string = PACKAGE_ROOT): string {
  const explicit = env.PAXGALACTICA_SAVE_DIR?.trim();
  if (explicit) return explicit;
  if (existsSync(join(root, '.git'))) return join(root, 'saves');
  return join(configDir(env), 'saves');
}

export const SAVE_DIR = resolveSaveDir();

/** Saves to `<SAVE_DIR>/<name>.json`, the layout campaigns already use on disk. */
export class FileCampaignStore implements CampaignStore {
  constructor(private readonly dir: string = SAVE_DIR) {}

  private path(name: string): string {
    // Guard against a name escaping the save directory. Nothing untrusted
    // reaches this today, but a server route is one step away from doing so.
    if (!isCampaignName(name)) {
      throw new Error(`Invalid campaign name "${name}". Use letters, digits, dot, dash and underscore, not starting with a dot.`);
    }
    return join(this.dir, `${name}.json`);
  }

  async load(name: string): Promise<SaveFile | null> {
    try {
      const raw = await readFile(this.path(name), 'utf8');
      return SaveFileSchema.parse(unwrapSave(JSON.parse(raw)));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  async save(name: string, data: SaveFile): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(this.path(name), JSON.stringify(data, null, 2), 'utf8');
  }

  async list(): Promise<string[]> {
    try {
      const files = await readdir(this.dir);
      // A dotfile beside the saves (the bug-hunt baseline) is not a campaign.
      return files.filter((f) => f.endsWith('.json') && !f.startsWith('.')).map((f) => f.slice(0, -5)).sort();
    } catch {
      return [];
    }
  }

  async exists(name: string): Promise<boolean> {
    return existsSync(this.path(name));
  }

  async describe(): Promise<SaveSummary[]> {
    const names = await this.list();
    const out = await Promise.all(
      names.map(async (name) => {
        try {
          const file = this.path(name);
          const [raw, info] = await Promise.all([readFile(file, 'utf8'), stat(file)]);
          return summarise(name, JSON.parse(raw), info.mtime.toISOString());
        } catch {
          return summarise(name, null, null);
        }
      }),
    );
    return newestFirst(out);
  }

  async remove(name: string): Promise<boolean> {
    const file = this.path(name);
    if (!existsSync(file)) return false;
    await rm(file);
    await rm(this.tracePath(name), { force: true });
    return true;
  }

  /**
   * `saves/<name>.trace.jsonl`, beside the save it describes. `list()` keeps
   * to `.json`, so a trace is never mistaken for a campaign.
   */
  tracePath(name: string): string {
    return this.path(name).replace(/\.json$/, '.trace.jsonl');
  }
}

/** In-memory store, so tests never touch the disk. */
export class MemoryCampaignStore implements CampaignStore {
  private readonly saves = new Map<string, SaveFile>();

  async load(name: string): Promise<SaveFile | null> {
    const found = this.saves.get(name);
    // Round-trip through JSON so callers cannot mutate stored state by
    // holding on to the object they saved — the same hazard a real file
    // does not have.
    return found ? (JSON.parse(JSON.stringify(found)) as SaveFile) : null;
  }

  async save(name: string, data: SaveFile): Promise<void> {
    this.saves.set(name, JSON.parse(JSON.stringify(data)) as SaveFile);
    this.written.set(name, new Date().toISOString());
  }

  async list(): Promise<string[]> {
    return [...this.saves.keys()].sort();
  }

  async exists(name: string): Promise<boolean> {
    return this.saves.has(name);
  }

  private readonly written = new Map<string, string>();

  async describe(): Promise<SaveSummary[]> {
    return newestFirst([...this.saves].map(([name, data]) => summarise(name, data, this.written.get(name) ?? null)));
  }

  async remove(name: string): Promise<boolean> {
    this.written.delete(name);
    return this.saves.delete(name);
  }
}

/** Newest first; a save with no time after every one with a time, then by name. */
function newestFirst(saves: SaveSummary[]): SaveSummary[] {
  return saves.sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? '') || a.name.localeCompare(b.name));
}
