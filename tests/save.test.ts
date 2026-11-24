import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  CURRENT_VERSION,
  SAVE_KEY,
  SaveStore,
  defaultSave,
  sanitize,
  type StorageLike,
} from '../src/core/save';

class FakeStorage implements StorageLike {
  items = new Map<string, string>();
  getItem(k: string) { return this.items.get(k) ?? null; }
  setItem(k: string, v: string) { this.items.set(k, v); }
  removeItem(k: string) { this.items.delete(k); }
}

const throwing = (): StorageLike => ({
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('quota'); },
  removeItem() { throw new Error('blocked'); },
});

describe('SaveStore', () => {
  it('reports empty on first visit and uses defaults', () => {
    const store = new SaveStore(new FakeStorage());
    expect(store.load()).toBe('empty');
    expect(store.get()).toEqual(defaultSave());
  });

  it('saves and loads back the same data', () => {
    const storage = new FakeStorage();
    const a = new SaveStore(storage);
    a.load();
    expect(a.update((d) => { d.progress.hasStarted = true; d.settings.muted = true; })).toBe(true);

    const b = new SaveStore(storage);
    expect(b.load()).toBe('ok');
    expect(b.get().progress.hasStarted).toBe(true);
    expect(b.get().settings.muted).toBe(true);
  });

  it('writes a versioned envelope', () => {
    const storage = new FakeStorage();
    const s = new SaveStore(storage);
    s.update(() => {});
    const parsed = JSON.parse(storage.getItem(SAVE_KEY)!);
    expect(parsed.version).toBe(CURRENT_VERSION);
    expect(typeof parsed.savedAt).toBe('string');
  });

  it('survives corrupt JSON, backs it up, and does not throw', () => {
    const storage = new FakeStorage();
    storage.setItem(SAVE_KEY, '{not json');
    const s = new SaveStore(storage);
    expect(s.load()).toBe('corrupt');
    expect(s.get()).toEqual(defaultSave());
    expect(storage.getItem(BACKUP_KEY)).toBe('{not json');
  });

  it('treats a missing or invalid version as corrupt', () => {
    for (const bad of ['{"data":{}}', '{"version":"1"}', '{"version":0}', '[]', '5']) {
      const storage = new FakeStorage();
      storage.setItem(SAVE_KEY, bad);
      expect(new SaveStore(storage).load()).toBe('corrupt');
    }
  });

  it('backs up and ignores a save from a newer version', () => {
    const storage = new FakeStorage();
    const raw = JSON.stringify({ version: CURRENT_VERSION + 1, data: { x: 1 } });
    storage.setItem(SAVE_KEY, raw);
    const s = new SaveStore(storage);
    expect(s.load()).toBe('newer-version');
    expect(storage.getItem(BACKUP_KEY)).toBe(raw);
  });

  it('works in memory when storage is null', () => {
    const s = new SaveStore(null);
    expect(s.load()).toBe('unavailable');
    expect(s.isPersistent()).toBe(false);
    expect(s.update((d) => { d.progress.hasStarted = true; })).toBe(false);
    expect(s.get().progress.hasStarted).toBe(true); // still remembered while the page is open
  });

  it('works in memory when storage throws on every call', () => {
    const s = new SaveStore(throwing());
    expect(() => s.load()).not.toThrow();
    expect(s.isPersistent()).toBe(false);
    expect(() => s.update((d) => { d.settings.muted = true; })).not.toThrow();
    expect(s.get().settings.muted).toBe(true);
  });

  it('keeps playing if a write fails after a successful load', () => {
    const storage = new FakeStorage();
    const s = new SaveStore(storage);
    s.load();
    storage.setItem = () => { throw new Error('quota'); };
    expect(s.update((d) => { d.progress.hasStarted = true; })).toBe(false);
    expect(s.isPersistent()).toBe(false);
    expect(s.get().progress.hasStarted).toBe(true);
  });

  it('get() returns a copy that cannot change the store', () => {
    const s = new SaveStore(null);
    s.get().progress.hasStarted = true;
    expect(s.get().progress.hasStarted).toBe(false);
  });

  it('reset() returns to defaults', () => {
    const storage = new FakeStorage();
    const s = new SaveStore(storage);
    s.update((d) => { d.progress.hasStarted = true; });
    s.reset();
    expect(new SaveStore(storage).load()).toBe('ok');
    expect(s.get()).toEqual(defaultSave());
  });
});

describe('sanitize', () => {
  it('replaces wrong types with defaults', () => {
    expect(sanitize({ settings: { muted: 'yes' }, progress: 7 })).toEqual(defaultSave());
    expect(sanitize(null)).toEqual(defaultSave());
    expect(sanitize('hello')).toEqual(defaultSave());
  });

  it('keeps valid fields and drops unknown ones', () => {
    const out = sanitize({ settings: { muted: true, junk: 1 }, progress: { hasStarted: true }, extra: 1 });
    expect(out).toEqual({ settings: { muted: true }, progress: { hasStarted: true } });
  });
});
