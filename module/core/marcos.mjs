/**
 * Marcos narrativos e de progressão concedidos pelo Mestre (regra pura, sem API do Foundry).
 *
 * Fonte: plans/docs-sistema/08 - Progressão/Progressao dos Cacadores 1-20 v0.4.md.
 * Os marcos de nível do catálogo (levels.mjs / oni-catalog.mjs) não aplicam efeitos mecânicos
 * automáticos fora do Subir de nível; por isso, quando a fonte não define efeito automático,
 * o marco é gravado no registro compatível do personagem (`night-assassins.marcos`).
 */
import { escapeHtml } from './journal-data.mjs';
import { levelEvents } from './levels.mjs';
import { milestoneRows } from './oni-catalog.mjs';
export const MARCOS_FLAG_SCOPE = 'night-assassins';
export const MARCOS_FLAG_KEY = 'marcos';
const text = (value) => String(value ?? '').trim();
const clip = (value, max) => text(value).slice(0, max);
/**
 * Lista os marcos previstos na fonte para o tipo de ator e nível informados.
 * Devolve `[{ id, titulo, texto, nivel, automatico }]`.
 */
export function listarMarcosDoNivel(actorType, level) {
    const lvl = Math.max(0, Math.trunc(Number(level) || 0));
    if (lvl < 1) return [];
    if (actorType === 'slayer') {
        return levelEvents(lvl).map((ev, index) => ({
            id: `slayer-${lvl}-${index + 1}`,
            titulo: clip(ev.label, 140),
            texto: '',
            nivel: lvl,
            automatico: false,
        }));
    }
    if (actorType === 'oni') {
        return milestoneRows(lvl)
            .filter((row) => row.current)
            .map((row, index) => ({
                id: `oni-${lvl}-${index + 1}`,
                titulo: clip(row.name, 140),
                texto: clip(row.summary ?? '', 600),
                nivel: lvl,
                automatico: false,
            }));
    }
    return [];
}
/**
 * Normaliza a lista de marcos gravados na flag do ator.
 * Mantém a ordem original e descarta entradas sem título.
 */
export function normalizarMarcos(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw) {
        if (!item || typeof item !== 'object') continue;
        const titulo = clip(item.titulo, 140);
        if (!titulo) continue;
        const nivel = Math.max(0, Math.trunc(Number(item.nivel) || 0));
        out.push({
            id: clip(item.id, 64) || `marco-${out.length + 1}`,
            titulo,
            texto: clip(item.texto, 2000),
            nivel,
            origem: clip(item.origem, 64) || 'mestre',
            concedidoEm: clip(item.concedidoEm, 40),
        });
    }
    return out;
}
/**
 * Aplica (registra) um marco na lista do personagem.
 * Como os marcos da fonte não definem efeito mecânico automático isolado,
 * grava o registro com título e texto digitados pelo Mestre na flag compatível.
 *
 * Devolve `{ ok: true, automatico: false, registro, marcos }` ou `{ ok: false, reason, marcos }`.
 */
export function aplicarMarco(atuais, entrada = {}) {
    const lista = normalizarMarcos(atuais);
    const titulo = clip(entrada?.titulo, 140);
    if (!titulo) {
        return {
            ok: false,
            reason: 'Informe o título do marco.',
            marcos: lista,
        };
    }
    const nivel = Math.max(0, Math.trunc(Number(entrada?.nivel) || 0));
    const registro = {
        id: clip(entrada?.id, 64) || `marco-${Date.now()}-${lista.length + 1}`,
        titulo,
        texto: clip(entrada?.texto, 2000),
        nivel,
        origem: clip(entrada?.origem, 64) || 'mestre',
        concedidoEm: clip(entrada?.concedidoEm, 40) || new Date().toISOString().slice(0, 10),
    };
    return {
        ok: true,
        automatico: false,
        registro,
        marcos: [...lista, registro],
    };
}
/**
 * Formata o cartão de chat exibindo o marco concedido ao personagem.
 */
export function formatarCardMarco(actorName, registro) {
    const nome = escapeHtml(actorName || 'Personagem');
    const titulo = escapeHtml(registro?.titulo ?? '');
    const nivel =
        Number(registro?.nivel) > 0 ? ` (Nível ${Math.trunc(Number(registro.nivel))})` : '';
    const texto = registro?.texto ? `<p>${escapeHtml(registro.texto)}</p>` : '';
    return `<div class="nas-chat-card"><strong>Marco concedido — ${nome}</strong><p><b>${titulo}</b>${nivel}</p>${texto}</div>`;
}
