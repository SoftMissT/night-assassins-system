/**
 * Alteração em lote de PDV, PDR e PDK para tokens selecionados (regra pura, sem API do Foundry).
 *
 * Cada recurso respeita o intervalo [0, max] do ator quando `max` é finito, ou [0, ∞) caso contrário.
 * Slayers não possuem PDK; Onis não possuem PDR.
 */
import { escapeHtml } from './journal-data.mjs';
export const BATCH_RESOURCE_KEYS = Object.freeze(['pdv', 'pdr', 'pdk']);
export const BATCH_RESOURCE_LABELS = Object.freeze({
    pdv: 'PDV',
    pdr: 'PDR',
    pdk: 'PDK',
});
/**
 * Calcula a aplicação de `delta` em `resourceKey` ('pdv' | 'pdr' | 'pdk') para um único ator.
 * Não altera o ator; devolve o plano `{ ok, key, label, before, after, max, delta, path }` ou `{ ok: false, reason }`.
 */
export function aplicarDeltaRecurso(actor, resourceKey, delta) {
    if (!BATCH_RESOURCE_KEYS.includes(resourceKey)) {
        return {
            ok: false,
            reason: `Recurso inválido: ${String(resourceKey ?? '')}.`,
        };
    }
    const step = Math.trunc(Number(delta));
    if (!Number.isFinite(step) || step === 0) {
        return {
            ok: false,
            reason: 'Informe um delta numérico diferente de zero.',
        };
    }
    if (!actor || (actor.type !== 'slayer' && actor.type !== 'oni')) {
        return {
            ok: false,
            reason: 'Tipo de ficha não suportado (apenas Caçador e Oni).',
        };
    }
    if (actor.type === 'slayer' && resourceKey === 'pdk') {
        return {
            ok: false,
            reason: 'Caçador não possui PDK.',
        };
    }
    if (actor.type === 'oni' && resourceKey === 'pdr') {
        return {
            ok: false,
            reason: 'Oni não possui PDR.',
        };
    }
    const res = actor.system?.resources?.[resourceKey];
    if (!res || typeof res !== 'object') {
        return {
            ok: false,
            reason: `Recurso ${BATCH_RESOURCE_LABELS[resourceKey]} indisponível nesta ficha.`,
        };
    }
    const before = Number(res.value) || 0;
    const rawMax = res.max;
    const max =
        rawMax !== null && rawMax !== undefined && Number.isFinite(Number(rawMax))
            ? Math.max(0, Number(rawMax))
            : null;
    const rawAfter = before + step;
    const after = max !== null ? Math.max(0, Math.min(max, rawAfter)) : Math.max(0, rawAfter);
    return {
        ok: true,
        actor,
        key: resourceKey,
        label: BATCH_RESOURCE_LABELS[resourceKey],
        before,
        after,
        max,
        delta: after - before,
        path: `system.resources.${resourceKey}.value`,
    };
}
/**
 * Aplica o mesmo delta a uma lista de atores (ex.: vindos dos tokens controlados na cena, lidos em module/apps).
 * Deduplica referências repetidas do mesmo ator (dois tokens vinculados à mesma ficha).
 */
export function aplicarDeltaEmLote(actors, resourceKey, delta) {
    const label = BATCH_RESOURCE_LABELS[resourceKey] ?? String(resourceKey ?? '');
    const requestedDelta = Math.trunc(Number(delta)) || 0;
    const seen = new Set();
    const applied = [];
    const skipped = [];
    for (const actor of actors ?? []) {
        if (!actor || seen.has(actor)) continue;
        seen.add(actor);
        const res = aplicarDeltaRecurso(actor, resourceKey, delta);
        if (res.ok) {
            applied.push(res);
        } else {
            skipped.push({
                actor,
                name: actor.name ?? 'Desconhecido',
                reason: res.reason,
            });
        }
    }
    return {
        resourceKey,
        label,
        requestedDelta,
        applied,
        skipped,
    };
}
/**
 * Formata o cartão de chat resumindo as alterações em lote.
 */
export function formatarCardLote(resultado) {
    const label = escapeHtml(resultado?.label ?? '');
    const req = Number(resultado?.requestedDelta) || 0;
    const sinal = req > 0 ? `+${req}` : String(req);
    const applied = resultado?.applied ?? [];
    const skipped = resultado?.skipped ?? [];
    const linhas = applied.map((entry) => {
        const nome = escapeHtml(entry.actor?.name ?? 'Ficha');
        const teto = entry.max !== null ? ` / ${entry.max}` : '';
        return `<li><b>${nome}:</b> ${entry.before} → ${entry.after}${teto}</li>`;
    });
    const ignorados = skipped.length
        ? `<p class="nas-muted">Ignorados (${skipped.length}): ${skipped
              .map((s) => `${escapeHtml(s.name)} (${escapeHtml(s.reason)})`)
              .join('; ')}</p>`
        : '';
    const corpo = linhas.length ? `<ul>${linhas.join('')}</ul>` : '<p>Nenhuma ficha alterada.</p>';
    return `<div class="nas-chat-card"><strong>Ajuste em lote (${label} ${sinal})</strong>${corpo}${ignorados}</div>`;
}
