// Foundry glue for the error log: capture, debounce, GM-only Journal writes, socket relay.
import { buildEntry, dayKey, isSystemError, mergeEntry } from '../core/error-log-core.mjs';
import { SYSTEM_ID } from './rolls.mjs';
const CHANNEL = 'system.night-assassins';
const QUEUE_KEY = 'na-error-queue';
const QUEUE_MAX = 100;
const EARLY_MAX = 100;
const FLUSH_MS = 2000;
const JOURNAL_NAME = 'Registro de Erros';
const SETTING = 'errorLog.enabled';
let installed = false;
let ready = false;
let early = []; // raw reports received before `ready`
let buffer = []; // built entries waiting for the next flush
let timer = null;
let writing = Promise.resolve(); // serializes every Journal/queue operation
let listeningGM = null; // id of the GM that announced its socket handler
const seen = new WeakSet(); // errors already reported (skips the rethrow in window events)
const fail = (error) => console.error('[NA ErrorLog]', error);
/** Runs `task` and keeps any failure inside the recorder. */
function safely(task) {
    try {
        return task();
    } catch (error) {
        fail(error);
    }
}
const isActiveGM = () => Boolean(game.user) && game.users.activeGM?.id === game.user.id;

function enabled() {
    try {
        return game.settings.get(SYSTEM_ID, SETTING) !== false;
    } catch {
        return true;
    }
}
/**
 * Wraps a hook callback or sheet action: reports what it throws or rejects with, then rethrows.
 * Declared (hoisted) because sheet classes call guardActions while their modules are evaluating.
 */
export function guard(fn, context, report = reportError) {
    return function (...args) {
        const fail = (error) => {
            report(error, context, {
                fromWrapper: true,
            });
            throw error;
        };
        try {
            const result = fn.apply(this, args);
            return typeof result?.then === 'function' ? result.then(undefined, fail) : result;
        } catch (error) {
            return fail(error);
        }
    };
}
export function guardActions(actions, app) {
    return Object.fromEntries(
        Object.entries(actions).map(([action, fn]) => [
            action,
            guard(fn, {
                app,
                action,
            }),
        ])
    );
}
/** Only entry point. Never throws and never dedupes by object. */
export function reportError(error, context, options) {
    safely(() => {
        if (!isSystemError(error?.stack, options?.fromWrapper)) return;
        if (error && typeof error === 'object') seen.add(error);
        const report = {
            error,
            context: context ?? {},
            now: new Date(),
        };
        if (ready) add(report);
        else if (early.length < EARLY_MAX) early.push(report);
    });
}

function add({ error, context, now }) {
    const versions = {
        system: game.system?.version,
        foundry: game.version,
    };
    buffer = mergeEntry(
        buffer,
        buildEntry({
            error,
            context,
            user: game.user?.name,
            versions,
            now,
        })
    );
    // Fixed window, not reset by new reports: at most one flush per FLUSH_MS.
    timer ??= setTimeout(flush, FLUSH_MS);
}

function serialize(task) {
    writing = writing.then(task).catch(fail);
    return writing;
}

function readQueue() {
    const stored = safely(() => JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]'));
    return Array.isArray(stored) ? stored : [];
}
const saveQueue = (entries) =>
    safely(() => localStorage.setItem(QUEUE_KEY, JSON.stringify(entries)));
const dropQueue = () => safely(() => localStorage.removeItem(QUEUE_KEY));
const combine = (entries, more, max) =>
    more.reduce((all, entry) => mergeEntry(all, entry, max), entries);
/** Picks the route at flush time: write (active GM), emit (GM listening) or queue. */
function flush() {
    clearTimeout(timer);
    timer = null;
    // Taken now: reports arriving after this call belong to the next window.
    const fresh = buffer;
    buffer = [];
    return serialize(async () => {
        if (!enabled()) return;
        const entries = combine(readQueue(), fresh, QUEUE_MAX);
        if (!entries.length) return;
        const gm = game.users.activeGM;
        if (isActiveGM()) {
            dropQueue();
            try {
                await write(entries);
            } catch (error) {
                saveQueue(entries); // kept for the next flush; no retry is scheduled
                throw error;
            }
        } else if (gm && gm.id === listeningGM) {
            game.socket.emit('system.night-assassins', {
                type: 'error-log',
                entries,
            });
            dropQueue();
        } else {
            saveQueue(entries);
        }
    });
}
const findJournal = () => game.journal.find((journal) => journal.getFlag(SYSTEM_ID, 'errorLog'));
async function write(entries) {
    const journal =
        findJournal() ??
        (await JournalEntry.create({
            name: JOURNAL_NAME,
            ownership: {
                default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE,
            },
            flags: {
                [SYSTEM_ID]: {
                    errorLog: true,
                },
            },
        }));
    const days = {};
    for (const entry of entries) (days[dayKey(new Date(entry.last))] ??= []).push(entry);
    for (const [day, items] of Object.entries(days)) {
        const page = journal.pages.find((candidate) => candidate.name === day);
        const merged = combine(page?.getFlag(SYSTEM_ID, 'entries') ?? [], items, 500);
        const content = renderTable(merged);
        if (page) {
            await page.update({
                'text.content': content,
                [`flags.${SYSTEM_ID}.entries`]: merged,
            });
        } else {
            await journal.createEmbeddedDocuments('JournalEntryPage', [
                {
                    name: day,
                    type: 'text',
                    text: {
                        format: CONST.JOURNAL_ENTRY_PAGE_FORMATS.HTML,
                        content,
                    },
                    flags: {
                        [SYSTEM_ID]: {
                            entries: merged,
                        },
                    },
                },
            ]);
        }
    }
}
const ENTITIES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};
// The enricher reads decoded text nodes, so entities are not enough: a zero-width space
// breaks `@...` and `[[...]]` and keeps error text from becoming links, embeds or rolls.
const escape = (value) =>
    String(value ?? '')
        .replace(/[&<>"']/g, (char) => ENTITIES[char])
        .replaceAll('@', '@\u200B')
        .replace(/\[(?=\[)/g, '[\u200B');

function renderTable(entries) {
    const rows = entries.map((entry) => {
        const context = Object.entries(entry.context ?? {})
            .map(([key, value]) => `${key}: ${value}`)
            .join(', ');
        const cells = [
            new Date(entry.last).toLocaleString('pt-BR'),
            entry.count,
            entry.user,
            context,
            entry.message,
            `${entry.versions?.system ?? '?'} / ${entry.versions?.foundry ?? '?'}`,
        ]
            .map((cell) => `<td>${escape(cell)}</td>`)
            .join('');
        return `<tr>${cells}<td><pre>${escape(entry.stack)}</pre></td></tr>`;
    });
    const head = [
        'Última',
        'Vezes',
        'Usuário',
        'Contexto',
        'Mensagem',
        'Sistema / Foundry',
        'Stack',
    ]
        .map((title) => `<th>${title}</th>`)
        .join('');
    return `<table><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
const text = (value, max = 500) => String(value ?? '').slice(0, max);
const stamp = (value) =>
    new Date(Number.isNaN(Date.parse(value)) ? Date.now() : value).toISOString();
/** Socket payloads come from any client: keep only known fields with bounded sizes. */
function sanitize(raw) {
    if (!raw || typeof raw.fp !== 'string') return null;
    const context = Object.entries(raw.context ?? {})
        .slice(0, 5)
        .map(([key, value]) => [text(key, 40), text(value)]);
    return {
        fp: text(raw.fp, 2000),
        message: text(raw.message, 2000),
        stack: text(raw.stack, 8000),
        context: Object.fromEntries(context),
        user: text(raw.user, 100),
        versions: {
            system: text(raw.versions?.system, 40),
            foundry: text(raw.versions?.foundry, 40),
        },
        first: stamp(raw.first),
        last: stamp(raw.last),
        count: Number.isFinite(raw.count) && raw.count >= 1 ? Math.floor(raw.count) : 1,
    };
}
// The GM announces itself once its handler exists; `userConnected` alone fires too early.
const announce = () =>
    game.socket.emit(CHANNEL, {
        type: 'error-log-ready',
        gm: game.user.id,
    });
const ping = () =>
    game.socket.emit(CHANNEL, {
        type: 'error-log-ping',
    });

function onSocket(data) {
    safely(() => {
        if (data?.type === 'error-log-ready') {
            if (data.gm !== game.users.activeGM?.id) return;
            listeningGM = data.gm;
            flush();
        } else if (!isActiveGM()) {
            return;
        } else if (data?.type === 'error-log-ping') {
            announce();
        } else if (data?.type === 'error-log' && Array.isArray(data.entries) && enabled()) {
            const entries = data.entries.slice(0, QUEUE_MAX).map(sanitize).filter(Boolean);
            buffer = combine(buffer, entries, 500);
            timer ??= setTimeout(flush, FLUSH_MS);
        }
    });
}

function onReady() {
    safely(() => game.socket.on(CHANNEL, onSocket));
    ready = true;
    safely(() => (isActiveGM() ? announce() : ping()));
    const pending = early;
    early = [];
    for (const report of pending) safely(() => add(report));
    flush();
}

function onUserConnected(user, connected) {
    safely(() => {
        if (!user.isGM) return;
        if (!connected && user.id === listeningGM) listeningGM = null;
        // A GM leaving may hand the role to this client.
        if (isActiveGM()) announce();
        else if (connected) ping();
    });
}

function exportJson() {
    const pages = safely(() =>
        Array.from(findJournal()?.pages ?? [], (page) => [
            page.name,
            page.getFlag(SYSTEM_ID, 'entries') ?? [],
        ])
    );
    return JSON.stringify(Object.fromEntries(pages ?? []), null, 2);
}
/** Empties the Journal pages and everything still pending on this client. GM only. */
function clear() {
    return serialize(async () => {
        if (!game.user.isGM) return;
        buffer = [];
        dropQueue();
        const journal = findJournal();
        if (journal)
            await journal.deleteEmbeddedDocuments(
                'JournalEntryPage',
                Array.from(journal.pages, (page) => page.id)
            );
    });
}
export function installErrorLog() {
    if (installed) return;
    installed = true;
    // Separate guards: one failing step must not disable the others.
    safely(() => {
        window.addEventListener('error', (event) =>
            safely(() => {
                if (seen.has(event.error)) return;
                const stack = event.filename
                    ? `at ${event.filename}:${event.lineno}:${event.colno}`
                    : '';
                reportError(
                    event.error ?? {
                        message: event.message,
                        stack,
                    }
                );
            })
        );
        window.addEventListener('unhandledrejection', (event) =>
            safely(() => {
                if (!seen.has(event.reason)) reportError(event.reason);
            })
        );
    });
    // Foundry catches what hook callbacks throw and announces it here, never reaching window.
    safely(() => {
        Hooks.on('error', (location, error) =>
            safely(() => {
                if (seen.has(error) || seen.has(error?.cause)) return;
                reportError(error?.cause ?? error, {
                    app: location,
                });
            })
        );
    });
    safely(() => {
        Hooks.once('ready', () => safely(onReady));
        Hooks.on('userConnected', onUserConnected);
    });
    safely(() =>
        game.settings.register(SYSTEM_ID, SETTING, {
            name: 'NA.ErrorLog.Enabled.Name',
            hint: 'NA.ErrorLog.Enabled.Hint',
            scope: 'world',
            config: true,
            type: Boolean,
            default: true,
        })
    );
    safely(() => {
        game.nightAssassins ??= {};
        game.nightAssassins.errorLog = {
            open: () => safely(() => findJournal()?.sheet.render(true)),
            exportJson,
            clear,
            // Manual reports (console, macros) have no system frame in the stack.
            report: (error, context) =>
                reportError(error, context, {
                    fromWrapper: true,
                }),
        };
    });
}
