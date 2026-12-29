/**
 * Descer de nível (Slayer e Oni) e Subir do Oni. As contas são puras (core/slayer-levels.mjs e core/oni-levels.mjs);
 * aqui ficam o diálogo de confirmação (nasDialog), a gravação e o card no chat.
 */
import { slayerLevelDownPlan } from '../core/slayer-levels.mjs';
import { oniLevelDownPlan } from '../core/oni-levels.mjs';
import { ONI_MAX_LEVEL } from '../core/oni.mjs';
import { escapeHtml } from '../core/journal-data.mjs';
import { chatNotice, nasDialog, nasConfirm } from './rolls.mjs';
import { ONI_PDV_AUTO_SKIP } from './oni-pdv-auto.mjs';
const { DialogV2 } = foundry.applications.api;
const list = (lines) =>
    lines.length
        ? `<ul class="nas-events">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`
        : '<p class="nas-muted">Nada a desfazer neste nível.</p>';
const warnings = (lines) =>
    lines.map((line) => `<p><strong>Atenção:</strong> ${escapeHtml(line)}</p>`).join('');
/** Linha "rótulo: máximo a → b · atual c → d" de um recurso (valores vêm de `[antes, depois]`). */
const resourceLine = (label, { max, value }) =>
    `<strong>${label} máximo:</strong> ${max[0] ?? '—'} → ${max[1] ?? '—'} · <strong>atual:</strong> ${value[0]} → ${value[1]}`;
/** Confirmação do Descer: o que será desfeito, máximos e valores atuais antes e depois, e avisos. */
async function confirmDown(actor, { from, to, undone, warn, body }) {
    return nasConfirm(
        nasDialog({
            window: {
                title: `${actor.name}: descer de ${from} para ${to}`,
                icon: 'fa-solid fa-angles-down',
            },
            classes: ['nas-sheet', 'nas-levelup'],
            position: {
                width: 460,
            },
            content: `<div class="nas-levelup-body">
      <p><strong>Vai ser desfeito (nível ${from}):</strong></p>${list(undone)}
      ${body}
      ${warnings(warn)}
      <p class="nas-muted">O dano recebido não muda: o atual acompanha o máximo, e subir de novo devolve os mesmos valores.</p>
    </div>`,
            yes: {
                label: `Descer para o nível ${to}`,
                icon: 'fa-solid fa-angles-down',
            },
            no: {
                label: 'Cancelar',
                icon: 'fa-solid fa-xmark',
            },
            rejectClose: false,
        })
    );
}
/** Descer de nível do Caçador: desfaz o último nível pelas escolhas gravadas (plano em core/slayer-levels.mjs). */
export async function levelDown(actor) {
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha pode descer de nível.');
    const plan = slayerLevelDownPlan(actor.system);
    if (!plan.ok) return ui.notifications.warn(plan.reason);
    const { shown } = plan;
    const body = `<p>${resourceLine('PDV', shown.pdv)}</p><p>${resourceLine('PDR', shown.pdr)}</p><p>${resourceLine('Fôlego', shown.folego)}</p>`;
    const yes = await confirmDown(actor, {
        from: plan.from,
        to: plan.to,
        undone: plan.undone,
        warn: plan.warnings,
        body,
    });
    if (!yes) return;
    await actor.update(plan.update);
    await chatNotice(
        actor,
        `<div class="nas-chat-card nas-chat-card--levelup"><h3>${escapeHtml(actor.name)} · desceu para o nível ${plan.to}</h3>
      <p>PDV ${shown.pdv.max[0]} → ${shown.pdv.max[1]} (atual ${shown.pdv.value[1]}) · PDR ${shown.pdr.max[0]} → ${shown.pdr.max[1]} (atual ${shown.pdr.value[1]})</p>
      ${plan.undone.map((line) => `<p class="nas-chat-mark">Desfeito: ${escapeHtml(line)}</p>`).join('')}</div>`
    );
}
/**
 * Subir de nível do Oni: +1 no nível. O PDV do nível novo é rolado pelo hook de PDV automático (oni-pdv-auto.mjs).
 * Sem diálogo: o Oni não tem escolha por nível além do PDV.
 */
export async function oniLevelUp(actor) {
    const from = Math.trunc(Number(actor.system.level)) || 1;
    if (from >= ONI_MAX_LEVEL)
        return ui.notifications.info(`Nível máximo do Oni: ${ONI_MAX_LEVEL}.`);
    await actor.update({
        'system.level': from + 1,
    });
}
/**
 * Descer de nível do Oni: apaga o PDV rolado do nível removido e recalcula o máximo. Não rola nada
 * (ONI_PDV_AUTO_SKIP). Atributos ganhos no nível ficam para o operador (avisado no diálogo).
 */
export async function oniLevelDown(actor) {
    const plan = oniLevelDownPlan(actor.system);
    if (!plan.ok) return ui.notifications.warn(plan.reason);
    const res = actor.system.resources;
    const pdvNow = plan.update['system.resources.pdv.value'] ?? res.pdv.value;
    const pdkNow = plan.update['system.resources.pdk.value'] ?? res.pdk.value;
    const body = `<p><strong>PDV máximo:</strong> ${res.pdv.max ?? '—'} → ${plan.max.pdv ?? '—'} · <strong>atual:</strong> ${res.pdv.value} → ${pdvNow}</p>
      <p><strong>PDK máximo:</strong> ${res.pdk.max ?? '—'} → ${plan.max.pdk ?? '—'} · <strong>atual:</strong> ${res.pdk.value} → ${pdkNow}</p>`;
    const yes = await confirmDown(actor, {
        from: plan.from,
        to: plan.to,
        undone: plan.undone,
        warn: plan.warnings,
        body,
    });
    if (!yes) return;
    await actor.update(plan.update, {
        [ONI_PDV_AUTO_SKIP]: true,
    });
    await chatNotice(
        actor,
        `<div class="nas-chat-card nas-chat-card--levelup"><h3>${escapeHtml(actor.name)} · desceu para o nível ${plan.to}</h3>
      ${plan.undone.map((line) => `<p class="nas-chat-mark">Desfeito: ${escapeHtml(line)}</p>`).join('')}</div>`
    );
}
