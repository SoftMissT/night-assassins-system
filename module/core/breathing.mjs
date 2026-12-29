/**
 * Breathing Forms, pure. Data: module/catalogs/breathings.json, maintained by hand as system data (no generator;
 * names from the rule files). A Form is usable when its required Breathing level ≤ the character's.
 */
import CATALOG from '../catalogs/breathings.json' with { type: 'json' };
import ROTAS_ITEM from '../catalogs/rotas-item.json' with { type: 'json' };
import { ATTRIBUTE_IDS } from './progression.mjs';
import { isPassiveForm } from './passives.mjs';
export const BREATHINGS = Object.freeze(CATALOG.breathings);
export const FORMS = Object.freeze(CATALOG.forms);
/** Formas de catálogo que executam pelo Item tipado (tools/lib/rotas-item.mjs; lista gerada em rotas-item.json). */
const ROTAS_PELO_ITEM = new Set(ROTAS_ITEM.rotas);
/**
 * Patch atual (43 Respirações): todas as 43 Respirações do catálogo entram nas escolhas novas (criação, secundária,
 * select do Mestre) e no compêndio de Formas. Personagem que já tem outra Respiração (homebrew) segue com ela, e
 * nenhum dado salvo é apagado.
 */
export const PATCH_BREATHINGS = Object.freeze([
    'chamas',
    'neve',
    'nevoa',
    'pedra',
    'metal',
    'sangue',
    'magma',
    'nevasca',
    'vento',
    'ameixeira',
    'lua',
    'sol',
    'sombras',
    'tempo',
    'trovao',
    'agua',
    'luz',
    'eclipse',
    'som',
    'tormenta',
    'estrelas',
    'cristal',
    'dragao',
    'besta',
    'tigre',
    'lobo',
    'raposa',
    'serpente',
    'aranha',
    'corvo',
    'macaco',
    'tartaruga',
    'insetos',
    'vagalume',
    'veneno',
    'areia',
    'madeira',
    'grama',
    'cerejeira',
    'flores',
    'tinta',
    'amor',
    'sonhos',
]);
const CATALOG_KEYS = new Set(BREATHINGS.map((b) => b.key));
/**
 * Chave aceita em escolha nova: no patch, ou fora do catálogo (Respiração própria, vazia ou desconhecida não é
 * "fora do patch", senão o homebrew e o vazio viram aviso falso).
 */
export function allowedInPatch(key) {
    const k = String(key ?? '')
        .trim()
        .toLowerCase();
    return !CATALOG_KEYS.has(k) || PATCH_BREATHINGS.includes(k);
}
/** Respiração do catálogo que o patch atual não libera: serve para o aviso "fora do patch atual". */
export function isOutOfPatch(text) {
    const b = findBreathing(text);
    return Boolean(b) && !PATCH_BREATHINGS.includes(b.key);
}
/** Catálogo filtrado ao patch, mais a Respiração já guardada (se for do catálogo), para um valor salvo não sumir da lista. */
export function patchBreathingsFor(stored = '') {
    const current = findBreathing(stored);
    return BREATHINGS.filter((b) => PATCH_BREATHINGS.includes(b.key) || b === current);
}
const norm = (t) =>
    String(t ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
/** "Respiração da Água" / "Água" / "agua" → catalog entry or null. */
export function findBreathing(text) {
    const t = norm(text).replace(/^respiracao\s+(da|do|das|dos|de)\s+/, '');
    return (
        BREATHINGS.find(
            (b) => b.key === t.replace(/[^a-z0-9]+/g, '_') || norm(b.name) === norm(text)
        ) ?? null
    );
}
/** Catalog breathing or the actor's custom one when the stored name matches. */
export function resolveBreathing(text, custom) {
    const name = String(custom?.name ?? '').trim();
    if (name && norm(name) === norm(text) && Array.isArray(custom.forms) && custom.forms.length) {
        return {
            key: 'custom',
            name,
            description: String(custom.description ?? ''),
            forms: custom.forms,
            formsCatalogued: true,
            custom: true,
        };
    }
    return findBreathing(text);
}
/** Action packages offered to custom Forms; mirrors the options used by the catalog. */
export const BREATHING_ACTION_OPTIONS = Object.freeze([
    {
        id: 'unica',
        label: 'Ação Única',
        mode: 'one',
        keys: ['unica'],
    },
    {
        id: 'ataque',
        label: 'Ação de Ataque',
        mode: 'one',
        keys: ['ataque'],
    },
    {
        id: 'especial',
        label: 'Ação Especial',
        mode: 'one',
        keys: ['especial'],
    },
    {
        id: 'movimento',
        label: 'Ação de Movimento',
        mode: 'one',
        keys: ['movimento'],
    },
    {
        id: 'completa',
        label: 'Ação Completa',
        mode: 'one',
        keys: ['completa'],
    },
    {
        id: 'reacao',
        label: 'Reação',
        mode: 'one',
        keys: ['reacao'],
    },
    {
        id: 'livre',
        label: 'Ação Livre',
        mode: 'one',
        keys: ['livre'],
    },
    {
        id: 'ataque_ou_especial',
        label: 'Ataque ou Especial',
        mode: 'or',
        keys: ['ataque', 'especial'],
    },
    {
        id: 'ataque_especial',
        label: 'Ataque + Especial',
        mode: 'and',
        keys: ['ataque', 'especial'],
    },
    {
        id: 'unica_ataque',
        label: 'Única + Ataque',
        mode: 'and',
        keys: ['unica', 'ataque'],
    },
    {
        id: 'especial_completa',
        label: 'Especial + Completa',
        mode: 'and',
        keys: ['especial', 'completa'],
    },
    {
        id: 'ataque_reacao',
        label: 'Ataque / Reação',
        mode: 'or',
        keys: ['ataque', 'reacao'],
    },
    {
        id: 'passiva',
        label: 'Passiva',
        mode: 'one',
        keys: ['passiva'],
    },
]);
const slug = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || 'forma';
/**
 * Validates and normalizes a homebrew Breathing from the creator. No balance
 * judgment: it only guarantees the shape the sheet and combat pipeline expect.
 */
export function normalizeCustomBreathing(data) {
    const errors = [];
    const name = String(data?.name ?? '').trim();
    if (!name) errors.push('Dê um nome à Respiração.');
    const rawForms = Array.isArray(data?.forms) ? data.forms : [];
    if (!rawForms.length) errors.push('Adicione pelo menos uma Forma.');
    const seen = new Set();
    const forms = rawForms.map((raw, index) => {
        const formName = String(raw?.name ?? '').trim();
        if (!formName) errors.push(`Forma ${index + 1}: dê um nome.`);
        if (formName && seen.has(formName.toLowerCase()))
            errors.push(`Forma ${index + 1}: nome repetido.`);
        if (formName) seen.add(formName.toLowerCase());
        const required = Math.max(1, Math.min(10, Number(raw?.requiredBreathingLevel) || 1));
        const action =
            BREATHING_ACTION_OPTIONS.find((a) => a.id === raw?.actionId) ??
            BREATHING_ACTION_OPTIONS[0];
        const baseDamageType = String(raw?.baseDamageType ?? '').trim();
        const levels = (Array.isArray(raw?.levels) ? raw.levels : [])
            .map((level) => ({
                level: Number(level?.level) || 0,
                cost: Math.max(0, Number(level?.cost) || 0),
                damage: String(level?.damage ?? '').trim(),
                effect: String(level?.effect ?? '').trim(),
                status: String(level?.status ?? '').trim(),
                buff: String(level?.buff ?? '').trim(),
            }))
            .filter(
                (level) =>
                    level.level >= 1 &&
                    level.level <= 10 &&
                    (level.cost > 0 || level.damage || level.effect || level.status || level.buff)
            )
            .sort((a, b) => a.level - b.level);
        if (!levels.length) errors.push(`Forma ${index + 1}: preencha pelo menos um nível.`);
        if (levels.some((level) => level.level < required)) {
            errors.push(`Forma ${index + 1}: há nível abaixo do mínimo ${required}.`);
        }
        const damageTypes = baseDamageType
            ? baseDamageType
                  .split(',')
                  .map((type) => type.trim())
                  .filter(Boolean)
            : [];
        return {
            id: `custom_${index + 1}_${slug(formName)}`,
            name: formName,
            nameJp: String(raw?.nameJp ?? '').trim(),
            requiredBreathingLevel: required,
            action: {
                label: action.label,
                mode: action.mode,
                keys: [...action.keys],
            },
            actionId: action.id,
            baseDamageType,
            description: String(raw?.description ?? '').trim(),
            requirement: String(raw?.requirement ?? '').trim(),
            levels: levels.map((level) => ({
                ...level,
                damageTypes,
            })),
        };
    });
    if (errors.length)
        return {
            ok: false,
            errors,
            value: null,
        };
    return {
        ok: true,
        errors: [],
        value: {
            name,
            description: String(data?.description ?? '').trim(),
            forms,
        },
    };
}
/**
 * Forms of a breathing for the character's Breathing level. Breathing level N gives access to every level
 * 1..N the Form defines, and the player may use any of them (legacy pipeline only refuses level > breathLevel).
 * `available` lists those levels (Forms may skip levels, e.g. agua_05 starts at 2); `entry` is the highest one.
 */
export function formsFor(source, breathingLevel) {
    const list = Array.isArray(source?.forms)
        ? source.forms
        : (FORMS[typeof source === 'string' ? source : source?.key] ?? []);
    return list.map((f) => {
        const unlocked = f.requiredBreathingLevel <= breathingLevel;
        const available = unlocked
            ? f.levels.filter((l) => l.level <= breathingLevel).sort((a, b) => a.level - b.level)
            : [];
        // Passives are always on (module/core/passives.mjs): listed apart, never "Usar".
        return {
            ...f,
            passive: isPassiveForm(f),
            unlocked: available.length > 0,
            available,
            entry: available.at(-1) ?? null,
        };
    });
}
/** The entry of `level` if the character may use it (defined by the Form and ≤ Breathing level), else null. */
export function formLevel(form, level, breathingLevel) {
    const n = Number(level);
    if (
        !form ||
        !Number.isInteger(n) ||
        n > breathingLevel ||
        form.requiredBreathingLevel > breathingLevel
    )
        return null;
    return form.levels.find((l) => l.level === n) ?? null;
}
/**
 * Damage of a Form level, with its Ferida component apart (Tipos de Dano, "Dano de Ferida como parte de um golpe").
 * The catalog field `wound` names the component: "half" = metade do total, arredondada para cima (Sol); "@for"/"@fdv" =
 * those points inside the total (Magma); dice = the leading term of `damage`, rolled on its own (Pedra: "2d4" of
 * "2d4 + FOR"). `wound` goes to `splitWound`; `woundFormula` is a second roll. Pure-Ferida levels have no `wound` field.
 */
/** Catalog damage text with alternatives ("12d20 + 4 * @for | 12d20 + 4 * @dex"): the player picks one. */
export const damageChoices = (text) =>
    String(text ?? '')
        .split('|')
        .map((part) => part.trim())
        .filter(Boolean);
/** Rótulo do nível sem dano de ataque (cura, teste, redução ou efeito), ou '' quando o nível causa dano. */
export const rotuloSemDano = (kind) =>
    ({
        cura: 'Cura',
        teste: 'Teste',
        reducao: 'Redução',
        utilidade: 'Efeito',
    })[kind] ?? '';
export function formDamage(level, attributes) {
    const formula = damageFormula(level?.damage, attributes);
    const share = level?.wound;
    if (!share || !formula)
        return {
            formula,
            wound: null,
            woundFormula: '',
        };
    if (share === 'half')
        return {
            formula,
            wound: 'half',
            woundFormula: '',
        };
    const part = damageFormula(share, attributes);
    if (!/d/i.test(part))
        return {
            formula,
            wound: Number(part) || 0,
            woundFormula: '',
        };
    return {
        formula: damageFormula(level.damage.replace(share, ''), attributes),
        wound: null,
        woundFormula: part,
    };
}
/**
 * Turns a catalog damage text into a Roll formula with the attribute values in place.
 * "INT + 2d6" → "3 + 2d6"; "2 × INT + 4d6" → "2 * 3 + 4d6". Returns "" when there is no dice/number.
 */
export function damageFormula(text, attributes) {
    let f = String(text ?? '').replace(/×|x(?=\s*@?[A-Za-z])/g, '*');
    // The legacy catalog uses CSB refs ("2d6 + @int"); the rule files use "INT". Accept both.
    for (const id of ATTRIBUTE_IDS)
        f = f.replace(new RegExp(`@?\\b${id}\\b`, 'gi'), String(Number(attributes?.[id]) || 0));
    f = f
        .replace(/[^0-9d+\-*()\s]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^\+\s*/, '') // "+2" = flat bonus damage
        // termo zero (atributo 0) sai: "2d6 + 0" → "2d6"; mas "4d6 + 0 * 2" fica (o zero multiplica, não some).
        .replace(/\s*[+-]\s*0(?![\d.dD])(?!\s*\*)/g, '')
        .replace(/^0\s*\+\s*/, '');
    return /\d/.test(f) && /^[0-9d+\-*()\s]+$/i.test(f) ? f : '';
}
/** Readable damage text for the sheet: "2d6 + @int" → "2d6 + INT". */
export function damageLabel(text) {
    return String(text ?? '').replace(
        new RegExp(`@(${ATTRIBUTE_IDS.join('|')})\\b`, 'gi'),
        (_, id) => id.toUpperCase()
    );
}
/**
 * Ação Completa = 1 Movimento + 1 Ataque (Tipos de ação.md:64-68). Não é uma reserva própria: o grupo que ela gasta é
 * sempre essas duas ações. Desta forma `completa` nunca fica marcada no ator.
 */
const actionGroup = (key) => (key === 'completa' ? ['movimento', 'ataque'] : [key]);
/**
 * Pick the action(s) a Form consumes given which actions are still free. Returns keys to spend, or null if not possible.
 * `and` exige todos os grupos livres; `or` escolhe o primeiro grupo livre; `one` age como `and` quando o grupo é
 * composto (Completa). Nenhum grupo usa `used.completa`: o chip Completa é derivado de Movimento e Ataque.
 */
export function actionsToSpend(action, used) {
    const keys = action?.keys ?? [];
    if (!keys.length || keys.includes('passiva') || keys.includes('livre')) return [];
    const groups = keys.map(actionGroup);
    const free = (group) => group.every((k) => !used[k]);
    if (action.mode === 'or') {
        const pick = groups.find(free);
        return pick ? [...pick] : null;
    }
    if (action.mode === 'and' || groups.some((g) => g.length > 1)) {
        const all = [...new Set(groups.flat())];
        return all.every((k) => !used[k]) ? all : null;
    }
    const pick = groups.find(free);
    return pick ? [...pick] : null;
}
/**
 * Forma do catálogo de um Item. O Último Sacrifício (8º Pacto do Sangue) tem dois Itens com o mesmo groupKey; o gerador
 * casa o catálogo por ordem e errou o Modo I (sangue_09, que é o Sacrifício) e deixou o Modo II sem catálogo. Pelo nome
 * da variante: "Modo II" é sangue_09 (Sacrifício Escarlate), "Modo I" é sangue_10 (Última Transfusão). Sem variante, vale o catalogId.
 */
export function catalogIdOfFormItem(system) {
    const v = String(system?.variantLabel ?? '');
    if (system?.breathing === 'sangue' && /^Modo II/.test(v)) return 'sangue_09';
    if (system?.breathing === 'sangue' && /^Modo I\b/.test(v)) return 'sangue_10';
    return String(system?.catalogId ?? '');
}
/**
 * Itens cujo `catalogId` só identifica a Forma no Pergaminho. São variações (Valsa Veloz, Mortal por Cima) ou Formas que
 * executam pela regra tipada (Clarão do Cerco Lunar, Tik Tak, Vício do Relógio): nome, custo, dano e execução vêm do Item.
 */
// vento.1.1 (Redemoinho Escalável): custo variável (PDR investido, 2d6 por PDR) que só o caminho do Item executa
// (form-item-use.mjs). O catálogo não tem campo de investimento e cobrava 0 PDR.
const EXECUTA_PELO_ITEM = new Set([
    'lua.11',
    'tempo.1',
    'tempo.8',
    'sol.1.1',
    'sol.5.2',
    'vento.1.1',
]);
/** Forma do catálogo que executa o Item, ou '' quando o Item executa pela regra tipada. */
export function catalogExecIdOf(system) {
    if (EXECUTA_PELO_ITEM.has(String(system?.itemKey ?? ''))) return '';
    const id = catalogIdOfFormItem(system);
    return ROTAS_PELO_ITEM.has(id) ? '' : id;
}
/** Variações: o Item é uma opção a mais e a Forma-base do catálogo continua na lista. */
const VARIACOES_DO_ITEM = new Set(['sol.1.1', 'sol.5.2']);
/** Forma do catálogo que o Item substitui na lista (a mesma Forma, com execução pelo Item), ou '' quando não substitui. */
export function catalogIdSubstituido(system) {
    const key = String(system?.itemKey ?? '');
    if (VARIACOES_DO_ITEM.has(key)) return '';
    if (ROTAS_PELO_ITEM.has(catalogIdOfFormItem(system))) return catalogIdOfFormItem(system);
    return EXECUTA_PELO_ITEM.has(key) && !VARIACOES_DO_ITEM.has(key)
        ? catalogIdOfFormItem(system)
        : '';
}
/** Ação que a Forma gasta em `level` (o nível pode trocar a manobra: Hemodiálise nível 3+ também aceita Reação). */
export const formActionAt = (form, level) => level?.action ?? form?.action ?? null;
/**
 * Alternativas livres de uma ação: cada uma é a lista de chaves que gasta. Com `or` e mais de uma livre, quem usa escolhe
 * (Tipos de ação; Hemodiálise, "à escolha no momento de usar"). Lista vazia = nada livre.
 */
export function actionOptions(action, used) {
    const keys = action?.keys ?? [];
    if (!keys.length || keys.includes('passiva') || keys.includes('livre')) return [[]];
    if (action.mode !== 'or') {
        const spend = actionsToSpend(action, used);
        return spend ? [spend] : [];
    }
    return keys
        .map(actionGroup)
        .filter((g) => g.every((k) => !used[k]))
        .map((g) => [...g]);
}
/* ------------------------------------------------ Acerto: regra anterior (Ataque e Passiva pura) ------------------------------------------------ */
/** The target defends against a DC (saving throw, Esquiva or Bloqueio): the Form has no attack roll for the user. */
const TARGET_DEFENDS_RE =
    /\b(salvaguarda|resist[êe]ncia|Esquiva|Bloqueio)\b[^.\n]{0,60}\bCD\s*\d+|\bCD\s*\d+[^.\n]{0,60}\b(salvaguarda|resist[êe]ncia|Esquiva|Bloqueio)\b/i;
/** Tipo de Manobra exatamente "Passiva" (sem alternativa nem mistura). */
const manobraExata = (text) =>
    (text.match(/Tipo de Manobra:\s*([^\n]+)/i)?.[1] ?? '')
        .replace(/\*\*/g, '')
        .replace(/[.;\s]+$/, '')
        .trim();
/** Regra anterior, mantida como estava: vale para Tipo Ataque e para Passiva pura (ver tests/helpers/form-hit-baseline.mjs). */
function regraAnteriorDeAcerto(text, manobra) {
    if (/dano autom[áa]tico/i.test(text))
        return {
            rollsHit: false,
            ambiguous: true,
            reason: 'dano automático',
        };
    if (TARGET_DEFENDS_RE.test(text))
        return {
            rollsHit: false,
            ambiguous: true,
            reason: 'alvo defende contra CD',
        };
    if (/^passiva$/i.test(manobraExata(text)))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'manobra Passiva',
        };
    return {
        rollsHit: true,
        ambiguous: !manobra || !/^Ataque/i.test(manobra),
        reason: manobra ? `manobra ${manobra}` : 'manobra não informada',
    };
}
/* ------------------------------------------------ Acerto: leitura do texto (demais Formas) ------------------------------------------------ */
/** Texto sem acento, sem ** e com "C.D." como "CD", para casar padrões. */
const plainText = (t) =>
    String(t ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\*\*/g, '')
        .replace(/C\.\s?D\./gi, 'CD');
/** Blocos que descrevem outra técnica (Sinergia, Passiva Especial, Nota do Criador): ficam fora da leitura. */
const BLOCO_ALHEIO_RE = /\b(?:Sinergia|Passiva Especial|Nota do Criador)\b[^#]*?(?=#|---|$)/gi;
const frasesDoTexto = (text) =>
    plainText(text)
        .replace(BLOCO_ALHEIO_RE, ' ')
        .split(/(?<=[.!?;])\s+|\n|\||#+|---+/)
        .map((s) => s.trim())
        .filter(Boolean);
/** Negação expressa ligada a acerto ou dano: a Forma causa o dano sem rolar acerto. */
const NEGA_ACERTO = [
    {
        label: 'dano automático',
        re: /\bdano automatico\b/i,
    },
    {
        label: 'acerto automático',
        re: /\bacerto automatico\b|\b(?:acert\w*|atinge\w*)\s+automaticamente\b|\bautomaticamente\s+(?:acert\w*|atinge\w*)\b/i,
    },
    {
        label: 'sem rolagem de acerto',
        re: /\b(?:sem|nenhum(?:\s+outro)?)\s+(?:necessidade\s+de\s+)?(?:(?:nova|outra|qualquer)\s+)?(?:rolagem|rolagens|testes?)\s+(?:de\s+|para\s+)?acert\w*/i,
    },
    {
        label: 'sem rolagem de acerto',
        re: /\bnao\s+(?:requer|exige|precisa|necessita|usa)\s+(?:(?:nova|outra|mais)\s+)?(?:rolagem|rolagens|testes?)\s+(?:de\s+|para\s+)?acert\w*/i,
    },
    {
        label: 'sem rolagem de acerto',
        re: /\bdispensa\s+(?:a\s+|qualquer\s+)?(?:rolagem|rolagens|testes?)\s+(?:de\s+|para\s+)?acert\w*/i,
    },
];
/** Texto que manda o usuário rolar acerto (forma de comando, não bônus nem menção). */
const ROLAR_ACERTO = [
    /\bpara acertar\b[^.;]{0,60}\b(?:role|rola|realiza|faz|usa|rolagem|jogada|e necessaria)\b/i,
    /\brolagem de acerto\s*:/i,
    /\b(?:role|rolar|rola|realiza|realize|faz|faca|usa|use)\s+(?:(?:um|uma|o|a)\s+|\d+\s+)?(?:rolagem\s+de\s+|jogada\s+de\s+)?acertos?\b/i,
    /\be\s+(?:uma?\s+)?rolagem de acerto\b/i,
    /\brolagem de acerto\b[^.;]{0,40}\be\s+(?:feita|necessaria|padrao)\b/i,
    /\bnecessaria?\s+(?:(?:uma|um)\s+)?(?:rolagem|jogada) de acerto\b/i,
    /\brequer\s+(?:(?:uma|um)\s+)?(?:nova\s+)?rolagem de acerto\b/i,
    /\brolagem de ataque (?:padrao|normal)\b/i,
    /\bjogada de acerto\b/i,
    /\brolagem de acerto do usuario\b/i,
    /\bacerto padrao\b/i,
    /\brolagem e acerto\b/i,
];
/** Sujeito que pode ser alvo do teste (a falha dele é que decide o dano). */
const SUJEITO_ALVO =
    /\b(?:alvo|alvos|inimigo|inimigos|criatura|criaturas|eles|elas|atacante|atacantes)\b|\btodos\s+(?:os\s+|as\s+)?(?:inimigos|alvos|criaturas)\b|\btodos\s*\(exceto/i;
const VERBO_DE_TESTE =
    /\b(?:teste|testa|testam|testar|resistencia|salvaguarda|esquiva|bloqueio|rolam|rola|realizam|fazem)\b/i;
const RESULTADO_DE_TESTE =
    /\bCD\b|\bdificuldade\b|\bfalh\w*|\bpass(?:ar|am|arem|a)\b|\bsucesso\b|\bfaz(?:em)? teste\b/i;
/** Teste "de X contra CD" (qualquer alvo), com ou sem número. */
const TESTE_CONTRA_CD =
    /\bteste de (?:resistencia|salvaguarda|vit|dex|for|int|car|fdv|sab)\b[^.;]{0,30}\bcontra\b[^.;]{0,20}\b(?:CD|dificuldade)\b/i;
/** Defesa do alvo contra CD com número (o caso que a regra anterior já reconhecia). */
const DEFESA_CONTRA_CD = /\b(?:salvaguarda|resistencia|esquiva|bloqueio)\b[^.;]{0,60}\bCD\s*\d+/i;
const ALVO_FALHA =
    /\balvos?\s+(?:que\s+)?falh\w*|\bse\s+(?:os?\s+)?(?:alvos?\s+|inimigos?\s+|eles\s+|ele\s+)?falh(?:ar|arem|am|a)\b/i;
/** Rolagem de acerto citada (bônus, modificador ou sinal de que a Forma rola): o teste é efeito extra, não o dano. */
const ACERTO_MENCIONADO =
    /\b(?:rolagens?|rolagem|jogada) de acerto\b|\bacerto padrao\b|\brolar acerto\b/i;
/** Acerto como condição: o teste só existe se o golpe acertar, então não é o teste que decide o dano. */
// "atingido" solto fica de fora: "os inimigos atingidos recebem X" descreve quem a área alcança, não uma condição de
// acerto (chamas_06 L3 tinha o teste de Esquiva da área desligado por essa palavra). Continua condicionando quando é
// o alvo que o golpe atingiu e já faz o teste ("o inimigo atingido testa VIT", vento_10 N4).
const ACERTO_CONDICIONAL =
    /\b(?:se|caso|quando|ao|apos|depois)\b[^.;]{0,40}\b(?:acert\w*|atingi\w*|atinge\w*)\b|\b(?:acertad\w*|atacad\w*)\b|\batingid\w*\s+(?:testa|testam|rola|rolam|faz|fazem|realiza|realizam)\b/i;
/** Campo de dano que pode não ser dano em alvo, ou que soma a outro ataque: a leitura não decide, fica para conferência. */
function motivoDeCampo(text) {
    const t = plainText(text);
    if (
        /\bdano (?:adicional|bonus|extra)\b/i.test(t) &&
        /\bproximo (?:ataque|golpe)\b|\bataques? bem.sucedidos?\b/i.test(t)
    )
        return 'dano somado a outro ataque (texto)';
    if (/\bcura\b|\brecupera\b[^.;]{0,20}\bPDV\b/i.test(t))
        return 'campo damage pode ser cura (texto)';
    if (/\bredu[cz]\w*\s+(?:de\s+)?dano\b|\bdesvi\w*|\brouba\w*|\broubo\b|\bdesarm\w*/i.test(t))
        return 'campo damage pode não ser dano (texto)';
    if (!/\bdano\b/i.test(t)) return 'campo damage sem a palavra dano (texto)';
    return null;
}
/**
 * Efeito de Forma sem dano que o texto tira do acerto, mesmo com Tipo Ataque: buff, defesa, debuff ou área sem ataque.
 * Lista fixada por leitura do texto de cada Forma (2026-12-27); o motivo diz o que o texto faz.
 */
/**
 * Níveis sem dano que a fonte (markdown da Respiração) manda rolar Acerto próprio. A leitura do texto do catálogo não
 * vê o comando (o texto legado não traz a rolagem), então a decisão vem da fonte, nível a nível. Chave: `id#nível`.
 * O Item (src-packs/formas) já rola nesses níveis; o catálogo passa a concordar.
 */
const ACERTO_PROPRIO_FONTE = Object.freeze({
    'neve_02#1':
        'fonte: rolagem de Acerto do usuário contra Esquiva (Respiração da Neve.md, 2ª Forma)',
    'neve_02#2':
        'fonte: rolagem de Acerto do usuário contra Esquiva (Respiração da Neve.md, 2ª Forma)',
    'neve_02#3':
        'fonte: rolagem de Acerto do usuário contra Esquiva (Respiração da Neve.md, 2ª Forma)',
    'neve_02#4':
        'fonte: rolagem de Acerto do usuário contra Esquiva (Respiração da Neve.md, 2ª Forma)',
    'luz_02#1':
        'fonte: rolagem de Acerto contra a Esquiva do inimigo (Respiração da Luz.md, 1ª Forma)',
    'luz_02#2':
        'fonte: rolagem de Acerto contra a Esquiva do inimigo (Respiração da Luz.md, 1ª Forma)',
    'luz_02#3':
        'fonte: rolagem de Acerto contra a Esquiva do inimigo (Respiração da Luz.md, 1ª Forma)',
    'luz_02#4':
        'fonte: rolagem de Acerto contra a Esquiva do inimigo (Respiração da Luz.md, 1ª Forma)',
    'vento_05#1':
        'fonte: Ataque Padrão adicional com acerto próprio (Respiração do Vento.md, 4º Estilo, 1º Uso)',
    'vento_05#2':
        'fonte: Ataque Padrão adicional com acerto próprio (Respiração do Vento.md, 4º Estilo, 1º Uso)',
    'vento_05#3':
        'fonte: Ataque Padrão adicional com acerto próprio (Respiração do Vento.md, 4º Estilo, 1º Uso)',
    'vento_05#4':
        'fonte: Ataque Padrão adicional com acerto próprio (Respiração do Vento.md, 4º Estilo, 1º Uso)',
    'besta_06#3': 'fonte: o ataque deve atingir o inimigo (Respiração da Besta.md, 6ª Presa)',
    'besta_06#4': 'fonte: o ataque deve atingir o inimigo (Respiração da Besta.md, 6ª Presa)',
    'aranha_01#1':
        'fonte: Antes da rolagem de Acerto, o efeito acompanha o ataque realizado (Respiração da Aranha.md, 1º Estilo)',
    'aranha_01#2':
        'fonte: Antes da rolagem de Acerto, o efeito acompanha o ataque realizado (Respiração da Aranha.md, 1º Estilo)',
    'aranha_01#3':
        'fonte: Antes da rolagem de Acerto, o efeito acompanha o ataque realizado (Respiração da Aranha.md, 1º Estilo)',
    'aranha_01#4':
        'fonte: Antes da rolagem de Acerto, o efeito acompanha o ataque realizado (Respiração da Aranha.md, 1º Estilo)',
});
/**
 * Formas com kind (utilidade) que o operador fixou com acerto (tests/form-hit-rule.test.mjs: "sem rolagem" solto). O Item
 * tem attack.roll "nenhum": a divergência fica como pendência de decisão do coordenador, não é resolvida aqui.
 */
const KIND_COM_ACERTO_OPERADOR = Object.freeze({
    flores_01:
        'aprovado pelo operador (form-hit-rule.test): acoplar semente causa 1d6; o Item diz "nenhum" (pendência)',
});
const SEM_ACERTO_REVISADO = Object.freeze({
    // Teste de CAR contra SAB do inimigo; o "ao acertar" do texto é do ataque seguinte, não desta Forma.
    flores_07: 'teste de CAR contra SAB do inimigo (sem acerto próprio)',
    cerejeira_01: 'área sem ataque (círculo de efeito contínuo)',
    madeira_02: 'defesa reativa: o teste é do inimigo quando ele acerta o usuário',
    raposa_09: 'buff: bônus compartilhado com o aliado',
    sol_03: 'defesa: bônus no Bloqueio, sem ataque',
    sonhos_03: 'debuff no ataque do inimigo, sem acerto próprio',
    // Rastreio por Área de Percepção (2 km): área sem ataque, mesmo com Tipo de Manobra Ataque.
    besta_07: 'área sem ataque (rastreio por Área de Percepção)',
});
/** Cura de PDV no texto da Forma: ela recupera, não ataca. */
const CURA_PDV_RE = /\bcura\w*\b[^.;]{0,25}\bPDV\b|\brecupera\w*\b[^.;]{0,25}\bPDV\b/i;
/** "C.D. do Teste de VIT: 10 + CAR": o alvo testa contra CD, então a Forma sem dano não rola acerto. Usa o texto de plainText, que já troca "C.D." por "CD". */
const CD_DO_TESTE_RE = /\bCD\s+do\s+Teste\s+de\s+\w+/i;
/**
 * Decide o acerto pelo texto: frase que casou (trecho) junto com a decisão. Ordem: 1) comando de rolar acerto
 * (acerto, resolvido, ou misto se também houver negação ou teste); 2) negação expressa; 3) alvo que testa e cujo
 * alvo testa contra CD (o teste do alvo decide o dano); 4) o resto: acerto e ambíguo.
 * `semDano`: a Forma não tem dano para o teste decidir, então o teste do alvo conta mesmo sem a palavra "dano".
 */
function classificaTextoDeAcerto(text, manobra, { semDano = false } = {}) {
    const frases = frasesDoTexto(text);
    const negacoes = [];
    const comandos = [];
    const candidatos = [];
    let mencionaAcerto = false;
    frases.forEach((frase) => {
        let resto = frase;
        for (const n of NEGA_ACERTO) {
            if (n.re.test(resto)) {
                negacoes.push({
                    label: n.label,
                    trecho: frase,
                });
                resto = resto.replace(n.re, ' ');
            }
        }
        if (ROLAR_ACERTO.some((re) => re.test(resto))) comandos.push(frase);
        if (ACERTO_MENCIONADO.test(resto)) mencionaAcerto = true;
        const defesaCD = DEFESA_CONTRA_CD.test(frase);
        const teste =
            (SUJEITO_ALVO.test(frase) &&
                VERBO_DE_TESTE.test(frase) &&
                RESULTADO_DE_TESTE.test(frase)) ||
            TESTE_CONTRA_CD.test(frase) ||
            defesaCD ||
            ALVO_FALHA.test(frase);
        if (teste)
            candidatos.push({
                trecho: frase,
                defesaCD,
            });
    });
    // Teste só decide o dano se o texto não condiciona o efeito a acerto nem cita rolagem de acerto (aí é efeito extra),
    // e se o texto diz "dano" (sem a palavra, o teste pode ser de outra coisa: a leitura não decide).
    const temDano = /\bdano\b/i.test(plainText(text));
    const condicionado = mencionaAcerto || frases.some((f) => ACERTO_CONDICIONAL.test(f));
    const testes = condicionado || (!temDano && !semDano) ? [] : candidatos;
    if (comandos.length) {
        // Misto: comando de acerto junto com negação ou teste. O teste conta mesmo que o texto cite rolagem de acerto
        // (o que zera "testes" acima), mas não quando o efeito inteiro é condicionado a acerto (efeito extra).
        const temTesteLivre =
            candidatos.length > 0 && !frases.some((f) => ACERTO_CONDICIONAL.test(f));
        const misto = negacoes.length > 0 || temTesteLivre;
        return {
            rollsHit: true,
            ambiguous: misto,
            reason: misto
                ? 'texto manda acerto e também traz teste ou negação'
                : 'texto manda rolagem de acerto',
            trecho: comandos[0],
        };
    }
    if (negacoes.length)
        return {
            rollsHit: false,
            ambiguous: true,
            reason: negacoes[0].label,
            trecho: negacoes[0].trecho,
        };
    if (testes.length) {
        const reason = testes[0].defesaCD ? 'alvo defende contra CD' : 'alvo testa contra CD';
        return {
            rollsHit: false,
            ambiguous: true,
            reason,
            trecho: testes[0].trecho,
        };
    }
    return {
        rollsHit: true,
        ambiguous: true,
        reason: manobra ? `manobra ${manobra}` : 'manobra não informada',
        trecho: null,
        campo: motivoDeCampo(text),
    };
}
/* ------------------------------------------------ Ficha e chat: manobra, acerto e resumo ------------------------------------------------ */
/** Action type the Form text writes ("Tipo de Manobra: Ataque"), first alternative only; null when the text has none. */
export function formManobra(form, entry) {
    const text = [entry?.effect, form?.description].filter(Boolean).join('\n');
    const m = text.match(/Tipo de Manobra:\s*([^\n]+)/i);
    if (!m) return null;
    const first = m[1]
        .replace(/\*\*/g, '')
        .split(/\s*(?:\+|\/|&|\(|,| ou | e\/ou | e )\s*/i)[0]
        .trim();
    return first || null;
}
/**
 * Herança explícita de texto entre níveis, só onde o texto do próprio nível não permite detecção geral. besta_05 N2-N4
 * não repetem "Alvos que falharem recebem 2d10", que só existe no N1; o teste e a regra valem do N1 (operador, 2026-12-25).
 */
const HERANCA_DE_TEXTO = {
    besta_05: {
        de: 1,
        para: [2, 3, 4],
    },
};
/** Texto que decide o acerto de um nível: o do próprio nível, ou o do nível-fonte quando há herança explícita. */
function textoDoNivel(form, entry) {
    const heranca = HERANCA_DE_TEXTO[form.id];
    const fonte =
        heranca && heranca.para.includes(entry.level)
            ? form.levels?.find((l) => l.level === heranca.de)
            : null;
    return [(fonte ?? entry).effect, form.description].filter(Boolean).join('\n');
}
/**
 * Forma sem dano. Regra (operador, 2026-12-27): "Forma sem dano mas que é ataque também rola acerto", então só Tipo
 * Ataque rola. Dentro dele, o texto que tira o acerto ganha: buff, cura, defesa, debuff, área sem ataque, teste do
 * alvo ou negação. Sem Tipo Ataque, fica sem acerto com o motivo "sem dano", mesmo que o texto cite rolagem de acerto
 * (o padrão de comando dá falso positivo em "não é necessária rolagem de acerto", ver aranha_06).
 */
function semDanoDetail(form, text, manobra) {
    if (!/^Ataque/i.test(manobra ?? ''))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'sem dano',
            trecho: null,
        };
    if (SEM_ACERTO_REVISADO[form.id])
        return {
            rollsHit: false,
            ambiguous: true,
            reason: SEM_ACERTO_REVISADO[form.id],
            trecho: null,
        };
    // Cura só vale se o texto não manda rolar acerto (um efeito de cura dentro de um golpe não tira o golpe).
    const comando = frasesDoTexto(text).some((f) => ROLAR_ACERTO.some((re) => re.test(f)));
    if (!comando && CURA_PDV_RE.test(plainText(text)))
        return {
            rollsHit: false,
            ambiguous: true,
            reason: 'cura de PDV (texto)',
            trecho: null,
        };
    if (!comando && CD_DO_TESTE_RE.test(plainText(text)))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'alvo testa contra CD',
            trecho: null,
        };
    return classificaTextoDeAcerto(text, manobra, {
        semDano: true,
    });
}
/**
 * Acerto de uma Form com o trecho que decidiu. Regra (operador, 2026-12-25): Forma ativa com dano rola acerto,
 * salvo passiva, texto que mande outra coisa (alvo que testa, dano automático, área com teste). O Tipo de Manobra
 * diz qual ação a Forma gasta, não se rola acerto. Passiva pura segue a regra anterior.
 * Tipo Ataque segue a regra anterior, exceto quando a leitura do texto decide outro acerto (aprovado pelo operador:
 * 13 níveis, ver tests/form-hit-rule.test.mjs). Nesse caso vale a leitura inteira; senão, amb e motivo do legado ficam.
 * Sem dano: ver semDanoDetail (regra de 2026-12-27).
 * `ambiguous` marca o que o texto não resolve, para conferência.
 */
export function formHitDetail(form, entry) {
    if (!form || !entry)
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'sem Forma',
            trecho: null,
        };
    if (isPassiveForm(form))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'passiva',
            trecho: null,
        };
    const text = textoDoNivel(form, entry);
    const manobra = formManobra(form, entry);
    const propria = ACERTO_PROPRIO_FONTE[`${form.id}#${entry.level}`];
    if (propria)
        return {
            rollsHit: true,
            ambiguous: false,
            reason: propria,
            trecho: null,
        };
    // Cura, redução, utilidade e teste (kind do catálogo) não têm ataque: o "dano" dessas linhas é quantidade de cura,
    // redução ou dado de teste. Os Itens correspondentes têm attack.roll "nenhum" (conferido em 2026-12-28). Tipo Ataque
    // fica com a regra de 2026-12-27 (corvo_05, Localizar e Reportar, Tipo Ataque: o operador manda rolar).
    if (entry.kind && !/^Ataque/i.test(manobra ?? '') && !KIND_COM_ACERTO_OPERADOR[form.id])
        return {
            rollsHit: false,
            ambiguous: false,
            reason: `kind ${entry.kind}: sem ataque`,
            trecho: null,
        };
    if (!entry.damage) return semDanoDetail(form, text, manobra);
    if (/^passiva$/i.test(manobraExata(text))) {
        return {
            ...regraAnteriorDeAcerto(text, manobra),
            trecho: null,
        };
    }
    if (/^Ataque/i.test(manobra ?? '')) {
        const legado = regraAnteriorDeAcerto(text, manobra);
        const leitura = classificaTextoDeAcerto(text, manobra);
        return leitura.rollsHit !== legado.rollsHit
            ? leitura
            : {
                  ...legado,
                  trecho: null,
              };
    }
    return classificaTextoDeAcerto(text, manobra);
}
/** Leitura do texto para qualquer Form com dano, inclusive Ataque (uso do relatório; a ficha usa formHitRule). */
export function formHitTextDetail(form, entry) {
    if (!form || !entry || !entry.damage) return null;
    const text = textoDoNivel(form, entry);
    return classificaTextoDeAcerto(text, formManobra(form, entry));
}
/** Compatível com a ficha e o chat: { rollsHit, ambiguous, reason }. */
export function formHitRule(form, entry) {
    const { rollsHit, ambiguous, reason } = formHitDetail(form, entry);
    return {
        rollsHit,
        ambiguous,
        reason,
    };
}
/** Hit roll of a Form: 1d20 + the better of FOR/DEX + the Acerto channel (the bare Acerto of the sheet). */
export function formHitFormula(attributes, acertoBonus = 0) {
    const best = Math.max(attributes?.for ?? 0, attributes?.dex ?? 0);
    // Termo zero some da fórmula ("1d20 + 6", não "1d20 + 6 + 0").
    const terms = [best, acertoBonus].filter((n) => Number(n));
    return ['1d20', ...terms.map((n) => (n < 0 ? `- ${-n}` : `+ ${n}`))].join(' ');
}
/**
 * One-line effect for the sheet table and the chat card: the first rule sentence, without the Form header,
 * the "Tipo de Manobra" line or markdown. The full text goes into a collapsed block.
 */
export function formEffectLine(form, entry, limit = 150) {
    const raw = String(entry?.effect || form?.description || '')
        .split('\n')
        .map((l) => l.replace(/\*\*/g, '').trim())
        .filter(Boolean);
    // The catalog starts some texts with the Form's own name (no end punctuation) before the Tipo line.
    if (raw.length > 1 && /Tipo de Manobra:/i.test(raw[1]) && !/[.!?:]$/.test(raw[0])) raw.shift();
    const lines = raw.filter((l) => !/^Tipo de Manobra:/i.test(l) && !/^-{3,}$/.test(l));
    const first = lines[0] ?? '';
    const sentence = first.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? first;
    return sentence.length > limit ? `${sentence.slice(0, limit - 1).trimEnd()}…` : sentence;
}
