/**
 * Sistema de Pergaminhos (Lua, Sol, Sombras, Tempo) e penalidades da Respiração da Lua.
 * Regra pura, sem Foundry (roda no Node).
 *
 * Fonte: `plans/docs-sistema/03 - Respirações/Respiração da Lua.md` L26-86.
 * Decisão do operador (2026-12-28): Sol, Sombras e Tempo usam a mesma regra de Pergaminhos.
 * Dados persistidos em `flags.night-assassins.pergaminhos[catalogId]`.
 */
import { FORMS, catalogIdOfFormItem } from './breathing.mjs';
export const PERGAMINHO_FLAG_SCOPE = 'night-assassins';
export const PERGAMINHO_FLAG_KEY = 'pergaminhos';
/** Respirações cujas Formas são aprendidas via Pergaminhos e Fragmentos de Conhecimento. */
export const PERGAMINHO_BREATHINGS = Object.freeze(['lua', 'sol', 'sombras', 'tempo']);
/** Cada Forma exige 3 Fragmentos de Conhecimento (Respiração da Lua.md L28). */
export const FRAGMENTOS_POR_FORMA = 3;
/** Atributos permitidos no estudo (L42) e no domínio (L52). */
export const ESTUDO_ATRIBUTOS = Object.freeze(['INT', 'SAB']);
export const DOMINIO_ATRIBUTOS = Object.freeze(['FOR', 'DEX', 'VIT']);
/** Penalidades da Respiração da Lua (L66-86). */
export const LIMITE_FORMAS_HUMANAS_LUA = 3;
export const FORMA_PROIBIDA_LUA_CD_VIT = 12;
export const FORMA_PROIBIDA_LUA_PDV_FORMULA = '1d6';
export const FORMA_PROIBIDA_LUA_PENALIDADE_DEX = -2;
const CATALOGO_POR_ID = new Map(
    Object.values(FORMS)
        .flat()
        .map((f) => [f.id, f])
);
const clampInt = (n, min, max) => {
    const v = Math.trunc(Number(n) || 0);
    return Math.min(max, Math.max(min, v));
};
/** Extrai a chave da Respiração a partir de um `catalogId` ("lua_01" -> "lua") ou devolve a própria chave. */
export function breathingDeCatalogId(catalogId) {
    const raw = String(catalogId ?? '')
        .trim()
        .toLowerCase();
    if (!raw) return '';
    const idx = raw.indexOf('_');
    return idx > 0 ? raw.slice(0, idx) : raw;
}
/** Verdadeiro quando a Respiração ou `catalogId` exige aprendizado por Pergaminho. */
export function exigePergaminho(catalogIdOrBreathing) {
    return PERGAMINHO_BREATHINGS.includes(breathingDeCatalogId(catalogIdOrBreathing));
}
/** Motivo mostrado quando nem o catálogo nem o número da Forma identificam o Item. */
export const MOTIVO_SEM_IDENTIFICACAO = 'Forma sem identificação: avise o Mestre';
/**
 * Chave do Pergaminho de um Item: o `catalogId`; sem ele, o número da Forma (`groupKey`, `itemKey`, nome ou `order`)
 * dentro da Respiração; sem Forma correspondente no catálogo, `item:<id>`, que o Mestre pode conceder.
 * Fora das Respirações de Pergaminho devolve só o `catalogId`.
 */
export function idPergaminhoDoItem(item) {
    const sys = item?.system ?? {};
    const direto = catalogIdOfFormItem(sys);
    const breathing = String(sys.breathing ?? '');
    if (direto || !PERGAMINHO_BREATHINGS.includes(breathing)) return direto;
    const daChave = (k) => new RegExp(`^${breathing}\\.(\\d+)(?:\\.|$)`).exec(String(k ?? ''))?.[1];
    const candidatos = [
        daChave(sys.groupKey),
        daChave(sys.itemKey),
        /^(\d+)[ªº]/.exec(String(item?.name ?? '').trim())?.[1],
        item?.type === 'form' ? sys.order : null, // a ordem do combo não é o número da Forma
    ];
    for (const n of candidatos) {
        const id = Number(n) > 0 ? `${breathing}_${String(Number(n)).padStart(2, '0')}` : '';
        if (CATALOGO_POR_ID.has(id)) return id;
    }
    const itemId = item?.id ?? item?._id;
    return itemId ? `item:${itemId}` : '';
}
/** Lê o mapa `{ [catalogId]: { fragmentos, compreendidos, aprendida } }` a partir de um mapa, `actor.flags` ou `actor`. */
function extrairMapa(source) {
    if (!source || typeof source !== 'object') return {};
    if (typeof source.getFlag === 'function') {
        const fromFlag = source.getFlag(PERGAMINHO_FLAG_SCOPE, PERGAMINHO_FLAG_KEY);
        if (fromFlag && typeof fromFlag === 'object') return fromFlag;
    }
    if (source.flags && typeof source.flags === 'object') {
        const nested = source.flags[PERGAMINHO_FLAG_SCOPE]?.[PERGAMINHO_FLAG_KEY];
        if (nested && typeof nested === 'object') return nested;
    }
    const scoped = source[PERGAMINHO_FLAG_SCOPE];
    if (scoped && typeof scoped === 'object' && scoped[PERGAMINHO_FLAG_KEY]) {
        return scoped[PERGAMINHO_FLAG_KEY];
    }
    if (
        source[PERGAMINHO_FLAG_KEY] &&
        typeof source[PERGAMINHO_FLAG_KEY] === 'object' &&
        !('fragmentos' in source[PERGAMINHO_FLAG_KEY])
    ) {
        return source[PERGAMINHO_FLAG_KEY];
    }
    return source;
}
/** CDs definidas pelo Mestre (`cdEstudo`, `cdDominio`): só entram no estado quando são inteiros positivos. */
function cdsDe(v) {
    const out = {};
    for (const k of ['cdEstudo', 'cdDominio']) {
        const n = Math.trunc(Number(v?.[k]) || 0);
        if (n > 0) out[k] = n;
    }
    return out;
}

function clonarMapa(flags) {
    const src = extrairMapa(flags);
    const out = {};
    for (const [k, v] of Object.entries(src)) {
        if (!v || typeof v !== 'object') continue;
        const fragmentos = clampInt(v.fragmentos, 0, FRAGMENTOS_POR_FORMA);
        const compreendidos = clampInt(v.compreendidos, 0, fragmentos);
        const aprendida = Boolean(v.aprendida);
        out[k] = {
            fragmentos,
            compreendidos,
            aprendida,
            ...cdsDe(v),
        };
    }
    return out;
}
/**
 * Estado normalizado de uma Forma no mapa de Pergaminhos.
 * Devolve `{ fragmentos, compreendidos, aprendida }`, mais `cdEstudo` e `cdDominio` quando o Mestre as definiu.
 */
export function estadoForma(flags, catalogId) {
    const id = String(catalogId ?? '').trim();
    const mapa = extrairMapa(flags);
    const raw = id ? mapa[id] : null;
    if (!raw || typeof raw !== 'object') {
        return {
            fragmentos: 0,
            compreendidos: 0,
            aprendida: false,
        };
    }
    const fragmentos = clampInt(raw.fragmentos, 0, FRAGMENTOS_POR_FORMA);
    const compreendidos = clampInt(raw.compreendidos, 0, fragmentos);
    const aprendida = Boolean(raw.aprendida);
    return {
        fragmentos,
        compreendidos,
        aprendida,
        ...cdsDe(raw),
    };
}
/**
 * Concede Fragmentos de Conhecimento para uma Forma (limitado a `FRAGMENTOS_POR_FORMA = 3`).
 * Puro: devolve um novo mapa sem mutar `flags`.
 */
export function concederFragmento(flags, catalogId, quantidade = 1) {
    const id = String(catalogId ?? '').trim();
    const next = clonarMapa(flags);
    if (!id) return next;
    const atual = estadoForma(next, id);
    const ganho = Math.max(0, Math.trunc(Number(quantidade) || 0));
    const fragmentos = clampInt(atual.fragmentos + ganho, 0, FRAGMENTOS_POR_FORMA);
    next[id] = {
        ...atual,
        fragmentos,
        compreendidos: Math.min(atual.compreendidos, fragmentos),
        aprendida: atual.aprendida,
    };
    return next;
}
/**
 * Grava as CDs do Mestre para o estudo e o domínio de uma Forma. Valor ausente, vazio ou menor que 1 mantém a anterior.
 * Puro: devolve um novo mapa sem mutar `flags`.
 */
export function definirCds(flags, catalogId, { cdEstudo, cdDominio } = {}) {
    const id = String(catalogId ?? '').trim();
    const next = clonarMapa(flags);
    if (id)
        next[id] = {
            ...estadoForma(next, id),
            ...cdsDe({
                cdEstudo,
                cdDominio,
            }),
        };
    return next;
}
/**
 * Registra o resultado do interlúdio de Estudar e Decifrar (INT ou SAB contra CD do Mestre, L38-46).
 * Sucesso: compreende +1 Fragmento (se houver Fragmento ainda não compreendido).
 * Falha: mantém o estado sem avançar.
 */
export function registrarEstudo(flags, catalogId, sucesso) {
    const id = String(catalogId ?? '').trim();
    const next = clonarMapa(flags);
    if (!id) return next;
    const atual = estadoForma(next, id);
    const compreendidos =
        sucesso && atual.compreendidos < atual.fragmentos
            ? Math.min(atual.fragmentos, atual.compreendidos + 1)
            : atual.compreendidos;
    next[id] = {
        ...atual,
        fragmentos: atual.fragmentos,
        compreendidos,
        aprendida: atual.aprendida,
    };
    return next;
}
/**
 * Registra o resultado do interlúdio de Dominar a Forma (FOR, DEX ou VIT contra CD do Mestre, L48-58).
 * Só aprende se `sucesso === true` e já compreendeu os 3 Fragmentos.
 * Aprender uma Forma não concede acesso automático às demais (L58).
 */
export function registrarDominio(flags, catalogId, sucesso) {
    const id = String(catalogId ?? '').trim();
    const next = clonarMapa(flags);
    if (!id) return next;
    const atual = estadoForma(next, id);
    const aprendida =
        atual.aprendida || (Boolean(sucesso) && atual.compreendidos >= FRAGMENTOS_POR_FORMA);
    next[id] = {
        ...atual,
        fragmentos: atual.fragmentos,
        compreendidos: atual.compreendidos,
        aprendida,
    };
    return next;
}
/** Nível de Respiração do ator para uma chave de Respiração, ou `null` quando não informado no objeto. */
function nivelRespiracaoDoAtor(actor, breathingKey, breathingLevel) {
    if (
        breathingLevel !== undefined &&
        breathingLevel !== null &&
        Number.isFinite(Number(breathingLevel))
    ) {
        return Number(breathingLevel);
    }
    const sys = actor?.system;
    if (!sys || typeof sys !== 'object') return null;
    const derived = sys.derived;
    if (derived && typeof derived === 'object') {
        if (
            derived.breathing?.key === breathingKey &&
            Number.isFinite(Number(derived.breathingLevel))
        ) {
            return Number(derived.breathingLevel);
        }
        if (
            derived.secondaryBreathing?.key === breathingKey &&
            Number.isFinite(Number(derived.secondaryLevel))
        ) {
            return Number(derived.secondaryLevel);
        }
    }
    if (Number.isFinite(Number(sys.breathingLevel))) return Number(sys.breathingLevel);
    return null;
}
/**
 * Verifica se `actor` pode usar a Forma `catalogId`.
 * - Fora de `PERGAMINHO_BREATHINGS`: sempre `{ ok: true }`.
 * - Dentro de `PERGAMINHO_BREATHINGS`: exige 3 Fragmentos, 3 compreendidos e domínio concluído (`aprendida: true`),
 *   além de continuar respeitando o requisito de Nível de Respiração (L54).
 */
export function podeUsarForma(actor, catalogId, { breathing, requiredLevel, breathingLevel } = {}) {
    const bKey = breathingDeCatalogId(breathing || catalogId);
    if (!exigePergaminho(bKey))
        return {
            ok: true,
        };
    const estado = estadoForma(actor, catalogId);
    if (!estado.aprendida) {
        const id = String(catalogId ?? '').trim();
        if ((!id || id.startsWith('item:')) && !estado.fragmentos) {
            return {
                ok: false,
                motivo: MOTIVO_SEM_IDENTIFICACAO,
            };
        }
        if (estado.fragmentos < FRAGMENTOS_POR_FORMA) {
            return {
                ok: false,
                motivo: `Pergaminho: ${estado.fragmentos}/${FRAGMENTOS_POR_FORMA} Fragmentos`,
            };
        }
        if (estado.compreendidos < FRAGMENTOS_POR_FORMA) {
            return {
                ok: false,
                motivo: `Pergaminho: ${estado.compreendidos}/${FRAGMENTOS_POR_FORMA} Fragmentos compreendidos`,
            };
        }
        return {
            ok: false,
            motivo: 'Pergaminho: 3/3 compreendidos (falta dominar a Forma)',
        };
    }
    const catForm = CATALOGO_POR_ID.get(String(catalogId ?? '').trim());
    const req =
        requiredLevel !== undefined && requiredLevel !== null
            ? Number(requiredLevel)
            : Number(catForm?.requiredBreathingLevel ?? 0);
    const nivelAtor = nivelRespiracaoDoAtor(actor, bKey, breathingLevel);
    if (req > 0 && nivelAtor !== null && nivelAtor < req) {
        return {
            ok: false,
            motivo: `Requer Respiração Nível ${req}`,
        };
    }
    return {
        ok: true,
    };
}
/**
 * Resumo para UI (ficha e `forms-rows.mjs`): selo "Pergaminho x/3" e disponibilidade de Estudar / Dominar.
 */
export function seloPergaminho(flags, catalogId, { breathing } = {}) {
    const bKey = breathingDeCatalogId(breathing || catalogId);
    if (!exigePergaminho(bKey)) {
        return {
            exige: false,
            fragmentos: 0,
            compreendidos: 0,
            aprendida: true,
            selo: '',
            podeEstudar: false,
            podeDominar: false,
        };
    }
    const estado = estadoForma(flags, catalogId);
    return {
        exige: true,
        ...estado,
        selo: estado.aprendida ? '' : `Pergaminho ${estado.fragmentos}/${FRAGMENTOS_POR_FORMA}`,
        podeEstudar: !estado.aprendida && estado.fragmentos > estado.compreendidos,
        podeDominar: !estado.aprendida && estado.compreendidos >= FRAGMENTOS_POR_FORMA,
    };
}
/** Número ordinal (1..16) de uma Forma da Lua pelo `catalogId` (`lua_01`..`lua_16`), ou `null`. */
export function numeroFormaLua(catalogId) {
    const m = /^lua_(\d+)$/i.exec(String(catalogId ?? '').trim());
    if (!m) return null;
    const n = Number(m[1]);
    return n >= 1 && n <= 16 ? n : null;
}
/** Classificação do Conhecimento Lunar (L64-86): `'humana'` (1ª-8ª), `'proibida'` (9ª-16ª) ou `null`. */
export function classificacaoFormaLua(catalogId) {
    const n = numeroFormaLua(catalogId);
    if (n === null) return null;
    return n <= 8 ? 'humana' : 'proibida';
}
export function ehFormaHumanaLua(catalogId) {
    return classificacaoFormaLua(catalogId) === 'humana';
}
export function ehFormaProibidaLua(catalogId) {
    return classificacaoFormaLua(catalogId) === 'proibida';
}
/** Verdadeiro quando o ator é um Exterminador Corrompido. */
export function ehExterminadorCorrompido(actor) {
    return Boolean(
        actor?.system?.originId === 'exterminador_corrompido' ||
        actor?.system?.corrompido === true ||
        actor?.corrompido === true
    );
}
/**
 * Rastreia Formas Humanas diferentes da Lua usadas no mesmo combate (L66-72).
 * Puro: devolve nova lista sem duplicatas. Ignora Formas que não são Humanas da Lua.
 */
export function registrarFormaHumanaLua(usadas = [], catalogId) {
    const lista = Array.isArray(usadas)
        ? [...new Set(usadas.filter((id) => ehFormaHumanaLua(id)))]
        : [];
    const id = String(catalogId ?? '').trim();
    if (ehFormaHumanaLua(id) && !lista.includes(id)) lista.push(id);
    return lista;
}
/**
 * Penalidade ao final do combate por Formas Humanas da Lua (L66-72):
 * 3+ Formas Humanas diferentes no mesmo combate -> 1 Ponto de Exaustão ao final do confronto.
 * Exterminador Corrompido não sofre essa penalidade específica.
 */
export function penalidadeFormasHumanasLua(usadas = [], { corrompido = false } = {}) {
    const distintas = new Set(
        (Array.isArray(usadas) ? usadas : []).filter((id) => ehFormaHumanaLua(id))
    ).size;
    if (corrompido) {
        return {
            aplica: false,
            exaustao: 0,
            distintas,
            isentoCorrompido: true,
        };
    }
    const aplica = distintas >= LIMITE_FORMAS_HUMANAS_LUA;
    return {
        aplica,
        exaustao: aplica ? 1 : 0,
        distintas,
        isentoCorrompido: false,
    };
}
/**
 * Penalidade imediata ao executar uma Forma Proibida da Lua (9ª-16ª, L74-86):
 * - Humano: +1 Exaustão, perde 1d6 PDV que não pode ser reduzido por Resistência,
 *   e realiza teste de VIT contra CD 12 (falha: -2 em DEX até o final do combate).
 * - Exterminador Corrompido: escolhe ignorar `'exaustao'` ou `'pdv'`; o teste de VIT continua necessário.
 * - Ocorre uma vez por execução, independentemente da quantidade de ataques realizados pela Forma (L86).
 */
export function penalidadeFormaProibidaLua(catalogId, { corrompido = false, ignorar = null } = {}) {
    if (!ehFormaProibidaLua(catalogId)) {
        return {
            aplica: false,
            exaustao: 0,
            perdaPdvFormula: null,
            ignoraResistencia: false,
            testeVit: null,
            vezesPorExecucao: 0,
            corrompido: Boolean(corrompido),
            ignorada: null,
            precisaEscolha: false,
        };
    }
    const testeVit = {
        atributo: 'VIT',
        cd: FORMA_PROIBIDA_LUA_CD_VIT,
        falhaPenalidadeDex: FORMA_PROIBIDA_LUA_PENALIDADE_DEX,
        duracao: 'fim-do-combate',
    };
    const escolhaValida = ignorar === 'exaustao' || ignorar === 'pdv' ? ignorar : null;
    const ignoraExaustao = Boolean(corrompido) && escolhaValida === 'exaustao';
    const ignoraPdv = Boolean(corrompido) && escolhaValida === 'pdv';
    return {
        aplica: true,
        exaustao: ignoraExaustao ? 0 : 1,
        perdaPdvFormula: ignoraPdv ? null : FORMA_PROIBIDA_LUA_PDV_FORMULA,
        ignoraResistencia: !ignoraPdv,
        testeVit,
        vezesPorExecucao: 1,
        corrompido: Boolean(corrompido),
        ignorada: corrompido ? escolhaValida : null,
        precisaEscolha: Boolean(corrompido) && escolhaValida === null,
    };
}
/** Resultado do teste de VIT contra CD 12 da Forma Proibida (L80). */
export function resultadoTesteVitFormaProibida(totalVit) {
    const passou = Number(totalVit) >= FORMA_PROIBIDA_LUA_CD_VIT;
    return {
        passou,
        cd: FORMA_PROIBIDA_LUA_CD_VIT,
        penalidadeDex: passou ? 0 : FORMA_PROIBIDA_LUA_PENALIDADE_DEX,
        duracao: 'fim-do-combate',
    };
}
