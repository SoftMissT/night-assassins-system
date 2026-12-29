/**
 * Minimal Foundry globals so the Foundry-facing modules (module/apps, module/sheets) can be imported and driven in Node.
 * This is NOT a runtime gate: it proves the system's own branches, not Foundry's behaviour.
 */
/** Everything the stubs observed since the last `reset()`. */
export const log = {
    warns: [],
    infos: [],
    errors: [],
    cards: [],
    cardFlags: [],
    rolls: [],
    emits: [],
    dialogs: 0,
};
/** Settings de mundo guardadas em memória pelos testes (ex.: damageLedger). */
const worldSettings = {};
/** Queues: the next dialog answers and the next roll results (`{ total, natural }`). */
const dialogAnswers = [];
const rollResults = [];
const hooks = new Map();
const actorsByUuid = new Map();
export function reset() {
    for (const key of ['warns', 'infos', 'errors', 'cards', 'cardFlags', 'rolls', 'emits'])
        log[key].length = 0;
    for (const key of Object.keys(worldSettings)) delete worldSettings[key];
    log.dialogs = 0;
    dialogAnswers.length = 0;
    rollResults.length = 0;
    game.user.targets = new Set();
    game.user.isGM = false;
    // Sem Mestre ativo por padrão do teste: cada teste de dois Mestres define o seu.
    game.users.activeGM = {
        isSelf: true,
    };
    game.combat = {
        started: true,
    };
}
/** Queue dialog answers; a function runs while the dialog is "open" and its return value is the answer. */
export const answerDialogs = (...answers) => dialogAnswers.push(...answers);
/** Queue roll results, consumed in evaluation order. */
export const nextRolls = (...results) => rollResults.push(...results);
export const setTargets = (...actors) => {
    game.user.targets = new Set(
        actors.map((actor) => ({
            actor,
        }))
    );
};
class FakeRoll {
    constructor(formula) {
        this.formula = formula;
    }
    async evaluate() {
        const next = rollResults.shift() ?? {
            total: 1,
        };
        this.total = next.total;
        this.dice = [
            {
                faces: 20,
                results: [
                    {
                        result: next.natural ?? next.total,
                        active: true,
                    },
                ],
            },
        ];
        log.rolls.push(this.formula);
        return this;
    }
    async toMessage() {
        return {
            id: 'msg',
        };
    }
}
const dialog = async () => {
    log.dialogs += 1;
    if (!dialogAnswers.length) throw new Error('Diálogo aberto sem resposta na fila do teste.');
    const answer = dialogAnswers.shift();
    return typeof answer === 'function' ? answer() : answer;
};
class FakeApplication {
    constructor(options = {}) {
        this.options = options;
    }
}
globalThis.foundry = {
    applications: {
        api: {
            DialogV2: {
                wait: dialog,
                confirm: dialog,
                prompt: dialog,
            },
            ApplicationV2: FakeApplication,
            HandlebarsApplicationMixin: (Base) => class extends Base {},
        },
        sheets: {
            ActorSheetV2: FakeApplication,
            ItemSheetV2: FakeApplication,
        },
        instances: new Map(),
        ux: {},
    },
    // DataModels are only imported here, never instantiated.
    abstract: {
        TypeDataModel: class {},
        DataModel: class {},
    },
    data: {
        fields: new Proxy(
            {},
            {
                get: () => class {},
            }
        ),
    },
    dice: {
        Roll: FakeRoll,
    },
    utils: {
        randomID: () => 'id',
        escapeHTML: (s) => String(s),
    },
};
globalThis.CONFIG = {
    ChatMessage: {
        modes: {},
    },
};
globalThis.ChatMessage = {
    implementation: {
        create: async (data) => {
            log.cards.push(data.content);
            log.cardFlags.push(data.flags ?? {});
            return {
                id: 'msg',
            };
        },
        getSpeaker: () => ({}),
        applyMode: () => {},
    },
};
globalThis.canvas = {
    tokens: {
        controlled: [],
    },
};
globalThis.ui = {
    notifications: {
        warn: (m) => {
            log.warns.push(m);
        },
        info: (m) => {
            log.infos.push(m);
        },
        error: (m) => {
            log.errors.push(m);
        },
    },
};
globalThis.game = {
    user: {
        isGM: false,
        targets: new Set(),
    },
    users: {
        activeGM: {
            isSelf: true,
        },
    },
    combat: {
        started: true,
    },
    // Socket do sistema: as emissões ficam em log.emits para o teste conferir (o Foundry entrega aos outros clientes).
    socket: {
        emit: (channel, data) => {
            log.emits.push({ channel, data });
        },
        on: () => {},
    },
    // Livro de uso do relay (setting de mundo, só o Mestre escreve): guardado em memória para o teste ler de volta.
    settings: {
        get: (_ns, key) => (key in worldSettings ? worldSettings[key] : null),
        // Como o Foundry: só o Mestre grava setting de mundo, e a gravação termina depois de um intervalo (corrida entre cliques).
        set: async (_ns, key, value) => {
            if (!game.user?.isGM) throw new Error('Só o Mestre grava setting de mundo (teste).');
            await new Promise((resolve) => setTimeout(resolve, 0));
            worldSettings[key] = value;
            return value;
        },
    },
    i18n: {
        localize: (s) => s,
    },
};
globalThis.Hooks = {
    on: (name, fn) => {
        hooks.set(name, [...(hooks.get(name) ?? []), fn]);
    },
    once: () => {},
};
globalThis.fromUuidSync = (uuid) => actorsByUuid.get(uuid) ?? null;
globalThis.fromUuid = async (uuid) => actorsByUuid.get(uuid) ?? null;
const setPath = (root, path, value) => {
    const keys = path.split('.');
    const last = keys.pop();
    let node = root;
    for (const key of keys) node = node[key] ??= {};
    node[last] = value;
};
const merge = (base, extra) => {
    for (const [key, value] of Object.entries(extra ?? {})) {
        const plain = value && typeof value === 'object' && !Array.isArray(value);
        if (plain) base[key] = merge(base[key] ?? {}, value);
        else base[key] = value;
    }
    return base;
};
/**
 * Fake Slayer: `update` records and applies dotted paths, `toggleStatusEffect` edits `statuses`.
 * @param {{ system?: object, statuses?: string[], items?: object[], name?: string }} [options]
 */
export function makeActor({
    system = {},
    statuses = [],
    items = [],
    flags = {},
    name = 'Alvo',
    isOwner = true,
} = {}) {
    const uuid = `Actor.${actorsByUuid.size + 1}`;
    const actor = {
        uuid,
        name,
        isOwner,
        flags,
        type: 'slayer',
        statuses: new Set(statuses),
        items: {
            find: (fn) => items.find(fn),
            get: (id) => items.find((i) => i.id === id),
            filter: (fn) => items.filter(fn),
            [Symbol.iterator]: () => items[Symbol.iterator](),
        },
        updates: [],
        system: merge(
            {
                level: 20,
                abilities: {
                    campoUsed: false,
                    formaAbsolutaUsed: false,
                    intencaoUsed: false,
                    unidadeUsed: false,
                    iluminacaoUsed: false,
                },
                resources: {
                    pdv: {
                        value: 50,
                        max: 50,
                    },
                    pdr: {
                        value: 20,
                        max: 20,
                    },
                    folego: {
                        value: 5,
                        max: 5,
                    },
                },
                actions: {
                    movimento: false,
                    ataque: false,
                    especial: false,
                    unica: false,
                    completa: false,
                    reacao: false,
                },
                derived: {
                    attributes: {
                        vit: 2,
                        dex: 2,
                        for: 3,
                        car: 1,
                        fdv: 4,
                        int: 1,
                        sab: 1,
                    },
                    bonuses: {
                        acerto: {
                            total: 0,
                        },
                        danoFixo: {
                            total: 0,
                        },
                    },
                    mundoTransparente: {
                        awakened: true,
                        grade: 3,
                    },
                    breathing: {
                        key: '',
                    },
                },
                mundoTransparente: {
                    corteAntecipadoUsed: false,
                    pontoVitalUsed: false,
                },
                passives: {
                    freeze: 0,
                },
                death: {
                    marks: 0,
                    falls: 0,
                    exhaustion: 0,
                    determinationUsed: false,
                    necrotic: 0,
                    wounds: 0,
                    wakePenalty: false,
                },
                epic: {
                    usedThisArc: false,
                },
                rest: {
                    done: false,
                },
                reminders: [],
                damagePresets: [],
                resistances: [],
                vulnerabilities: [],
                proficientWeapon: '',
            },
            system
        ),
        async update(data) {
            actor.updates.push(data);
            for (const [path, value] of Object.entries(data)) setPath(actor, path, value);
            return actor;
        },
        // Como Actor#getFlag do Foundry: lê `flags[escopo][chave]`; sem flag, undefined.
        getFlag(scope, key) {
            return actor.flags?.[scope]?.[key];
        },
        async toggleStatusEffect(id, { active } = {}) {
            const on = active ?? !actor.statuses.has(id);
            if (on) actor.statuses.add(id);
            else actor.statuses.delete(id);
            return on;
        },
    };
    for (const item of items) item.parent = actor;
    actorsByUuid.set(uuid, actor);
    return actor;
}
/**
 * Mensagem de chat persistente, como no Foundry: a marca gravada por setFlag fica nela entre cliques.
 * `falharGravacao` faz setFlag rejeitar sem gravar; `atrasoMs` espera antes de gravar (corrida entre dois cliques).
 */
export function makeCartao({ id = 'msgcartao', flags = {}, falharGravacao = false, atrasoMs = 0 } = {}) {
    const cartao = {
        id,
        flags: structuredClone(flags),
        getFlag(scope, key) {
            return cartao.flags?.[scope]?.[key];
        },
        async setFlag(scope, key, value) {
            await new Promise((resolve) => setTimeout(resolve, atrasoMs));
            if (falharGravacao) throw new Error('Gravação de flag recusada (teste).');
            cartao.flags[scope] ??= {};
            cartao.flags[scope][key] = value;
            return cartao;
        },
        // Como ChatMessage#update: chaves com pontos viram caminhos; null remove a chave.
        async update(data) {
            for (const [caminho, valor] of Object.entries(data)) {
                const partes = caminho.replace(/^flags\./, '').split('.');
                const ultima = partes.pop();
                let no = cartao.flags;
                for (const p of partes) no = no[p] ??= {};
                if (valor === null) delete no[ultima];
                else no[ultima] = valor;
            }
            return cartao;
        },
    };
    return cartao;
}
/**
 * Click a chat card button: runs the listeners registered by `renderChatMessageHTML` for `selector`.
 * Sem `cartao`, a mensagem é nova a cada clique (com as flags do último cartão postado).
 */
export async function clickCard(selector, dataset, cartao = null) {
    const listeners = [];
    const btn = {
        dataset,
        disabled: false,
        addEventListener: (_type, fn) => listeners.push(fn),
    };
    const html = {
        querySelectorAll: (s) => (s === selector ? [btn] : []),
        querySelector: () => null,
    };
    // A mensagem chega com as flags que o card gravou (damageCard), como no Foundry; sem card, sem flags.
    // Sem cartão explícito, a mensagem tem getFlag/setFlag/update como no Foundry (o cartão real sempre tem).
    const message = cartao ?? makeCartao({ id: 'msgtest', flags: log.cardFlags.at(-1) ?? {} });
    for (const fn of hooks.get('renderChatMessageHTML') ?? []) fn(message, html);
    if (!listeners.length) throw new Error(`Nenhum listener para ${selector}`);
    for (const fn of listeners)
        await fn({
            preventDefault() {},
        });
    return btn;
}
/** Dataset (camelCase) of the button carrying `attr` in the last posted chat card, as the browser hands it over. */
export function lastChatButtonDataset(attr) {
    const html = log.cards
        .map((c) => (typeof c === 'string' ? c : c.content))
        .filter((c) => c.includes(attr))
        .at(-1);
    const tag = html?.match(new RegExp(`<button[^>]*${attr}="[^"]*"[^>]*>`))?.[0];
    if (!tag) throw new Error(`Sem botão ${attr} no último cartão`);
    const dataset = {};
    for (const [, name, value] of tag.matchAll(/data-([\w-]+)="([^"]*)"/g))
        dataset[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = value
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&amp;/g, '&');
    return dataset;
}
/** Fire a registered hook and wait for its listeners. */
export async function fireHook(name, ...args) {
    for (const fn of hooks.get(name) ?? []) await fn(...args);
}
