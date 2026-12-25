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
 * One-line level-up summary for the chat:
 * "PDV 150→169 · PDR 69→75 · Fôlego 6 · Patente Kinoe · Respiração N3 · Mundo Transparente Grau III".
 * `stageLabel` is "Patente" or "Estágio"; `marks` are short extra texts (events, choices), already shortened.
 */
export function levelUpChatLine({ before, after, folego, stageLabel, patente, breathingLevel, marks = [] }) {
    const parts = [
        `PDV ${before.pdv}→${after.pdv}`,
        `PDR ${before.pdr}→${after.pdr}`,
        `Fôlego ${folego}`,
        `${stageLabel} ${patente}`,
        `Respiração N${breathingLevel}`,
        ...marks.filter(Boolean),
    ];
    return parts.join(' · ');
}
