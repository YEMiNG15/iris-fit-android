import { parsePersistedCart } from './cartLogic';
import {
  EMPTY_COMMERCE_SNAPSHOT,
  parseCommerceSnapshot,
  type CommerceSnapshot,
  type PersistedCommerceSnapshot,
} from './cartCommerce';

type Slot = 0 | 1;

type Storage = {
  readSlot: (slot: Slot) => Promise<string | null>;
  readLegacyCart: () => Promise<string | null>;
  writeSlot: (slot: Slot, contents: string) => Promise<void>;
};

export function createCommercePersistence(storage: Storage) {
  let revision = 0;
  let queued: CommerceSnapshot | null = null;
  let flushing: Promise<void> | null = null;
  let loading: Promise<CommerceSnapshot> | null = null;

  async function readSnapshot(): Promise<CommerceSnapshot> {
    const [first, second] = await Promise.all([storage.readSlot(0), storage.readSlot(1)]);
    let latest: PersistedCommerceSnapshot | null = null;
    for (const [slot, raw] of [first, second].entries()) {
      if (raw === null) continue;
      const snapshot = parseCommerceSnapshot(raw);
      if (snapshot && snapshot.revision % 2 === slot && (!latest || snapshot.revision > latest.revision)) {
        latest = snapshot;
      }
    }

    if (latest) {
      revision = latest.revision;
      return { items: latest.items, profileName: latest.profileName, orders: latest.orders };
    }
    if (first !== null || second !== null) throw new Error('Commerce data could not be read');

    revision = 0;
    const legacy = await storage.readLegacyCart();
    return legacy === null
      ? EMPTY_COMMERCE_SNAPSHOT
      : { ...EMPTY_COMMERCE_SNAPSHOT, items: parsePersistedCart(legacy) };
  }

  async function persist(snapshot: CommerceSnapshot) {
    // Expo deletes an overwritten destination before renaming. Alternate slots
    // so an interrupted write cannot delete the most recently committed data.
    const nextRevision = revision + 1;
    await storage.writeSlot(nextRevision % 2 === 0 ? 0 : 1, JSON.stringify({
      version: 1,
      revision: nextRevision,
      ...snapshot,
    }));
    revision = nextRevision;
  }

  async function flushCartUpdates() {
    while (queued !== null) {
      const snapshot = queued;
      queued = null;
      // Cart editing remains optimistic. A later write carries the complete
      // snapshot, and checkout itself always awaits a durable write.
      await persist(snapshot).catch(() => {});
    }
    flushing = null;
  }

  return {
    load() {
      loading ??= readSnapshot().finally(() => { loading = null; });
      return loading;
    },
    enqueueCartUpdate(snapshot: CommerceSnapshot) {
      queued = snapshot;
      if (flushing) return;
      flushing = flushCartUpdates();
    },
    async commit(snapshot: CommerceSnapshot) {
      // The provider holds the mutation lock until this write settles.
      if (flushing) await flushing;
      await persist(snapshot);
    },
  };
}
