/**
 * Slayer level-up modal (CÂNONE EVOLUTIVO v0.4: levels 1-20, attributes at 3/7/15/19,
 * capstones at 14/20, fixed PDV/PDR at 16/18). Current PDV/PDR grow by the gain (damage taken is kept).
 */
import {
    ATTRIBUTE_IDS,
    MAX_NATURAL_ATTRIBUTE,
    MAX_SLAYER_LEVEL,
    ORIGINS,
    attributeSnapshots,
    classRank,
    currentAttributes,
    folegoMax,
    giftBonusPerLevel,
    slayerMaxResources,
} from '../core/progression.mjs';
import { giftAttributeBonuses, resolveBonuses } from '../core/bonuses.mjs';
import { CLASSES, findClass } from '../core/classes.mjs';
import { breathingLevel, isStage, levelEvents, patente } from '../core/levels.mjs';
import { levelUpChatLine, shortMilestoneLabel } from '../core/milestone-summary.mjs';
import { escapeHtml } from '../core/journal-data.mjs';
import { chatNotice, rollToChat } from './rolls.mjs';

const { DialogV2 } = foundry.applications.api;
const ATTR_LABELS = {
    vit: 'VIT',
    dex: 'DEX',
    for: 'FOR',
    car: 'CAR',
    fdv: 'FDV',
    int: 'INT',
    sab: 'SAB',
};

/** Maxima for a given level and choices, using the actor's creation values. */
function maxAt(sys, level, progression) {
    const gift = giftAttributeBonuses(sys.gift, level, sys.giftAttr);
    const permanent = Object.fromEntries(
        ATTRIBUTE_IDS.map((id) => [id, sys.attributes[id] + gift[id]])
    );
    const snaps = attributeSnapshots(
        permanent,
        progression.gain3,
        progression.gain7,
        progression.gain13,
        progression.gain15,
        progression.gain19
    );
    const res = slayerMaxResources({
        level,
        origin: sys.originId,
        snapshots: snaps,
        gift: sys.gift,
        level14: progression.level14,
        level20: progression.level20,
        mb2d6: progression.mb2d6,
    });
    const rosa = resolveBonuses({ metal: sys.metal, breathingLevel: breathingLevel(level) })
        .pdrMaximo.total;
    return {
        pdv: res.pdv,
        pdr: res.pdr + rosa,
        folego: folegoMax(currentAttributes(level, snaps).fdv + sys.attributeBonus.fdv),
        snaps,
        permanent,
    };
}

export async function levelUp(actor) {
    const sys = actor.system;
    const from = sys.level;
    if (!actor.isOwner) return ui.notifications.error('Só o dono da ficha pode subir de nível.');
    if (from < 1)
        return ui.notifications.warn('Faça a criação do personagem (nível 0 → 1) primeiro.');
    if (from >= MAX_SLAYER_LEVEL)
        return ui.notifications.info(`Nível máximo do Caçador: ${MAX_SLAYER_LEVEL}.`);
    if (!sys.originId)
        return ui.notifications.warn('A ficha precisa de Origem para calcular PDV/PDR.');
    // A stored Origin removed from the catalog (old vanilla id) has no PDV/PDR rule: the GM re-chooses it first.
    if (!Object.hasOwn(ORIGINS, sys.originId)) {
        return ui.notifications.warn(
            'A Origem desta ficha saiu do catálogo. O Mestre precisa reescolher a Origem em Correções do Mestre antes de subir de nível.'
        );
    }

    const to = from + 1;
    // +1 attribute at 3/7/15/19. Level 13 has none (the vanilla exception was removed); a stored gain13 is kept as is.
    const needGain = [3, 7, 15, 19].includes(to);
    const needClass = to === 4 && !sys.classId;
    const need14 = to === 14;
    const need20 = to === 20;
    // Mestre de Batalha Rank S (§6.4): 2d6 rolled once, at level 11, flat on the PDV maximum.
    const needMb = to === 11 && sys.classId === 'classe_mb' && !(sys.progression.mb2d6 > 0);

    const before = maxAt(sys, from, sys.progression);
    const preview = maxAt(sys, to, sys.progression);
    const current = currentAttributes(from, before.snaps);
    const gainOptions = ATTRIBUTE_IDS.filter((id) => current[id] < MAX_NATURAL_ATTRIBUTE);
    if (needGain && !gainOptions.length) {
        return ui.notifications.warn(
            'Todos os atributos estão no limite natural 7; nenhum +1 é possível.'
        );
    }

    const rank = classRank(to);
    // Levels 5 and 9 have no catalog milestones: skip the list/paragraph instead of rendering it empty.
    const events = levelEvents(to);
    const stageLabel = isStage(to) ? 'Estágio' : 'Patente';
    const giftNote =
        sys.gift === 'tsuyoi' && (to === 6 || to === 12)
            ? `<p>Tsuyoi sobe para +${giftBonusPerLevel('tsuyoi', to).pdv} PDV por nível, retroativo.</p>`
            : '';
    const fixedNote =
        to === 16
            ? `<p><strong>Bônus fixo:</strong> +${current.vit * 2} PDV máximo (2 × VIT).</p>`
            : to === 18
              ? `<p><strong>Bônus fixo:</strong> +${current.fdv * 2} PDR máximo (2 × FDV).</p>`
              : '';
    const stageNote =
        to >= 15
            ? `<p class="nas-muted">Extensão 15–20 (v0.3): regras em avaliação mecânica, não homologadas em combate completo.</p>`
            : '';

    const attrSelect = needGain
        ? `<label>+1 permanente (nível ${to})<select name="gain">${gainOptions.map((id) => `<option value="${id}">${ATTR_LABELS[id]} ${current[id]} → ${current[id] + 1}</option>`).join('')}</select></label>`
        : '';
    const classSelect = needClass
        ? `<label>Classe / Especialização (Rank C)<select name="classId">${CLASSES.map(({ id, name }) => `<option value="${id}">${name}</option>`).join('')}</select></label>`
        : '';
    const l14Select = need14
        ? `<label>Escolha permanente do nível 14<select name="level14"><option value="pdv">+VIT×3 PDV (+${current.vit * 3})</option><option value="pdr">+FDV×2 PDR (+${current.fdv * 2})</option></select></label>`
        : '';
    const l20Select = need20
        ? `<label>Escolha permanente do nível 20<select name="level20"><option value="pdv">+VIT×3 PDV (+${current.vit * 3})</option><option value="pdr">+FDV×2 PDR (+${current.fdv * 2})</option></select></label>`
        : '';

    const result = await DialogV2.wait({
        window: { title: `${actor.name}: nível ${from} → ${to}`, icon: 'fa-solid fa-stairs' },
        classes: ['nas-sheet', 'nas-levelup'],
        content: `<div class="nas-levelup-body">
      <p><strong>Ganho de PDV:</strong> +${preview.pdv - before.pdv} · <strong>Ganho de PDR:</strong> +${preview.pdr - before.pdr}${needGain || need14 || need20 ? ' (antes da escolha)' : ''}</p>
      <p><strong>${stageLabel}:</strong> ${patente(from)} → ${patente(to)} · <strong>Respiração:</strong> nível ${breathingLevel(to)}${breathingLevel(to) > breathingLevel(from) ? ' (sobe!)' : ''}</p>
      ${rank ? `<p><strong>Rank da Classe:</strong> ${rank}</p>` : ''}${giftNote}${fixedNote}${stageNote}
      ${needMb ? `<p><strong>Mestre de Batalha Rank S:</strong> ao confirmar, rolam-se <strong>2d6</strong> que entram uma única vez no PDV máximo.</p>` : ''}
      ${events.length ? `<ul class="nas-events">${events.map((e) => `<li><i class="fa-solid fa-flag"></i> ${shortMilestoneLabel(e.label)}</li>`).join('')}</ul>` : ''}
      <div class="nas-fields">${attrSelect}${classSelect}${l14Select}${l20Select}</div>
    </div>`,
        buttons: [
            {
                action: 'up',
                label: `Subir para o nível ${to}`,
                default: true,
                icon: 'fa-solid fa-check',
                callback: (event, button) => {
                    const f = button.form.elements;
                    return {
                        gain: f.gain?.value ?? '',
                        classId: f.classId?.value ?? '',
                        level14: f.level14?.value ?? '',
                        level20: f.level20?.value ?? '',
                    };
                },
            },
            { action: 'cancel', label: 'Cancelar', icon: 'fa-solid fa-xmark' },
        ],
        rejectClose: false,
    });
    if (!result || result === 'cancel') return;

    const progression = { ...sys.progression };
    if (to === 3) progression.gain3 = result.gain;
    if (to === 7) progression.gain7 = result.gain;
    if (to === 15) progression.gain15 = result.gain;
    if (to === 19) progression.gain19 = result.gain;
    if (need14) progression.level14 = result.level14;
    if (need20) progression.level20 = result.level20;
    if (needMb) {
        const roll = await rollToChat(
            '2d6',
            actor,
            'Mestre de Batalha Rank S: +2d6 de PDV máximo (única vez)'
        );
        progression.mb2d6 = roll.total;
    }
    const after = maxAt(sys, to, progression);
    const dPdv = after.pdv - before.pdv;
    const dPdr = after.pdr - before.pdr;
    const update = {
        'system.level': to,
        'system.progression': progression,
        'system.resources.pdv.value': Math.max(0, sys.resources.pdv.value + dPdv),
        'system.resources.pdr.value': Math.max(0, sys.resources.pdr.value + dPdr),
    };
    if (needClass && result.classId) update['system.classId'] = result.classId;
    await actor.update(update);
    // Chat: one mechanical line (numbers, patente, respiração, short milestone names). Rule prose lives in the Diário J.
    const marks = [
        needGain ? `+1 ${ATTR_LABELS[result.gain]}` : null,
        needClass ? `Classe: ${findClass(result.classId)?.name}` : null,
        needMb ? `Mestre de Batalha Rank S: +${progression.mb2d6} PDV` : null,
        rank ? `Rank ${rank}` : null,
        need14 ? `Nível 14: ${result.level14 === 'pdv' ? '+VIT×3 PDV' : '+FDV×2 PDR'}` : null,
        need20 ? `Nível 20: ${result.level20 === 'pdv' ? '+VIT×3 PDV' : '+FDV×2 PDR'}` : null,
        ...events.map((e) => shortMilestoneLabel(e.label)),
    ];
    await chatNotice(
        actor,
        `<div class="nas-chat-card nas-chat-card--levelup"><h3>${escapeHtml(actor.name)} · nível ${to}</h3>
      <p>${levelUpChatLine({
          before,
          after,
          folego: after.folego,
          stageLabel,
          patente: patente(to),
          breathingLevel: breathingLevel(to),
          marks,
      })}</p></div>`
    );
}
