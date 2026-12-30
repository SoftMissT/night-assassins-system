// Diário J: dados puros (normalização, visibilidade, ordenação, Fechamento de missão, dossiês por facção e
// contexto do template). Sem API do Foundry.
import {
    BASE_PAY,
    CIVILIAN_LEVELS,
    EXCEPTION_LEVELS,
    KILL_LEVELS,
    MISSION_CLASSES,
    MISSION_DANGER,
    NON_MONEY_LEVELS,
    PENALTY_LEVELS,
    PROOF_LEVELS,
    SECONDARY_SIZES,
    classOf,
    computeReward,
} from './mission-rewards.mjs';
import { patente } from './levels.mjs';
import { oniSpecializationRank } from './oni.mjs';
import { richHtml } from './journal-rich.mjs';
import { markdownToHtml } from './journal-markdown.mjs';
import { livroSistemaView, normalizarEstado } from './livro-sistema.mjs';
export const TABS = Object.freeze([
    {
        id: 'missions',
        label: 'MISSÕES',
        icon: 'fa-solid fa-scroll',
    },
    {
        id: 'map',
        label: 'MAPA',
        icon: 'fa-solid fa-map-location-dot',
    },
    {
        id: 'chronicle',
        label: 'CRÔNICA',
        icon: 'fa-solid fa-moon',
    },
    {
        id: 'lore',
        label: 'LORE',
        icon: 'fa-solid fa-book',
    },
    {
        id: 'bestiary',
        label: 'ONIS E NPCs',
        icon: 'fa-solid fa-mask',
    },
    {
        id: 'personagem',
        label: 'PERSONAGEM',
        icon: 'fa-solid fa-user-ninja',
    },
    {
        id: 'notes',
        label: 'ANOTAÇÕES',
        icon: 'fa-solid fa-feather',
    },
    {
        id: 'system',
        label: 'SISTEMA',
        icon: 'fa-solid fa-gear',
    },
]);
export const STATUSES = Object.freeze(['active', 'done', 'failed']);
export const PIN_KINDS = Object.freeze(['local', 'exploration', 'pin']);
export const SEM_FACCAO = 'Sem facção';
/** Facções criadas no primeiro uso, só quando ainda não existe nenhuma. Editáveis e apagáveis pelo Mestre. */
export const FACTION_SEED = Object.freeze([
    {
        id: 'corpo-exterminadores',
        name: 'Corpo de Exterminadores',
        kanji: '鬼殺',
        color: '#d9a25a',
        order: 0,
        visible: true,
    },
    {
        id: 'onis',
        name: 'Onis',
        kanji: '鬼',
        color: '#f03a46',
        order: 1,
        visible: true,
    },
    {
        id: 'luas-inferiores',
        name: 'Luas Inferiores',
        kanji: '下弦',
        color: '#8fa3c7',
        order: 2,
        visible: true,
    },
    {
        id: 'luas-superiores',
        name: 'Luas Superiores',
        kanji: '上弦',
        color: '#c792d6',
        order: 3,
        visible: true,
    },
    {
        id: 'civis',
        name: 'Civis',
        kanji: '民',
        color: '#8c7a70',
        order: 4,
        visible: true,
    },
]);
/** Destinos da parte de quem morreu, como o Guia §17 lista. Quem decide é o personagem ou o Mestre. */
export const DEAD_SHARE_OPTIONS =
    'família, dependente, Casa de Glicínias, funeral, fundo do grupo ou vontade registrada';
/** Situação do dossiê com o carimbo de cada uma (死 morto, 不明 desconhecido). */
export const DOSSIER_STATUS = Object.freeze({
    vivo: {
        label: 'Vivo',
        stamp: '生',
    },
    morto: {
        label: 'Morto',
        stamp: '死',
    },
    desaparecido: {
        label: 'Desaparecido',
        stamp: '行方不明',
    },
    desconhecido: {
        label: 'Desconhecido',
        stamp: '不明',
    },
});
const DOSSIER_LABELS = Object.freeze(
    Object.fromEntries(Object.entries(DOSSIER_STATUS).map(([k, v]) => [k, v.label]))
);
const STATUS_LABELS = {
    active: 'Ativa',
    done: 'Concluída',
    failed: 'Fracassada',
};
const KIND_LABELS = {
    local: 'Local',
    exploration: 'Exploração',
    pin: 'Marca',
};
const CLASS_LABELS = Object.freeze(
    Object.fromEntries(MISSION_CLASSES.map((c) => [c, `Classe ${c}`]))
);
const SELECT_DEFAULT = {
    missions: {
        status: 'active',
        officialClass: 'C',
    },
    pins: {
        kind: 'pin',
    },
    bestiary: {
        status: 'desconhecido',
    },
};
// [name, rótulo, tipo, opções]. Tipos: text, textarea, checkbox, number, select, lines (um por linha), ref (id).
const ENTRY_FIELDS = [
    ['title', 'Título'],
    ['subtitle', 'Subtítulo'],
    ['text', 'Texto', 'textarea'],
    ['image', 'Imagem (caminho)'],
    ['visible', 'Visível aos jogadores', 'checkbox'],
];
/** Crônica e Lore: o mesmo formulário e a mesma leitura. O texto é gravado como digitado (Markdown ou HTML). */
export const ENTRY_KINDS = Object.freeze(['chronicle', 'lore']);
const FIELDS = {
    missions: [
        ['title', 'Título'],
        ['giver', 'Quem deu'],
        ['objective', 'Objetivo', 'textarea'],
        ['officialClass', 'Classe Oficial', 'select', CLASS_LABELS],
        ['rewardText', 'Recompensa (texto livre)'],
        ['progress', 'Progresso (0 a 100)', 'number'],
        ['notes', 'Notas', 'textarea'],
        ['visible', 'Visível aos jogadores', 'checkbox'],
    ],
    chronicle: ENTRY_FIELDS,
    lore: ENTRY_FIELDS,
    bestiary: [
        ['title', 'Nome'],
        ['factionId', 'Facção', 'ref'],
        ['alias', 'Alcunha'],
        ['breathing', 'Respiração / Kekkijutsu'],
        ['rank', 'Patente / Rank'],
        ['status', 'Situação', 'select', DOSSIER_LABELS],
        ['threat', 'Ameaça'],
        ['lastSeen', 'Último avistamento'],
        ['subtitle', 'Resumo'],
        ['traits', 'Traços (um por linha)', 'lines'],
        ['text', 'Texto', 'textarea'],
        ['image', 'Imagem (caminho)'],
        ['visible', 'Visível aos jogadores', 'checkbox'],
    ],
    pins: [
        ['label', 'Nome'],
        ['kind', 'Tipo', 'select', KIND_LABELS],
        ['note', 'Nota', 'textarea'],
        ['visible', 'Visível aos jogadores', 'checkbox'],
    ],
    notes: [
        ['title', 'Título'],
        ['text', 'Texto', 'textarea'],
    ],
    factions: [
        ['name', 'Nome'],
        ['kanji', 'Kanji (selo)'],
        ['color', 'Cor (hex, ex.: #d9a25a)'],
        ['description', 'Descrição', 'textarea'],
        ['image', 'Imagem (caminho)'],
        ['visible', 'Visível aos jogadores', 'checkbox'],
    ],
};
const text = (value) => String(value ?? '');
const clip = (value, max) => text(value).trim().slice(0, max);
const clamp = (value, max) => Math.min(max, Math.max(0, Number(value) || 0));
const oneOf = (value, list, fallback) => (list.includes(value) ? value : fallback);
const nonNegInt = (value, max) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
export const paragraphs = (value) =>
    text(value)
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
const lines = (value, max = 20) =>
    Array.isArray(value)
        ? value
              .map((line) => clip(line, 120))
              .filter(Boolean)
              .slice(0, max)
        : paragraphs(value)
              .map((line) => line.slice(0, 120))
              .slice(0, max);
/** Imagem: caminho do Foundry ou http(s). Nada de javascript:, data: ou aspas e marcação. */
export function safeImage(value) {
    const s = clip(value, 500);
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return /^[^:"'<>]*$/.test(s) ? s : '';
}
/** Cor de facção: #rgb ou #rrggbb, sempre devolvida em #rrggbb minúsculo. Inválida vira vazia. */
export function safeColor(value) {
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(clip(value, 9));
    if (!match) return '';
    const hex = match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1];
    return `#${hex.toLowerCase()}`;
}
/** UUID de Actor (direto ou de compêndio/token): só caracteres seguros e o segmento "Actor.". */
export function safeUuid(value) {
    const s = clip(value, 200);
    return /^[\w.-]+$/.test(s) && s.includes('Actor.') ? s : '';
}
/** Só http e https. Qualquer outro esquema, ou texto que não é URL, sai da lista. */
export function isSafeUrl(url) {
    try {
        const parsed = new URL(clip(url, 2000));
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}
/** Links da missão: rótulo opcional (padrão: o domínio) e URL validada. Máximo de 20. */
export function normalizeLinks(list) {
    return (Array.isArray(list) ? list : [])
        .filter((link) => link && typeof link === 'object')
        .map((link) => {
            const url = clip(link.url, 2000);
            let label = clip(link.label, 120);
            if (!label && isSafeUrl(url)) label = new URL(url).hostname;
            return {
                label,
                url,
            };
        })
        .filter((link) => isSafeUrl(link.url))
        .slice(0, 20);
}
const list = (value, max, map) =>
    (Array.isArray(value) ? value : []).map(map).filter(Boolean).slice(0, max);
/** Recompensa de missão: dados do Guia (§3 a §10), já limitados e validados. */
export function normalizeReward(raw) {
    // Texto antigo do campo `reward` (string) vira reward.text, sem perder o que o Mestre escreveu.
    const r =
        typeof raw === 'string'
            ? {
                  text: raw,
              }
            : raw && typeof raw === 'object'
              ? raw
              : {};
    const pick = (value, options, fallback) => (Object.hasOwn(options, value) ? value : fallback);
    const penaltyKinds = Object.keys(PENALTY_LEVELS);
    return {
        text: clip(r.text, 2000),
        realClass: MISSION_CLASSES.includes(r.realClass) ? r.realClass : null,
        proof: pick(r.proof, PROOF_LEVELS, 'none'),
        secondary: list(r.secondary, 2, (s) => {
            const size = pick(s?.size, SECONDARY_SIZES, '');
            return size
                ? {
                      label: clip(s.label, 120),
                      size,
                  }
                : null;
        }),
        civilians: pick(r.civilians, CIVILIAN_LEVELS, 'none'),
        kills: list(r.kills, 200, (k) =>
            KILL_LEVELS[k?.kind]
                ? {
                      kind: k.kind,
                      proof: k.proof === true,
                  }
                : null
        ),
        penalties: list(r.penalties, 20, (p) => {
            if (p?.kind === 'custom')
                return {
                    kind: 'custom',
                    label: clip(p.label, 120) || 'Penalidade',
                    value: nonNegInt(p.value, 999),
                };
            if (!penaltyKinds.includes(p?.kind)) return null;
            return {
                kind: p.kind,
                label: '',
                value: nonNegInt(p.value ?? PENALTY_LEVELS[p.kind].pay, 999),
            };
        }),
        extras: list(r.extras, 20, (e) => {
            const label = clip(e?.label, 120);
            const value = nonNegInt(e?.value, 9999);
            return label || value
                ? {
                      label,
                      value,
                  }
                : null;
        }),
        nonMonetary: list(r.nonMonetary, 20, (n) =>
            NON_MONEY_LEVELS[n?.kind]
                ? {
                      kind: n.kind,
                      note: clip(n.note, 300),
                  }
                : null
        ),
        items: list(r.items, 50, (i) => {
            const uuid = clip(i?.uuid, 300);
            return uuid
                ? {
                      uuid,
                      name: clip(i.name, 120) || 'Item',
                      img: safeImage(i.img),
                      qty: Math.max(1, nonNegInt(i.qty, 999)),
                  }
                : null;
        }),
        exception: pick(r.exception, EXCEPTION_LEVELS, 'none'),
    };
}
/** Pagamento gravado na missão. Vazio ou inválido vira null. */
export function normalizePayout(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
        paidAt: clip(raw.paidAt, 40),
        status: oneOf(raw.status, ['done', 'failed'], 'done'),
        perSurvivor: nonNegInt(raw.perSurvivor, 1e9),
        breakdown: list(raw.breakdown, 100, (b) => ({
            label: clip(b?.label, 160),
            value: Math.round(Number(b?.value) || 0),
        })),
        survivors: list(raw.survivors, 50, (s) =>
            s && typeof s === 'object'
                ? {
                      actorId: clip(s.actorId, 40),
                      name: clip(s.name, 120),
                      coins: nonNegInt(s.coins, 1e9),
                      items: (Array.isArray(s.items) ? s.items : [])
                          .map((n) => clip(n, 160))
                          .filter(Boolean)
                          .slice(0, 50),
                  }
                : null
        ),
        dead: list(raw.dead, 50, (d) => clip(d, 40) || null),
        deadNames: list(raw.deadNames, 50, (d) => clip(d, 120) || null),
    };
}
/** One stored record, with only the known fields of its kind. */
function normalize(kind, raw) {
    const record = {
        id: text(raw.id),
    };
    for (const [name, , type, options] of FIELDS[kind]) {
        if (name === 'rewardText') continue; // gravado em reward.text
        if (type === 'checkbox') record[name] = raw[name] === true;
        else if (type === 'number') record[name] = Math.round(clamp(raw[name], 100));
        else if (type === 'select') {
            record[name] = oneOf(
                raw[name],
                Object.keys(options),
                SELECT_DEFAULT[kind]?.[name] ?? Object.keys(options)[0]
            );
        } else if (type === 'lines') record[name] = lines(raw[name]);
        else record[name] = text(raw[name]);
    }
    if (kind === 'pins')
        Object.assign(record, {
            x: clamp(raw.x, 1),
            y: clamp(raw.y, 1),
        });
    if (kind === 'notes') {
        record.updated = text(raw.updated);
        record.folder = normalizeNoteFolder(raw.folder);
    }
    if (kind === 'missions') {
        const reward = normalizeReward(raw.reward);
        if (typeof raw.rewardText === 'string') reward.text = clip(raw.rewardText, 2000);
        Object.assign(record, {
            status: oneOf(raw.status, STATUSES, 'active'),
            image: safeImage(raw.image),
            links: normalizeLinks(raw.links),
            reward,
            payout: normalizePayout(raw.payout),
        });
    }
    if (ENTRY_KINDS.includes(kind)) {
        // `rich` = gravado pelo diálogo novo (texto em Markdown/HTML). Registro antigo não tem a marca e segue
        // como texto puro. O HTML não é gravado: sai do texto na leitura, só para o registro aberto.
        record.rich = raw.rich === true;
        record.image = safeImage(raw.image);
    }
    if (kind === 'bestiary') {
        record.actorUuid = safeUuid(raw.actorUuid);
        record.fieldVisibility = normalizeFieldVisibility(raw.fieldVisibility);
    }
    if (kind === 'factions') {
        Object.assign(record, {
            name: clip(raw.name, 80),
            kanji: clip(raw.kanji, 8),
            color: safeColor(raw.color),
            image: safeImage(raw.image),
            order: Math.round(Number(raw.order) || 0),
        });
    }
    return record;
}
export const normalizeList = (kind, source) =>
    (Array.isArray(source) ? source : [])
        .filter((raw) => raw && typeof raw === 'object' && raw.id)
        .map((raw) => normalize(kind, raw))
        .filter((record) => kind !== 'factions' || record.name);
export const newRecord = (kind, id, extra = {}) =>
    normalize(kind, {
        ...extra,
        id,
    });
export const upsertRecord = (source, record) =>
    source.some((item) => item.id === record.id)
        ? source.map((item) => (item.id === record.id ? record : item))
        : [...source, record];
export const removeRecord = (source, id) => source.filter((item) => item.id !== id);
export const escapeHtml = (value) =>
    text(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

function control(name, type, value, options) {
    if (type === 'textarea' || type === 'lines') {
        const body = Array.isArray(value) ? value.join('\n') : value;
        return `<textarea name="${name}" rows="${type === 'lines' ? 4 : 5}">${escapeHtml(body)}</textarea>`;
    }
    if (type === 'checkbox')
        return `<input type="checkbox" name="${name}"${value ? ' checked' : ''}>`;
    if (type === 'number')
        return `<input type="number" name="${name}" min="0" max="100" value="${escapeHtml(value)}">`;
    if (options) {
        const items = Object.entries(options).map(
            ([key, label]) =>
                `<option value="${escapeHtml(key)}"${key === value ? ' selected' : ''}>${escapeHtml(label)}</option>`
        );
        return `<select name="${name}">${items.join('')}</select>`;
    }
    return `<input type="text" name="${name}" value="${escapeHtml(value)}">`;
}
/** Missão no formulário: a recompensa em texto vem de reward.text. */
export const formRecord = (kind, record) =>
    kind === 'missions'
        ? {
              ...record,
              rewardText: record.reward?.text ?? '',
          }
        : record;
/**
 * Edit form of one record, for DialogV2 content. `choices[name]` replaces the options of a select.
 * O primeiro campo leva `autofocus`: sem ele o DialogV2 foca o botão Salvar, o que se digita logo ao abrir
 * não entra em campo nenhum e Enter/Espaço salva o formulário vazio.
 */
export const formHtml = (kind, record, choices = {}) =>
    FIELDS[kind]
        .map(([name, label, type, options], index) => {
            const picked = choices[name] ?? (type === 'select' ? options : undefined);
            let control_ = picked
                ? control(name, 'select', record[name], picked)
                : control(name, type === 'ref' ? 'text' : type, record[name]);
            if (index === 0)
                control_ = control_.replace(/^<(input|textarea|select) /, '<$1 autofocus ');
            return `<div class="form-group"><label>${escapeHtml(label)}</label><div class="form-fields">${control_}</div></div>`;
        })
        .join('');
const byId = (source, id) => source.find((item) => item.id === id);
const visibleTo = (isGM, source) => (isGM ? source : source.filter((item) => item.visible));
const withParagraphs = (source, field) =>
    source.map((item) => ({
        ...item,
        paragraphs: paragraphs(item[field]),
    }));
const percent = (value) => `${Math.round(value * 10000) / 100}%`;
/** Reading pane: the remembered record if it is still listed, else the first one. */
const pane = (entries, id) => ({
    entries,
    selected: byId(entries, id) ?? entries[0] ?? null,
});
/** Só o registro aberto recebe o HTML seguro, derivado do texto. Registro de texto puro não muda. */
const withRich = (paned) =>
    paned.selected?.rich
        ? {
              ...paned,
              selected: {
                  ...paned.selected,
                  html: richHtml(paned.selected.text),
              },
          }
        : paned;
/** Miniatura do formulário: só caminho seguro. Sem imagem, o ícone padrão. */
export const thumbHtml = (path) => {
    const src = safeImage(path);
    return src
        ? `<img src="${escapeHtml(src)}" alt="">`
        : '<i class="fa-solid fa-image" aria-hidden="true"></i>';
};
/**
 * Formulário de Crônica e Lore (DialogV2): rótulos acima dos campos, título em destaque, texto grande com
 * abas Escrever/Prévia, imagem com seletor e toggle de visibilidade. Os botões de ação (tab, imagem) são
 * `type="button"` para não submeter o formulário. O comportamento vive no HUD (journal-hud.mjs).
 */
export const visibilityLabel = (visible) =>
    visible
        ? '<i class="fa-solid fa-eye" aria-hidden="true"></i> Visível aos jogadores'
        : '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i> Oculto dos jogadores';
export function entryFormHtml(record = {}) {
    const visible = record.visible === true;
    return (
        '<div class="naj-entry-form">' +
        `<label class="naj-field naj-field-title"><span class="naj-field-label">Título</span>` +
        `<input type="text" name="title" class="naj-entry-title" autofocus placeholder="Nome do registro" value="${escapeHtml(record.title)}"></label>` +
        `<label class="naj-field"><span class="naj-field-label">Subtítulo <small>(opcional)</small></span>` +
        `<input type="text" name="subtitle" class="naj-entry-subtitle" placeholder="Uma linha de apoio" value="${escapeHtml(record.subtitle)}"></label>` +
        '<div class="naj-field naj-entry-body">' +
        '<div class="naj-entry-head"><span class="naj-field-label">Texto</span>' +
        '<div class="naj-entry-tabs" role="group" aria-label="Modo do texto">' +
        '<button type="button" class="naj-entry-tab" data-naj-tab="write" aria-pressed="true">Escrever</button>' +
        '<button type="button" class="naj-entry-tab" data-naj-tab="preview" aria-pressed="false">Prévia</button>' +
        '</div></div>' +
        `<textarea name="text" class="naj-entry-text" data-naj-pane="write" rows="12" aria-label="Texto" placeholder="Escreva em Markdown ou HTML.">${escapeHtml(record.text)}</textarea>` +
        '<div class="naj-entry-preview naj-rich" data-naj-pane="preview" hidden></div>' +
        '<p class="naj-entry-hint">Aceita Markdown ou HTML. Se o texto tiver uma tag HTML, ele é lido como HTML.</p>' +
        '</div>' +
        '<div class="naj-field"><span class="naj-field-label">Imagem</span>' +
        '<div class="naj-entry-image">' +
        `<span class="naj-entry-thumb" data-naj-thumb>${thumbHtml(record.image)}</span>` +
        '<div class="naj-entry-image-tools">' +
        `<input type="text" name="image" class="naj-entry-path" placeholder="Caminho da imagem (opcional)" value="${escapeHtml(record.image)}">` +
        '<div class="naj-entry-image-buttons">' +
        '<button type="button" data-naj-pick-image><i class="fa-solid fa-image" aria-hidden="true"></i> Escolher imagem</button>' +
        '<button type="button" data-naj-clear-image><i class="fa-solid fa-xmark" aria-hidden="true"></i> Remover imagem</button>' +
        '</div></div></div></div>' +
        `<label class="naj-switch"><input type="checkbox" name="visible" value="1"${visible ? ' checked' : ''}>` +
        '<span class="naj-switch-track" aria-hidden="true"></span>' +
        `<span class="naj-switch-text" data-naj-visible-text>${visibilityLabel(visible)}</span></label>` +
        '</div>'
    );
}
/** Valores lidos do formulário de Crônica e Lore, no formato do registro. `rich` marca o texto novo. */
export const entryData = (values = {}) => ({
    title: text(values.title),
    subtitle: text(values.subtitle),
    text: text(values.text),
    image: text(values.image),
    visible: values.visible === true,
    rich: true,
});
/** Ordem das facções: pelo campo `order`, depois pelo nome. */
export const sortFactions = (factions) =>
    [...factions].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'pt-BR'));
/**
 * Grupos do bestiário na ordem das facções. Dossiê com facção inexistente (ou sem facção) cai em "Sem facção".
 * Facção oculta some para o jogador, junto com os dossiês dela e da contagem.
 */
export function factionGroups(entries, factions, isGM = false) {
    const known = new Map(factions.map((f) => [f.id, f]));
    const groups = sortFactions(factions)
        .filter((f) => isGM || f.visible)
        .map((f) => ({
            id: f.id,
            name: f.name,
            kanji: f.kanji,
            color: f.color,
            visible: f.visible,
            virtual: false,
            entries: [],
        }));
    const byGroup = new Map(groups.map((g) => [g.id, g]));
    const orphans = {
        id: '',
        name: SEM_FACCAO,
        kanji: '',
        color: '',
        visible: true,
        virtual: true,
        entries: [],
    };
    for (const entry of entries) {
        if (!known.has(entry.factionId)) orphans.entries.push(entry);
        else byGroup.get(entry.factionId)?.entries.push(entry);
    }
    return [...groups, orphans]
        .filter((group) => isGM || group.entries.length)
        .map((group) => ({
            ...group,
            count: group.entries.length,
        }));
}
/** Semeia as facções padrão só quando a lista está vazia. Chamar de novo não muda nada. */
export function seedFactions(current) {
    return current.length
        ? current
        : FACTION_SEED.map((f) => ({
              ...f,
          }));
}
/** Troca a facção de lugar com a vizinha e renumera `order`. Id desconhecido ou limite: lista igual. */
export function moveFaction(factions, id, direction) {
    const sorted = sortFactions(factions);
    const index = sorted.findIndex((f) => f.id === id);
    const target = index + (direction === 'up' ? -1 : 1);
    if (index < 0 || target < 0 || target >= sorted.length)
        return sorted.map((f, i) => ({
            ...f,
            order: i,
        }));
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    return sorted.map((f, i) => ({
        ...f,
        order: i,
    }));
}
/**
 * Apagar uma facção: os dossiês dela voltam para "Sem facção" (factionId vazio) e a facção sai da lista.
 * Os dossiês não são apagados. Devolve as duas listas novas e quantos dossiês mudaram.
 */
export function deleteFactionPlan(factions, bestiary, id) {
    const moved = bestiary.filter((b) => b.factionId === id).length;
    return {
        factions: sortFactions(factions.filter((f) => f.id !== id)).map((f, i) => ({
            ...f,
            order: i,
        })),
        bestiary: bestiary.map((b) =>
            b.factionId === id
                ? {
                      ...b,
                      factionId: '',
                  }
                : b
        ),
        moved,
    };
}
/**
 * Põe um Actor numa facção (id vazio = Sem facção). Se já existe dossiê ligado a esse Actor, ele só muda de
 * facção (nunca duplica). Senão nasce um dossiê com nome, retrato e ficha do Actor, oculto dos jogadores como
 * todo dossiê novo. Devolve a lista nova, o id do dossiê e se foi criado. UUID inválido: lista igual e id null.
 */
export function addActorToFaction(bestiary, factionId, actor, newId) {
    const uuid = safeUuid(actor?.uuid);
    if (!uuid)
        return {
            bestiary,
            id: null,
            created: false,
        };
    const faction = text(factionId);
    const existing = bestiary.find((b) => b.actorUuid === uuid);
    if (existing) {
        return {
            bestiary: bestiary.map((b) =>
                b.id === existing.id
                    ? newRecord('bestiary', b.id, {
                          ...b,
                          factionId: faction,
                      })
                    : b
            ),
            id: existing.id,
            created: false,
        };
    }
    const breathing = clip(
        actor.system?.derived?.breathing?.name ?? actor.system?.breathing ?? '',
        120
    );
    const rank = clip(
        actor.system?.derived?.patente ?? actor.system?.derived?.specializationRank ?? '',
        120
    );
    const record = newRecord('bestiary', newId, {
        title: clip(actor.name, 120) || 'Sem nome',
        image: actor.img,
        breathing,
        rank,
        actorUuid: uuid,
        factionId: faction,
        status: 'desconhecido',
        visible: false,
    });
    return {
        bestiary: [...bestiary, record],
        id: record.id,
        created: true,
    };
}
/**
 * Enriquece um dossiê com dados ao vivo da ficha do Ator ligado (Respiração/Kekkijutsu, Patente/Rank,
 * Origem/Classe como traços, retrato e descrição), sem sobrescrever campos preenchidos manualmente no dossiê.
 */
export function enrichDossierFromActor(entry, actor) {
    if (!entry || !actor) return entry;
    const sys = actor.system ?? {};
    const der = sys.derived ?? {};
    const isOni = actor.type === 'oni';

    let liveBreathing = '';
    if (isOni) {
        liveBreathing = clip(sys.kekkijutsu?.name || der.kekkijutsuRank || '', 120);
    } else {
        const primary = der.breathing?.name || sys.breathing || '';
        const secondary = der.secondaryBreathing?.name || sys.secondaryBreathing || '';
        liveBreathing = clip(secondary ? `${primary} / ${secondary}` : primary, 120);
    }

    const liveRank = clip(
        isOni
            ? der.rank || der.specializationRank || sys.rank || (sys.level ? `Nível ${sys.level}` : '')
            : der.patente || (sys.level ? `Nível ${sys.level}` : ''),
        120
    );

    const liveTraits = isOni
        ? [der.origin?.name, der.specialization?.name].filter(Boolean)
        : [der.origin?.name, der.class?.name, der.gift?.name].filter(Boolean);

    const liveText = isOni
        ? String(sys.notes ?? '').trim()
        : String(sys.bio?.notes || sys.bio?.history || sys.bio?.appearance || '').trim();

    const defaultImg = !entry.image || /mystery-man\.svg$/i.test(entry.image);
    const liveImg = defaultImg && actor.img ? actor.img : entry.image;

    return {
        ...entry,
        image: liveImg,
        breathing: entry.breathing || liveBreathing,
        rank: entry.rank || liveRank,
        traits: entry.traits?.length ? entry.traits : liveTraits,
        text: entry.text || liveText,
    };
}
/** Tira o dossiê da facção: volta para Sem facção. O dossiê e a ficha ligada continuam. */
export const removeFromFaction = (bestiary, id) =>
    bestiary.map((b) =>
        b.id === id
            ? {
                  ...b,
                  factionId: '',
              }
            : b
    );
/** Caminho de pasta/subpasta de anotação normalizado (ex.: "Campanha/Sessão 1"), ou "" para raiz. */
export function normalizeNoteFolder(raw) {
    if (typeof raw !== 'string') return '';
    return raw
        .split(/[\\/]/)
        .map((seg) => seg.trim())
        .filter(Boolean)
        .join('/')
        .slice(0, 160);
}
export function normalizeNoteFolders(raw) {
    if (!Array.isArray(raw)) return [];
    const set = new Set();
    for (const entry of raw) {
        const clean = normalizeNoteFolder(entry);
        if (!clean) continue;
        const parts = clean.split('/');
        for (let i = 1; i <= parts.length; i++) set.add(parts.slice(0, i).join('/'));
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}
/** Árvore plana de pastas e subpastas para renderizar a sidebar de Anotações. */
export function buildNoteTree(notes = [], extraFolders = []) {
    const allPaths = new Set(normalizeNoteFolders(extraFolders));
    for (const note of notes) {
        const f = normalizeNoteFolder(note?.folder);
        if (!f) continue;
        const parts = f.split('/');
        for (let i = 1; i <= parts.length; i++) allPaths.add(parts.slice(0, i).join('/'));
    }
    const sortedPaths = [...allPaths].sort((a, b) =>
        a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
    );
    const byFolder = new Map();
    const rootNotes = [];
    for (const note of notes) {
        const f = normalizeNoteFolder(note?.folder);
        if (!f) rootNotes.push(note);
        else {
            if (!byFolder.has(f)) byFolder.set(f, []);
            byFolder.get(f).push(note);
        }
    }
    const folders = sortedPaths.map((path) => {
        const parts = path.split('/');
        const entries = byFolder.get(path) ?? [];
        const prefix = `${path}/`;
        const total =
            entries.length +
            notes.filter((n) => normalizeNoteFolder(n?.folder).startsWith(prefix)).length;
        return {
            path,
            name: parts[parts.length - 1],
            parent: parts.slice(0, -1).join('/'),
            depth: parts.length - 1,
            entries,
            count: total,
        };
    });
    return {
        rootNotes,
        folders,
        folderOptions: sortedPaths,
    };
}
const slugFilename = (title, fallback = 'anotacao') => {
    const slug = String(title ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
    return `${slug || fallback}.md`;
};
/** Exporta uma única anotação em Markdown com nome de arquivo seguro. */
export function exportNoteMarkdown(note) {
    const title = String(note?.title ?? '').trim() || 'Sem título';
    const folder = normalizeNoteFolder(note?.folder);
    const body = String(note?.text ?? '').trim();
    const linesOut = [`# ${title}`];
    if (folder) linesOut.push('', `> Pasta: ${folder}`);
    if (body) linesOut.push('', body);
    return {
        filename: slugFilename(title),
        content: `${linesOut.join('\n')}\n`,
    };
}
/** Exporta todas as anotações pessoais agrupadas por pasta/subpasta em Markdown. */
export function exportAllNotesMarkdown(notes = [], extraFolders = []) {
    const tree = buildNoteTree(notes, extraFolders);
    const sections = ['# Minhas Anotações'];
    if (tree.rootNotes.length) {
        sections.push('', '## Sem pasta');
        for (const n of tree.rootNotes) {
            sections.push(
                '',
                `### ${String(n.title ?? '').trim() || 'Sem título'}`,
                '',
                String(n.text ?? '').trim()
            );
        }
    }
    for (const folder of tree.folders) {
        if (!folder.entries.length) continue;
        sections.push('', `## ${folder.path}`);
        for (const n of folder.entries) {
            sections.push(
                '',
                `### ${String(n.title ?? '').trim() || 'Sem título'}`,
                '',
                String(n.text ?? '').trim()
            );
        }
    }
    return {
        filename: 'minhas-anotacoes.md',
        content: `${sections.join('\n').trim()}\n`,
    };
}
/** Rascunho da anotação aberta por cima do que está gravado: um re-render não apaga o que ainda não foi salvo. */
export function withNoteDraft(notes, draft) {
    if (!draft?.id || !Array.isArray(notes)) return notes;
    return notes.map((note) =>
        note?.id === draft.id
            ? {
                  ...note,
                  title: text(draft.title),
                  text: text(draft.text),
                  folder:
                      draft.folder !== undefined
                          ? normalizeNoteFolder(draft.folder)
                          : normalizeNoteFolder(note.folder),
              }
            : note
    );
}
/**
 * Ascensão Nefilim: texto de referência com trava do Mestre. O catálogo vem de module/catalogs/ascensao-nefilim.json
 * no formato { id, title, html } (html já renderizado). Aqui só se valida o formato e se decide quem vê.
 */
export const NEFILIM_ID = '__nefilim__';
/** Catálogo válido ({ id, title, html } em texto não vazio) ou null. */
export function normalizeNefilim(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = clip(raw.id, 120);
    const title = clip(raw.title, 200);
    const html = typeof raw.html === 'string' ? raw.html.trim() : '';
    return id && title && html
        ? {
              id,
              title,
              html,
          }
        : null;
}
/**
 * Entrada da Ascensão Nefilim na aba Lore. Trancada: o jogador não recebe nada (nem o título); o Mestre recebe
 * a entrada marcada como trancada. Sem catálogo válido: ninguém recebe.
 */
export function nefilimEntry(catalog, released, isGM) {
    const data = normalizeNefilim(catalog);
    if (!data || (!isGM && released !== true)) return null;
    return {
        id: NEFILIM_ID,
        title: data.title,
        subtitle: 'Referência do sistema',
        html: data.html,
        text: '',
        image: '',
        paragraphs: [],
        reference: true,
        locked: released !== true,
        visible: released === true,
    };
}
/** Fechamento: formulário e leitura do que foi preenchido. Ids e rótulos são escapados. */
const FORM_KILLS = Object.keys(KILL_LEVELS);
const FORM_PENALTIES = Object.keys(PENALTY_LEVELS);
const FORM_NON_MONEY = Object.keys(NON_MONEY_LEVELS);
export function breakdownHtml(result) {
    const rows = result.breakdown.map(
        (line) =>
            `<li><span>${escapeHtml(line.label)}</span> <strong>${line.value >= 0 ? '+' : ''}${escapeHtml(line.value)}</strong></li>`
    );
    return (
        `<ul class="naj-close-breakdown">${rows.join('')}</ul>` +
        `<p class="naj-close-total">Total por Exterminador: <strong>${escapeHtml(result.perSurvivor)}</strong> Moedas de Honra</p>`
    );
}
export function closingFormHtml({ mission, candidates = [], status = 'done' }) {
    const reward = mission.reward ?? normalizeReward({});
    const official = classOf(mission.officialClass);
    const sel = (name, options, current, blank = '') =>
        `<select name="${name}">${
            blank !== null ? `<option value="">${escapeHtml(blank)}</option>` : ''
        }${Object.entries(options)
            .map(
                ([key, label]) =>
                    `<option value="${escapeHtml(key)}"${key === current ? ' selected' : ''}>${escapeHtml(label)}</option>`
            )
            .join('')}</select>`;
    const secondary = [0, 1].map((i) => {
        const s = reward.secondary[i] ?? {
            label: '',
            size: '',
        };
        return (
            `<div class="naj-close-row"><input type="text" name="sec${i}Label" placeholder="Objetivo secundário ${i + 1}" value="${escapeHtml(s.label)}">` +
            sel(`sec${i}Size`, SECONDARY_SIZES, s.size, 'Selecionar') +
            '</div>'
        );
    });
    const kills = FORM_KILLS.map((kind) => {
        const count = (proof) =>
            reward.kills.filter((k) => k.kind === kind && k.proof === proof).length || '';
        return (
            `<tr><th scope="row">${escapeHtml(KILL_LEVELS[kind].label)}</th>` +
            `<td><input type="number" min="0" name="kill_${kind}_proof" value="${count(true)}"></td>` +
            `<td><input type="number" min="0" name="kill_${kind}_plain" value="${count(false)}"></td></tr>`
        );
    });
    const penalties = FORM_PENALTIES.map((kind) => {
        const value = reward.penalties.find((p) => p.kind === kind)?.value ?? '';
        return (
            `<div class="naj-close-row"><span>${escapeHtml(PENALTY_LEVELS[kind].label)} (−${PENALTY_LEVELS[kind].pay} pela tabela)</span>` +
            `<input type="number" min="0" name="pen_${kind}" value="${value}"></div>`
        );
    });
    const customs = [0, 1].map((i) => {
        const p = reward.penalties.filter((x) => x.kind === 'custom')[i] ?? {
            label: '',
            value: '',
        };
        return (
            `<div class="naj-close-row"><input type="text" name="penLabel${i}" placeholder="Penalidade livre ${i + 1}" value="${escapeHtml(p.label)}">` +
            `<input type="number" min="0" name="penValue${i}" value="${p.value}"></div>`
        );
    });
    const extras = [0, 1, 2, 3].map((i) => {
        const e = reward.extras[i] ?? {
            label: '',
            value: '',
        };
        return (
            `<div class="naj-close-row"><input type="text" name="extra${i}Label" placeholder="Bônus livre ${i + 1}" value="${escapeHtml(e.label)}">` +
            `<input type="number" min="0" name="extra${i}Value" value="${e.value}"></div>`
        );
    });
    const nonMoney = FORM_NON_MONEY.map((kind) => {
        const entry = reward.nonMonetary.find((n) => n.kind === kind);
        return (
            `<div class="naj-close-row"><label><input type="checkbox" name="nm_${kind}" value="1"${entry ? ' checked' : ''}> ${escapeHtml(NON_MONEY_LEVELS[kind])}</label>` +
            `<input type="text" name="nmNote_${kind}" placeholder="Nota" value="${escapeHtml(entry?.note ?? '')}"></div>`
        );
    });
    const people = candidates.map(
        (c) =>
            `<label class="naj-close-person"><input type="checkbox" name="survivor_${escapeHtml(c.id)}" value="1"${c.owned ? ' checked' : ''}> ${escapeHtml(c.name)}${c.owned ? ' <small>(jogador)</small>' : ''}</label>`
    );
    const oneActor = candidates
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join('');
    const title = status === 'done' ? 'Concluída' : 'Fracassada';
    return `<div class="naj-close-form">
  <p class="naj-close-head">Fechamento · ${escapeHtml(title)} · <strong>${escapeHtml(mission.title)}</strong></p>
  <fieldset><legend>Classe</legend>
    <div class="naj-close-row"><label>Oficial ${sel('officialClass', CLASS_LABELS, official, null)}</label>
    <label>Real ${sel('realClass', Object.fromEntries(MISSION_CLASSES.map((c) => [c, `Classe ${c}`])), reward.realClass ?? '', 'Selecionar')}</label>
    <label>Prova ${sel('proof', Object.fromEntries(Object.entries(PROOF_LEVELS).map(([k, v]) => [k, v.label])), reward.proof, null)}</label></div>
  </fieldset>
  <fieldset><legend>Bônus</legend>
    <p class="naj-close-hint">Até dois objetivos secundários (Guia §4).</p>${secondary.join('')}
    <div class="naj-close-row"><label>Civis ${sel('civilians', Object.fromEntries(Object.entries(CIVILIAN_LEVELS).map(([k, v]) => [k, v.label])), reward.civilians, null)}</label></div>
    <table class="naj-close-kills"><thead><tr><th>Abate (§6)</th><th>Com prova</th><th>Sem prova (metade)</th></tr></thead><tbody>${kills.join('')}</tbody></table>
  </fieldset>
  <fieldset><legend>Penalidades (§7)</legend>${penalties.join('')}${customs.join('')}</fieldset>
  <fieldset><legend>Bônus livres do Mestre</legend>${extras.join('')}</fieldset>
  <fieldset><legend>Recompensas não monetárias (§10)</legend>${nonMoney.join('')}</fieldset>
  <fieldset><legend>Exceção</legend><p class="naj-close-hint">Deserção, traição ou crime grave tiram o piso de 50% (§16).</p>
    <div class="naj-close-row"><label>Exceção ${sel('exception', EXCEPTION_LEVELS, reward.exception, null)}</label></div></fieldset>
  <fieldset><legend>Recompensa</legend><div class="naj-close-row"><input type="text" name="rewardText" placeholder="Texto livre da recompensa" value="${escapeHtml(reward.text)}"></div></fieldset>
  <fieldset><legend>Sobreviventes</legend><p class="naj-close-hint">Caçador com jogador vem marcado. Desmarcado = morto: não recebe pagamento pessoal. A parte dele pode ir para ${DEAD_SHARE_OPTIONS} (§17), decidido pelo personagem ou pelo Mestre.</p>
    <div class="naj-close-people">${people.join('') || '<p class="naj-close-hint">Nenhum Caçador cadastrado.</p>'}</div>
    <div class="naj-close-row"><label><input type="checkbox" name="oneOnly" value="1"> Entregar os itens a um só</label>
    <select name="oneActor">${oneActor}</select></div>
  </fieldset>
  <div class="naj-close-preview" aria-live="polite">${breakdownHtml(computeReward(reward, mission.officialClass))}</div>
</div>`;
}
/** Lê o formulário (FormData em objeto) e devolve o plano do pagamento. Sem efeito colateral. */
export function closingPlan(values = {}, mission = {}, candidates = [], status = 'done') {
    const kills = FORM_KILLS.flatMap((kind) => [
        ...Array.from(
            {
                length: nonNegInt(values[`kill_${kind}_proof`], 99),
            },
            () => ({
                kind,
                proof: true,
            })
        ),
        ...Array.from(
            {
                length: nonNegInt(values[`kill_${kind}_plain`], 99),
            },
            () => ({
                kind,
                proof: false,
            })
        ),
    ]);
    const penalties = [
        ...FORM_PENALTIES.map((kind) => ({
            kind,
            value: values[`pen_${kind}`] ?? 0,
        })), // campo vazio ou ausente = 0
        ...[0, 1]
            .map((i) => ({
                kind: 'custom',
                label: values[`penLabel${i}`],
                value: values[`penValue${i}`],
            }))
            .filter((p) => clip(p.label, 120) || nonNegInt(p.value, 999)),
    ];
    const extras = [0, 1, 2, 3].map((i) => ({
        label: values[`extra${i}Label`],
        value: values[`extra${i}Value`],
    }));
    const nonMonetary = FORM_NON_MONEY.filter((kind) => values[`nm_${kind}`]).map((kind) => ({
        kind,
        note: values[`nmNote_${kind}`],
    }));
    const reward = normalizeReward({
        text: values.rewardText ?? mission.reward?.text,
        realClass: values.realClass || null,
        proof: values.proof,
        civilians: values.civilians,
        exception: values.exception,
        secondary: [0, 1].map((i) => ({
            label: values[`sec${i}Label`],
            size: values[`sec${i}Size`],
        })),
        kills,
        penalties,
        extras,
        nonMonetary,
        items: mission.reward?.items ?? [],
    });
    const picked = candidates
        .filter((c) => values[`survivor_${c.id}`])
        .map((c) => ({
            actorId: c.id,
            name: c.name,
        }));
    const dead = candidates
        .filter((c) => c.owned && !values[`survivor_${c.id}`])
        .map((c) => ({
            actorId: c.id,
            name: c.name,
        }));
    const oneOnly = Boolean(values.oneOnly) && picked.some((s) => s.actorId === values.oneActor);
    return {
        status,
        officialClass: classOf(values.officialClass, classOf(mission.officialClass)),
        reward,
        survivors: picked,
        dead,
        recipient: oneOnly ? values.oneActor : null,
    };
}
/** Pagamento: total por sobrevivente, itens por sobrevivente (ou só o escolhido) e quem morreu. */
export function buildPayout({ plan, result, paidAt }) {
    const items = plan.reward.items;
    const names = items.map((i) => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name));
    return normalizePayout({
        paidAt,
        status: plan.status,
        perSurvivor: result.perSurvivor,
        breakdown: result.breakdown,
        survivors: plan.survivors.map((s) => ({
            actorId: s.actorId,
            name: s.name,
            coins: result.perSurvivor,
            items: !plan.recipient || plan.recipient === s.actorId ? names : [],
        })),
        dead: plan.dead.map((d) => d.actorId),
        deadNames: plan.dead.map((d) => d.name),
    });
}
/** Cartão do Fechamento para o chat (modelo do Guia §18). Todo texto escapado. */
export function closingCardHtml({ mission, payout }) {
    const status = payout.status === 'failed' ? 'Fracassada' : 'Concluída';
    const survivors = payout.survivors.map((s) => escapeHtml(s.name)).join(', ') || 'Nenhum';
    const dead = payout.deadNames.length
        ? `<p><strong>Mortos (§17):</strong> ${payout.deadNames.map(escapeHtml).join(', ')}. A parte deles pode ir para ${DEAD_SHARE_OPTIONS}, decidido pelo personagem ou pelo Mestre.</p>`
        : '';
    const items = mission.reward.items.length
        ? `<p><strong>Itens:</strong> ${mission.reward.items.map((i) => escapeHtml(i.qty > 1 ? `${i.name} ×${i.qty}` : i.name)).join(', ')}</p>`
        : '';
    const nonMoney = mission.reward.nonMonetary.length
        ? `<p><strong>Não monetário:</strong> ${mission.reward.nonMonetary.map((n) => escapeHtml(NON_MONEY_LEVELS[n.kind])).join(', ')}</p>`
        : '';
    const links = mission.links.length
        ? `<p><strong>Ver mais:</strong> ${mission.links.map((l) => `<a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`).join(' · ')}</p>`
        : '';
    return `<div class="naj-chat-close">
  <h3>Fechamento de Missão</h3>
  <p><strong>Missão:</strong> ${escapeHtml(mission.title)} · <strong>Situação:</strong> ${status}</p>
  <p><strong>Classe Oficial:</strong> ${escapeHtml(mission.officialClass)} · <strong>Classe Real:</strong> ${escapeHtml(mission.reward.realClass ?? 'a mesma')}</p>
  <p><strong>Sobreviventes:</strong> ${survivors}</p>
  ${breakdownHtml({ perSurvivor: payout.perSurvivor, breakdown: payout.breakdown })}
  ${dead}${items}${nonMoney}${links}
</div>`;
}
/** Contexto do Sistema: classes e Salário Base (Guia §1), patentes e rank de Oni (código), moedas do grupo. */
function rangesOf(label) {
    const out = [];
    for (let level = 1; level <= 20; level += 1) {
        const name = label(level);
        if (!name) continue;
        const last = out.at(-1);
        if (last && last.label === name && last.to === level - 1) last.to = level;
        else
            out.push({
                from: level,
                to: level,
                label: name,
            });
    }
    return out;
}
function escapeRefHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function referenceBookChapter({ reference, shortcuts = [], isGM = false }) {
    const classesRows = (reference.classes ?? [])
        .map(
            (c) =>
                `<tr><td>${escapeRefHtml(c.label)}</td><td>${escapeRefHtml(c.danger)}</td><td>${escapeRefHtml(c.base)}</td></tr>`
        )
        .join('');
    const honor = reference.honor ?? { total: 0, byActor: [], trades: [] };
    const currencyName = escapeRefHtml(honor.currency?.name ?? 'Moeda');
    const currencySymbol = escapeRefHtml(honor.currency?.symbol ?? '');
    const byActorHtml = honor.byActor?.length
        ? `<ul>${honor.byActor
              .map(
                  (a) =>
                      `<li><strong>${escapeRefHtml(a.name)}:</strong> ${escapeRefHtml(a.coins)} Moedas de Honra (${escapeRefHtml(a.symbol ?? '')} ${escapeRefHtml(a.money ?? 0)})</li>`
              )
              .join('')}</ul>`
        : '';
    const tradesHtml = honor.trades?.length
        ? `<ul>${honor.trades
              .map(
                  (t) =>
                      `<li><small>${escapeRefHtml(t.when)}</small>: ${escapeRefHtml(t.text)}</li>`
              )
              .join('')}</ul>`
        : '<p>Nenhuma troca registrada.</p>';
    const patentesHtml = (reference.patentes ?? [])
        .map(
            (p) =>
                `<li><strong>Nível ${escapeRefHtml(p.from)}${p.from !== p.to ? `–${escapeRefHtml(p.to)}` : ''}:</strong> ${escapeRefHtml(p.label)}</li>`
        )
        .join('');
    const oniRanksHtml = (reference.oniRanks ?? [])
        .map(
            (r) =>
                `<li><strong>Nível ${escapeRefHtml(r.from)}${r.from !== r.to ? `–${escapeRefHtml(r.to)}` : ''}:</strong> ${escapeRefHtml(r.label)}</li>`
        )
        .join('');
    const refHtml = [
        `<p>Lido do código do sistema, só para consulta. Versão <strong>${escapeRefHtml(reference.version)}</strong>.</p>`,
        `<h2>Classes de missão (Guia §1)</h2>`,
        `<table><thead><tr><th>Classe</th><th>Perigo</th><th>Salário Base</th></tr></thead><tbody>${classesRows}</tbody></table>`,
        `<h2>Moedas de Honra</h2>`,
        `<div class="naj-coin-row"><p class="naj-sys-text">Total do grupo: <strong>${escapeRefHtml(honor.total ?? 0)}</strong></p><p class="naj-sys-text">${currencyName} do grupo: <strong>${currencySymbol} ${escapeRefHtml(honor.moneyTotal ?? 0)}</strong></p></div>`,
        byActorHtml,
        `<h2>Trocas entre fichas</h2>`,
        `<p>${isGM ? 'Registro do grupo, últimas 20.' : 'Só as trocas em que você enviou ou em que uma das suas fichas participou.'}</p>`,
        tradesHtml,
        `<h2>Patentes por nível</h2><ul>${patentesHtml}</ul>`,
        `<h2>Ranks de Oni por nível</h2><ul>${oniRanksHtml}</ul>`,
    ].join('');
    const shortcutsHtml = shortcuts.length
        ? `<table><thead><tr><th>Tecla</th><th>Ação</th></tr></thead><tbody>${shortcuts
              .map(
                  (s) =>
                      `<tr><td><kbd>${escapeRefHtml(s.key)}</kbd></td><td>${escapeRefHtml(s.label)}</td></tr>`
              )
              .join('')}</tbody></table>`
        : '<p>Nenhum atalho registrado.</p>';
    return {
        id: 'referencia-mesa',
        titulo: 'Referência da Mesa',
        paginas: [
            { id: 'referencia-sistema', titulo: 'Referência do Sistema', html: refHtml },
            { id: 'atalhos-diario', titulo: 'Atalhos do Diário', html: shortcutsHtml },
        ],
    };
}
export function referenceData({
    version = '',
    honor = {
        total: 0,
        byActor: [],
    },
} = {}) {
    return {
        version,
        classes: MISSION_CLASSES.map((c) => ({
            id: c,
            label: `Classe ${c}`,
            danger: MISSION_DANGER[c],
            base: BASE_PAY[c],
        })),
        patentes: rangesOf((level) => patente(level)),
        oniRanks: rangesOf((level) => oniSpecializationRank(level)),
        honor,
    };
}
/** Campos do dossiê com controle individual de visibilidade para jogadores (olhinho por campo). */
export const DOSSIER_VISIBILITY_FIELDS = Object.freeze([
    'title',
    'alias',
    'breathing',
    'rank',
    'status',
    'threat',
    'lastSeen',
    'traits',
    'text',
]);
export function normalizeFieldVisibility(raw) {
    const out = {};
    const src = raw && typeof raw === 'object' ? raw : {};
    for (const field of DOSSIER_VISIBILITY_FIELDS) {
        out[field] = src[field] !== false;
    }
    return out;
}
/** Alterna a visibilidade individual de um campo de um dossiê (puro, imutável). */
export function toggleDossierField(bestiary, id, field) {
    if (!DOSSIER_VISIBILITY_FIELDS.includes(field) || !Array.isArray(bestiary)) return bestiary;
    return bestiary.map((b) => {
        if (b.id !== id) return b;
        const vis = normalizeFieldVisibility(b.fieldVisibility);
        return {
            ...b,
            fieldVisibility: {
                ...vis,
                [field]: !vis[field],
            },
        };
    });
}
/** Dossiê com os campos de leitura prontos (carimbo, rótulo, privacidade por campo e se tem ficha ligada). */
function dossierView(entry, isGM = true) {
    const fieldVis = normalizeFieldVisibility(entry.fieldVisibility);
    const show = (field) => isGM || fieldVis[field];
    const effectiveStatus = show('status') ? entry.status : 'desconhecido';
    const status = DOSSIER_STATUS[effectiveStatus] ?? DOSSIER_STATUS.desconhecido;
    const textVal = show('text') ? entry.text : '';
    return {
        ...entry,
        title: show('title') ? entry.title : '???',
        alias: show('alias') ? entry.alias : '',
        breathing: show('breathing') ? entry.breathing : '',
        rank: show('rank') ? entry.rank : '',
        status: effectiveStatus,
        threat: show('threat') ? entry.threat : '',
        lastSeen: show('lastSeen') ? entry.lastSeen : '',
        traits: show('traits') ? entry.traits : [],
        text: textVal,
        paragraphs: paragraphs(textVal),
        statusLabel: status.label,
        stamp: status.stamp,
        hasActor: Boolean(entry.actorUuid),
        fieldVis,
    };
}

function missionView(m, isGM) {
    const { reward } = m;
    const result = computeReward(reward, m.officialClass);
    const open = isGM || Boolean(m.payout);
    return {
        ...m,
        paragraphs: paragraphs(m.notes),
        reward: isGM ? reward : null, // estrutura (classes, abates, penalidades) só para o Mestre até o pagamento
        rewardText: reward.text ?? '', // texto da recompensa: visível a todos, como antes
        salaryBase: BASE_PAY[m.officialClass],
        rewardPreview: isGM
            ? {
                  perSurvivor: result.perSurvivor,
                  breakdown: result.breakdown,
              }
            : null,
        items: open ? reward.items : [],
        nonMonetary: open
            ? reward.nonMonetary.map((n) => ({
                  ...n,
                  label: NON_MONEY_LEVELS[n.kind],
              }))
            : [],
    };
}
/**
 * Template context from raw stored data. Everything selectable comes from the already filtered lists,
 * so a remembered id can never surface a hidden record.
 */
export function buildContext(
    data = {},
    state = {},
    {
        isGM = false,
        userName = '',
        honor = null,
        version = '',
        nefilim = null,
        personagem = null,
        livro = null,
    } = {}
) {
    const activeTab = TABS.some((tab) => tab.id === state.tab) ? state.tab : TABS[0].id;
    const selected = state.selected ?? {};
    const all = (kind, field) =>
        withParagraphs(visibleTo(isGM, normalizeList(kind, data[kind])), field);
    const missions = all('missions', 'notes').map((m) => missionView(m, isGM));
    const groups = Object.fromEntries(
        STATUSES.map((status) => [status, missions.filter((m) => m.status === status)])
    );
    const ordered = STATUSES.flatMap((status) => groups[status]);
    const current = byId(ordered, selected.missions) ?? ordered[0] ?? null;
    const filter = oneOf(state.filter, PIN_KINDS, 'all');
    const pins = all('pins', 'note')
        .filter((pin) => filter === 'all' || pin.kind === filter)
        .map((pin) => ({
            ...pin,
            left: percent(pin.x),
            top: percent(pin.y),
        }));
    const notes = withParagraphs(normalizeList('notes', data.notes), 'text').sort((a, b) =>
        b.updated.localeCompare(a.updated)
    );
    const factions = normalizeList('factions', data.factions);
    const hiddenFaction = (entry) =>
        !isGM && entry.factionId && factions.some((f) => f.id === entry.factionId && !f.visible);
    const bestiaryEntries = all('bestiary', 'text')
        .filter((entry) => !hiddenFaction(entry))
        .map((entry) => dossierView(entry, isGM));
    const bestiaryPane = pane(bestiaryEntries, selected.bestiary);
    bestiaryPane.groups = factionGroups(bestiaryEntries, factions, isGM);
    const shortcuts = [
        {
            key: 'J',
            label: 'Abrir ou fechar o diário',
        },
        {
            key: 'Esc',
            label: 'Fechar o diário',
        },
    ];
    if (isGM)
        shortcuts.push({
            key: 'Alt + clique',
            label: 'Marcar um ponto no mapa',
        });
    return {
        isGM,
        userName,
        tabs: TABS.map((tab) => ({
            ...tab,
            active: tab.id === activeTab,
        })),
        activeTab,
        missions: {
            ...groups,
            selected: current && {
                ...current,
                stamp: state.stampId === current.id,
            },
        },
        map: {
            image: text(data.mapImage),
            pins,
            filter,
            selectedPin: byId(pins, selected.map) ?? null,
        },
        chronicle: withRich(pane(all('chronicle', 'text'), selected.chronicle)),
        lore: withRich(
            pane(
                [
                    nefilimEntry(nefilim?.catalog, nefilim?.released, isGM),
                    ...all('lore', 'text'),
                ].filter(Boolean),
                selected.lore
            )
        ),
        bestiary: bestiaryPane,
        notes: {
            ...pane(notes, selected.notes),
            ...buildNoteTree(notes, data.noteFolders),
        },
        // Aba Personagem: leitura do Caçador do usuário (jogador) ou do escolhido pelo GM; nada é gravado.
        personagem: personagem ?? {
            view: {
                created: false,
            },
            actors: [],
            selectedId: '',
        },
        system: (() => {
            const reference = referenceData({
                version,
                honor: honor ?? {
                    total: 0,
                    byActor: [],
                },
            });
            const catalogo = livro?.catalogo
                ? {
                      ...livro.catalogo,
                      capitulos: [
                          ...(livro.catalogo.capitulos ?? []),
                          referenceBookChapter({ reference, shortcuts, isGM }),
                      ],
                  }
                : null;
            return {
                shortcuts,
                showErrorLog: isGM,
                reference,
                // Livro do Sistema: o jogador recebe o catálogo público e as páginas do Mestre já reveladas; o catálogo do
                // Mestre só entra com isGM (livroSistemaView ignora `mestre` para o jogador).
                livro: livroSistemaView({
                    catalogo,
                    mestre: livro?.mestre ?? null,
                    state: normalizarEstado(livro?.state),
                    isGM,
                    selecionada: livro?.selecionada ?? '',
                    ultimaLida: livro?.ultimaLida ?? '',
                    abertos: livro?.abertos ?? null,
                }),
            };
        })(),
    };
}
// Mapa: a view é { z, x, y } aplicada como translate(x, y) scale(z) com origem no canto da superfície.
/** Zoom by `factor` keeping the point under the cursor (cx, cy: from the surface's current corner) still. */
export function zoomView({ z, x, y }, factor, cx, cy) {
    const next = Math.min(4, Math.max(1, z * factor));
    const ratio = next / z - 1;
    return {
        z: next,
        x: x - cx * ratio,
        y: y - cy * ratio,
    };
}
/** One axis: a bigger map never leaves a gap in the view, a smaller one stays centred. */
export function clampPan(pos, scaled, view, offset) {
    if (scaled <= view) return (view - scaled) / 2 - offset;
    return Math.min(-offset, Math.max(view - scaled - offset, pos));
}
