/**
 * Aba "Personagem" do Diário J: o texto completo do personagem de um jogador (marcos, Origem, Dom, classe, Respiração
 * e Formas). Só leitura: nada disto é gravado; tudo sai dos dados do ator. Pure (sem globais do Foundry), testável sob
 * node:test. O caller passa os números já calculados e o nome do Caçador; aqui só se monta a visão.
 *
 * Regra de acesso: jogador vê só o próprio personagem, o atribuído ao usuário; o GM escolhe qualquer Caçador.
 */
import { levelEvents, LEVELS } from './levels.mjs';
import { GIFTS, MAX_SLAYER_LEVEL, ORIGINS, catalogLabel } from './progression.mjs';
import { giftMilestones, originAbilityText } from './origin-texts.mjs';
import { effectHtml } from './effect-text.mjs';
import { classMilestones, findClass } from './classes.mjs';
import { classAbilityRows, originAbilityRows } from './origin-class-abilities.mjs';
import { markdownToHtml } from './journal-markdown.mjs';
import { normalizarMarcos } from './marcos.mjs';
// Catálogo do jogador: já sai de tools/build-metais-j.mjs sem Dom Oculto nem Batismo.
import METAIS_NICHIRIN from '../catalogs/metais-nichirin.json' with { type: 'json' };
export const NICHIRIN_VAZIO = 'Nichirin ainda não forjada';
export const NICHIRIN_METAIS = Object.freeze(METAIS_NICHIRIN.metais ?? []);
export const NICHIRIN_CORES = Object.freeze(METAIS_NICHIRIN.cores ?? []);
/**
 * Tabela de 1d12 da Cor da Nichirin.
 * Fonte: plans/docs-sistema/00 - Sistema/Metal & Cor da Nichirin.md, L50–L54 ("A Cor continua respondendo sozinha (d12 ou escolha do Mestre)")
 * e A Alma da Lâmina - Aetherion e as 12 Cores v3.1.md §2.
 */
export function corPorD12(valor) {
    const n = Math.trunc(Number(valor));
    return NICHIRIN_CORES.find((c) => c.d12 === n) ?? null;
}
/**
 * Texto do metal e da cor da Nichirin do próprio personagem (aba PERSONAGEM do Diário J). Fecha por padrão: só com
 * `isOwner === true` (catálogo do jogador, sem os trechos do Mestre) ou `isGM === true`; fora disso, `{}`. `mestre` é o
 * catálogo integral de module/apps/journal-mestre.mjs e só vale para o GM.
 */
export function nichirinTexto(actor, { isOwner = false, isGM = false, mestre = null } = {}) {
    if (!actor || typeof actor !== 'object') return {};
    const gm = isGM === true;
    if (!gm && (isOwner !== true || actor.isOwner === false)) return {};
    const metais = (gm && mestre?.metais) || NICHIRIN_METAIS;
    const cores = (gm && mestre?.cores) || NICHIRIN_CORES;
    const visivel = (entry) => ({
        ...entry,
        html: markdownToHtml(entry.texto),
    });
    const raw = actor.system?.nichirin ?? actor.nichirin ?? {};
    const metalId = String(raw.metal ?? '').trim();
    const corId = String(raw.cor ?? '').trim();
    const metalEntry = metalId ? metais.find((m) => m.id === metalId) : null;
    const corEntry = corId ? cores.find((c) => c.id === corId) : null;
    const out = {};
    if (metalEntry) {
        out.metal = visivel(metalEntry);
    }
    if (corEntry) {
        out.cor = visivel(corEntry);
    }
    return out;
}
/**
 * Id do Caçador exibido na aba. Jogador: o próprio, se for Caçador existente (selectedId é ignorado). GM: o escolhido,
 * ou o próprio, ou o primeiro Caçador. Sem Caçador, null.
 */
export function pickPersonagemId({
    isGM = false,
    ownId = '',
    selectedId = '',
    slayerIds = [],
} = {}) {
    const known = new Set(slayerIds);
    if (!isGM) return ownId && known.has(ownId) ? ownId : null;
    if (selectedId && known.has(selectedId)) return selectedId;
    if (ownId && known.has(ownId)) return ownId;
    return slayerIds[0] ?? null;
}
const eventRow = (event) => ({
    label: event.label,
    html: effectHtml(event.label),
});
/**
 * Visão da aba para um Caçador. `input`:
 *   name, level, patente, stage (bool), originId, giftId, classId, classRank,
 *   breathing: { name, description } | null, breathingLevel, formRows: linhas de técnica (forms-rows.mjs),
 *   attributes: { int, sab, fdv, pdr } (para as habilidades com número),
 *   isOwner, isGM: quem está lendo. Sem nenhum dos dois `true`, o texto da Nichirin não sai (nichirinTexto).
 * Sem input (null) ou nível 0: { created: false }.
 */
export function personagemView(input) {
    if (!input || !(Number(input.level) >= 1))
        return {
            created: false,
        };
    const level = Number(input.level);
    const origin = input.originId ? ORIGINS[input.originId] : null;
    const classDef = input.classId ? findClass(input.classId) : null;
    const attrs = input.attributes ?? {};
    const origemTexts = [1, 6].map((lvl) => {
        const t = input.originId ? originAbilityText(input.originId, lvl) : null;
        return {
            level: lvl,
            name: lvl === 1 ? (origin?.hab1 ?? '') : (origin?.hab6 ?? ''),
            subtitle: t?.subtitle ?? '',
            unlocked: level >= lvl,
            html: t ? effectHtml(t.text) : '',
        };
    });
    const dom = giftMilestones(input.giftId, level).map((m) => ({
        level: m.level,
        name: m.name,
        unlocked: m.unlocked,
        html: effectHtml(m.text),
    }));
    const classe = classDef
        ? {
              name: classDef.name,
              rank: input.classRank ?? '',
              benefits: classMilestones(input.classId, level).map((entry) => ({
                  name: entry.name,
                  rank: entry.rank,
                  level: entry.level,
                  unlocked: entry.unlocked,
                  replaces: entry.replaces.length > 0,
                  html: effectHtml(entry.summary),
              })),
          }
        : null;
    const breathing = input.breathing
        ? {
              name: input.breathing.name ?? '',
              level: input.breathingLevel ?? 0,
              html: input.breathing.description ? effectHtml(input.breathing.description) : '',
          }
        : null;
    const forms = (input.formRows ?? []).map((row) => ({
        name: row.name,
        action: row.action ?? '',
        cost: row.cost ?? '',
        damage: row.damage ?? '',
        unlocked: row.unlocked !== false,
        html: effectHtml(row.detail || row.effect || ''),
    }));
    const nichirin = nichirinTexto(input, {
        isOwner: input.isOwner,
        isGM: input.isGM,
        mestre: input.mestre,
    });
    const concedidos = normalizarMarcos(input.marcosConcedidos ?? input.marcos).map((m) => ({
        ...m,
        html: m.texto ? effectHtml(m.texto) : '',
    }));
    return {
        created: true,
        name: input.name ?? '',
        level,
        patente: input.patente ?? '',
        stage: Boolean(input.stage),
        origem: origin?.name ?? '',
        classe: classe ? classe.name : '',
        rank: input.classRank ?? '',
        dom: catalogLabel(GIFTS, input.giftId) ?? '',
        marcos: {
            current: level >= 1 ? levelEvents(level).map(eventRow) : [],
            next:
                level < MAX_SLAYER_LEVEL && LEVELS[String(level + 1)]
                    ? {
                          patente: LEVELS[String(level + 1)].patente,
                          events: levelEvents(level + 1).map(eventRow),
                      }
                    : null,
            concedidos,
        },
        origemHabilidades: origemTexts,
        domHabilidades: dom,
        classeBeneficios: classe ? classe.benefits : [],
        abilities: {
            origem: input.originId ? originAbilityRows(input.originId, level) : [],
            classe: input.classId ? classAbilityRows(input.classId, level) : [],
        },
        respiracao: breathing,
        formas: forms,
        nichirin: {
            ...nichirin,
            forjada: Boolean(nichirin.metal || nichirin.cor),
            vazio: NICHIRIN_VAZIO,
        },
        attributes: {
            int: attrs.int ?? 0,
            sab: attrs.sab ?? 0,
            fdv: attrs.fdv ?? 0,
            pdr: attrs.pdr ?? 0,
        },
    };
}
/**
 * Visão da aba Personagem para um Oni atribuído ao usuário: marcos da progressão (com o texto das funções), Origem
 * (passiva e Habilidade 1), Especialização (graus), Kekkijutsu (Itens) e o texto da fonte da Metamorfose (seções 1 a 12).
 * `input` vem de journal-hud.mjs, com os textos já renderizados por effectHtml. Sem nível: { created: false }.
 */
export function oniPersonagemView(input) {
    if (!input || !(Number(input.level) >= 1))
        return {
            created: false,
            isOni: true,
        };
    const concedidos = normalizarMarcos(input.marcosConcedidos ?? input.marcos).map((m) => ({
        ...m,
        html: m.texto ? effectHtml(m.texto) : '',
    }));
    return {
        created: true,
        isOni: true,
        name: input.name ?? '',
        level: Number(input.level),
        origem: input.origin?.name ?? '',
        origin: input.origin ?? null,
        specialization: input.specialization ?? null,
        milestones: input.milestones ?? [],
        marcosConcedidos: concedidos,
        kekkijutsu: input.kekkijutsu ?? [],
        metamorphosis: {
            sections: input.metamorphosisSections ?? [],
        },
    };
}
