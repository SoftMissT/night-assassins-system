/**
 * Short mechanical summaries for the Slayer sheet and the level-up chat message, pure.
 * Rule prose stays in the Diário J and the compendium; chat and sheet show numbers and short names only.
 */
/** Milestone label without its parenthetical rule note: "Mundo Transparente Grau I (elegível; …)" → "Mundo Transparente Grau I". */
export function shortMilestoneLabel(label) {
    return String(label ?? '')
        .replace(/\s*\([^)]*\)\s*$/, '')
        .trim();
}
/**
 * Numbers the rule text states by itself ("2 PDR", "+2d6", "9m", "3 cargas"), in order of appearance, unique, up to
 * `limit`. Copies what the text says; nothing is computed or invented. Markdown markers are dropped first.
 */
export function ruleNumbers(text, limit = 3) {
    const clean = String(text ?? '').replace(/\*\*|`/g, '');
    const pattern =
        /[+-]?\d+d\d+|\d+\s?(?:PDR|PDV|%|m(?!\p{L})|metros?|cargas?|rodadas?|turnos?|Contatos?)/giu;
    const out = [];
    for (const match of clean.matchAll(pattern)) {
        const phrase = match[0].replace(/\s+/g, ' ').trim();
        if (!out.includes(phrase)) out.push(phrase);
        if (out.length >= limit) break;
    }
    return out;
}
/**
 * Level-up chat card, one short line per item:
 * 1. "PDV 150→169 · PDR 69→75 · Fôlego 6"
 * 2. "Patente Kinoe · Respiração N3"
 * 3..n. one line per mark (choice or milestone), already shortened; empty marks are dropped.
 * `stageLabel` is "Patente" or "Estágio".
 */
export function levelUpChatLines({
    before,
    after,
    folego,
    stageLabel,
    patente,
    breathingLevel,
    marks = [],
}) {
    return [
        `PDV ${before.pdv}→${after.pdv} · PDR ${before.pdr}→${after.pdr} · Fôlego ${folego}`,
        `${stageLabel} ${patente} · Respiração N${breathingLevel}`,
        ...marks.filter(Boolean),
    ];
}
