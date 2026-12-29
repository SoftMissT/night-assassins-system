// Pure logic for the GM error log: no Foundry or browser globals.
const SYSTEM_PATH = 'systems/night-assassins/';
export function isSystemError(stack, fromWrapper) {
    return Boolean(fromWrapper) || String(stack ?? '').includes(SYSTEM_PATH);
}
export function fingerprint(message, stack) {
    const frame =
        String(stack ?? '')
            .split('\n')
            .map((line) => line.trim())
            .find((line) => line.startsWith('at ')) ?? '';
    // Drop the cache-busting query and the trailing line:column.
    const normalized = frame.replace(/\?v=[^:)\s]*/g, '').replace(/:\d+:\d+(\)?)$/, '$1');
    return `${message}|${normalized}`;
}
export function buildEntry({ error, context, user, versions, now }) {
    const message = error?.message ?? String(error);
    const stack = error?.stack ?? '';
    const stamp = new Date(now).toISOString();
    return {
        fp: fingerprint(message, stack),
        message,
        stack,
        context,
        user,
        versions,
        first: stamp,
        last: stamp,
        count: 1,
    };
}
export function mergeEntry(entries, entry, max = 500) {
    const known = entries.some((item) => item.fp === entry.fp);
    const merged = known
        ? entries.map((item) =>
              item.fp === entry.fp
                  ? {
                        ...item,
                        count: item.count + entry.count,
                        last: entry.last,
                    }
                  : item
          )
        : [...entries, entry];
    return merged.slice(-max);
}
export function dayKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}
export function enqueue(queue, entry, max = 100) {
    return [...queue, entry].slice(-max);
}
export function drain(queue) {
    return {
        batch: [...queue],
        rest: [],
    };
}
