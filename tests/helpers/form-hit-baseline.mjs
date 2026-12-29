/**
 * Regra de acerto ANTERIOR à leitura de texto, congelada (cópia do breathing.mjs antes da mudança de 2026-12-25).
 * Usada só para o teste de regressão e para o relatório antes/depois. Não editar para acompanhar a regra nova.
 */
import { isPassiveForm } from '../../module/core/passives.mjs';
/* ------------------------------------------------ Ficha e chat: manobra, acerto e resumo ------------------------------------------------ */
/** Action type the Form text writes ("Tipo de Manobra: Ataque"), first alternative only; null when the text has none. */
export function formManobraBase(form, entry) {
    const text = [entry?.effect, form?.description].filter(Boolean).join('\n');
    const m = text.match(/Tipo de Manobra:\s*([^\n]+)/i);
    if (!m) return null;
    const first = m[1]
        .replace(/\*\*/g, '')
        .split(/\s*(?:\+|\/|&|\(|,| ou | e\/ou | e )\s*/i)[0]
        .trim();
    return first || null;
}
/** The target defends against a DC (saving throw, Esquiva or Bloqueio): the Form has no attack roll for the user. */
const TARGET_DEFENDS_RE =
    /\b(salvaguarda|resist[êe]ncia|Esquiva|Bloqueio)\b[^.\n]{0,60}\bCD\s*\d+|\bCD\s*\d+[^.\n]{0,60}\b(salvaguarda|resist[êe]ncia|Esquiva|Bloqueio)\b/i;
/**
 * Whether using this Form level rolls acerto before its damage. Rule (operator, 2026-12-25): an active Form that deals
 * damage rolls acerto, unless it is passive, deals automatic damage, or makes the target defend against a DC.
 * `ambiguous` marks a call the catalog does not settle, so the report can list it instead of guessing.
 */
export function formHitRuleBaseline(form, entry) {
    if (!form || !entry)
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'sem Forma',
        };
    if (isPassiveForm(form))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'passiva',
        };
    if (!entry.damage)
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'sem dano',
        };
    const text = [entry.effect, form.description].filter(Boolean).join('\n');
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
    // "Tipo de Manobra: Passiva" sozinho: a própria Forma diz que é passiva, então não rola acerto.
    // "Passiva e ..." / "Passiva & ..." são mistas: seguem com acerto e ficam ambíguas.
    const exactManobra = (text.match(/Tipo de Manobra:\s*([^\n]+)/i)?.[1] ?? '')
        .replace(/\*\*/g, '')
        .replace(/[.;\s]+$/, '')
        .trim();
    if (/^passiva$/i.test(exactManobra))
        return {
            rollsHit: false,
            ambiguous: false,
            reason: 'manobra Passiva',
        };
    const manobra = formManobraBase(form, entry);
    return {
        rollsHit: true,
        ambiguous: !manobra || !/^Ataque/i.test(manobra),
        reason: manobra ? `manobra ${manobra}` : 'manobra não informada',
    };
}
