/**
 * Bonus reminders ("lembretes"), pure. Situational modifiers the sheet cannot derive by itself: Vantagem or
 * Desvantagem for the next defense, +2 on the next hit, a passive that grants a bonus on a CD test...
 * Legacy roll-service showed them as `notes` in the roll dialog ("Duro como Aço: Vantagem nesta defesa (gasta ao
 * rolar)"). Here one store on the actor holds both the manual ones and the ones written by passives.
 *
 * Entry: { id, label, scope, channel, mode, bonus, uses, turns, source }
 *  - scope: where it applies (see SCOPES);
 *  - channel: "" = any roll of the scope; "bloqueio" = only that defense (Esquiva is also scope "defesa");
 *  - mode: "" | "vantagem" | "desvantagem";
 *  - bonus: signed term ("+2", "-1", "1d4"); "" for mode-only reminders;
 *  - uses: 0 = stays until removed; N = consumed after N rolls that used it;
 *  - turns: 0 = no clock; N = gone after N starts of its owner's turn (status-ticks `ticksNext` rule);
 *  - source: "manual", the passive that wrote it (passives clean their own entries) or "forma:<id>" (Breathing Form).
 */
import { ticksNext } from './status-ticks.mjs';
export const REMINDER_SCOPES = Object.freeze({
    todos: 'Toda rolagem',
    acerto: 'Acerto',
    defesa: 'Defesa (Bloqueio/Esquiva)',
    teste: 'Testes e perícias',
    iniciativa: 'Iniciativa',
    dano: 'Dano',
});
export const REMINDER_MODES = Object.freeze({
    '': 'Sem modo',
    vantagem: 'Vantagem',
    desvantagem: 'Desvantagem',
});
/** Narrower than the scope, for the one roll that matters ("defesa" also holds Esquiva, which Bloqueio-only skips). */
export const REMINDER_CHANNELS = Object.freeze({
    '': 'Qualquer rolagem do escopo',
    bloqueio: 'Só Bloqueio',
});
/** Scope of a roll from its bonus channel ("acerto", "bloqueio", "percepcaoVisual", ...) or "dano". */
export function scopeOf(channel) {
    if (channel === 'acerto' || channel === 'dano' || channel === 'iniciativa') return channel;
    if (channel === 'bloqueio' || channel === 'esquiva') return 'defesa';
    return 'teste';
}
/**
 * Reminders that apply to a roll scope ("todos" applies everywhere except damage, which only has numbers). A reminder
 * with a `channel` only shows for that channel; without one, `channel` is not asked and nothing changes.
 */
export function matchingReminders(reminders, scope, channel = '') {
    return (reminders ?? []).filter(
        (r) =>
            (r.scope === scope || (r.scope === 'todos' && scope !== 'dano')) &&
            (!r.channel || r.channel === channel)
    );
}
/** Combined effect of the chosen reminders: mode flags and the bonus terms to append. */
export function reminderEffect(chosen) {
    const list = chosen ?? [];
    return {
        advantage: list.some((r) => r.mode === 'vantagem'),
        disadvantage: list.some((r) => r.mode === 'desvantagem'),
        terms: list.map((r) => r.bonus).filter(Boolean),
        labels: list.map((r) => r.label),
    };
}
/** After a roll: limited reminders lose one use and disappear at zero; permanent ones (uses 0) stay. */
export function consumeReminders(reminders, usedIds) {
    const used = new Set(usedIds ?? []);
    return (reminders ?? []).flatMap((r) => {
        if (!used.has(r.id) || !(r.uses > 0)) return [r];
        return r.uses > 1
            ? [
                  {
                      ...r,
                      uses: r.uses - 1,
                  },
              ]
            : [];
    });
}
/** Short text for chips and the dialog: "Vantagem · +2 · 1 uso", "+1 · 2 turnos". */
export function reminderSummary(r) {
    const turns = r.turns > 0 ? `${r.turns} turno${r.turns === 1 ? '' : 's'}` : '';
    const uses = r.uses > 0 ? `${r.uses} uso${r.uses === 1 ? '' : 's'}` : '';
    return [
        r.mode ? REMINDER_MODES[r.mode] : '',
        r.bonus || '',
        turns,
        uses || (turns ? '' : 'permanente'),
    ]
        .filter(Boolean)
        .join(' · ');
}
/**
 * Turn-limited reminders lose one turn at each start of their owner's turn, with the status-ticks rule (`ticksNext`):
 * the ones that reach 0 leave. Reminders without `turns` are kept as they are.
 */
export function tickReminderTurns(reminders) {
    const list = reminders ?? [];
    const next = new Map(ticksNext(list.filter((r) => r.turns > 0)).map((t) => [t.id, t.turns]));
    return list.flatMap((r) => {
        if (!(r.turns > 0)) return [r];
        return next.has(r.id)
            ? [
                  {
                      ...r,
                      turns: next.get(r.id),
                  },
              ]
            : [];
    });
}
/** A combat that ends takes its turn-limited reminders with it (a Form used out of combat never ticks there). */
export const dropTimedReminders = (reminders) => (reminders ?? []).filter((r) => !(r.turns > 0));
