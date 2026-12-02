import { File, Paths } from 'expo-file-system';

import { createCommercePersistence } from './cartPersistence';

const LEGACY_CART_FILE = 'irisfit-cart.json';
const COMMERCE_FILES = ['irisfit-commerce-0.json', 'irisfit-commerce-1.json'] as const;

async function readFile(name: string): Promise<string | null> {
  const file = new File(Paths.document, name);
  return file.exists ? file.text() : null;
}

export function createCartStorage() {
  return createCommercePersistence({
    readSlot: slot => readFile(COMMERCE_FILES[slot]),
    readLegacyCart: () => readFile(LEGACY_CART_FILE),
    async writeSlot(slot, contents) {
      const name = COMMERCE_FILES[slot];
      const temporary = new File(Paths.document, `${name}.tmp`);
      const target = new File(Paths.document, name);
      try {
        await temporary.write(contents);
        await temporary.move(target, { overwrite: true });
      } catch (error) {
        // A move can report a cleanup failure after the copy succeeded.
        // Treat it as committed only if the complete intended payload is present.
        if (await readFile(name).catch(() => null) !== contents) throw error;
      } finally {
        try {
          // The source File changes its URI after a successful move.
          const leftover = new File(Paths.document, `${name}.tmp`);
          if (leftover.exists) await leftover.delete();
        } catch {
          // Uncommitted temporary files are never read as snapshots.
        }
      }
    },
  });
}
