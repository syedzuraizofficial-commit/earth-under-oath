// Versioned, failure-safe save system.
//
// Goals:
//  1. The game must NEVER crash because storage is missing, full, blocked or corrupt.
//  2. The save format has a version number so future updates can upgrade old saves.
//  3. We never silently destroy a save we could not understand (it is backed up first).

export const SAVE_KEY = 'earth-under-oath:save';
export const BACKUP_KEY = 'earth-under-oath:save-backup';
export const CURRENT_VERSION = 1;

/** The smallest piece of the browser's localStorage that we use. Easy to fake in tests. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveData {
  settings: { muted: boolean };
  progress: { hasStarted: boolean };
}

export type LoadStatus =
  | 'ok' // a valid save was loaded
  | 'empty' // nothing saved yet (first visit)
  | 'corrupt' // data existed but was unreadable; backed up, defaults used
  | 'newer-version' // save came from a newer game version; backed up, defaults used
  | 'unavailable'; // browser storage not usable; running in memory only

export function defaultSave(): SaveData {
  return { settings: { muted: false }, progress: { hasStarted: false } };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Turn unknown data into a safe SaveData. Bad or missing fields fall back to defaults. */
export function sanitize(raw: unknown): SaveData {
  const out = defaultSave();
  if (!isRecord(raw)) return out;
  const { settings, progress } = raw;
  if (isRecord(settings) && typeof settings['muted'] === 'boolean') {
    out.settings.muted = settings['muted'];
  }
  if (isRecord(progress) && typeof progress['hasStarted'] === 'boolean') {
    out.progress.hasStarted = progress['hasStarted'];
  }
  return out;
}

/** Upgrade data saved by an older version. Only version 1 exists so far. */
function migrate(version: number, data: unknown): unknown {
  // Future example: if (version === 1) { data = upgradeV1toV2(data); version = 2; }
  void version;
  return data;
}

/** Returns real localStorage if it works, otherwise null (private mode, blocked, etc). */
export function getBrowserStorage(): StorageLike | null {
  try {
    const s = window.localStorage;
    const probe = '__eou_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export class SaveStore {
  private data: SaveData = defaultSave();
  private persistent: boolean;

  constructor(
    private readonly storage: StorageLike | null,
    private readonly key: string = SAVE_KEY,
    private readonly backupKey: string = BACKUP_KEY,
  ) {
    this.persistent = storage !== null;
  }

  /** True if progress is really being written to browser storage. */
  isPersistent(): boolean {
    return this.persistent;
  }

  /** A copy of the current data (so callers cannot change it by accident). */
  get(): SaveData {
    return structuredClone(this.data);
  }

  load(): LoadStatus {
    this.data = defaultSave();
    if (!this.storage) return 'unavailable';

    let raw: string | null;
    try {
      raw = this.storage.getItem(this.key);
    } catch {
      this.persistent = false;
      return 'unavailable';
    }
    if (raw === null) return 'empty';

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.backup(raw);
      return 'corrupt';
    }

    if (!isRecord(parsed) || !Number.isInteger(parsed['version'])) {
      this.backup(raw);
      return 'corrupt';
    }
    const version = parsed['version'] as number;
    if (version > CURRENT_VERSION) {
      this.backup(raw);
      return 'newer-version';
    }
    if (version < 1) {
      this.backup(raw);
      return 'corrupt';
    }

    this.data = sanitize(migrate(version, parsed['data']));
    return 'ok';
  }

  /** Change the data using a function, then try to save. Returns true if it was saved to storage. */
  update(change: (draft: SaveData) => void): boolean {
    const draft = this.get();
    change(draft);
    this.data = sanitize(draft);
    return this.write();
  }

  /** Forget everything (used by a future "reset progress" button). */
  reset(): boolean {
    this.data = defaultSave();
    return this.write();
  }

  private write(): boolean {
    if (!this.storage) return false;
    try {
      const envelope = { version: CURRENT_VERSION, savedAt: new Date().toISOString(), data: this.data };
      this.storage.setItem(this.key, JSON.stringify(envelope));
      this.persistent = true;
      return true;
    } catch {
      // Storage full or blocked: keep playing from memory.
      this.persistent = false;
      return false;
    }
  }

  private backup(raw: string): void {
    try {
      this.storage?.setItem(this.backupKey, raw);
    } catch {
      // Backup is best-effort only.
    }
  }
}
