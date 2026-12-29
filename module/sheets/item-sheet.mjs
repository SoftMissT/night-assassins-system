/** Item sheet for `weapon` and `gear` (ItemSheetV2). Rules stay in module/core; this only edits fields. */
import { GEAR_CATEGORIES, RARITIES } from '../data/items.mjs';
import { proficientByLegacyName, profileLabel, weaponProficient } from '../core/weapons.mjs';
import { guardActions } from '../apps/error-log.mjs';
import { FORM_ITEM_LABELS } from '../core/forms-item.mjs';
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;
const ATTR = {
    vit: 'VIT',
    dex: 'DEX',
    for: 'FOR',
    car: 'CAR',
    fdv: 'FDV',
    int: 'INT',
    sab: 'SAB',
};
const AREA_LABELS = {
    circulo: 'Círculo',
    linha: 'Linha',
    cone: 'Cone',
};
function formatLevelCost(cost, isGap) {
    if (isGap) return '—';
    if (!cost) return 'Sem custo';
    const parts = [];
    if (cost.pdrVariable) {
        const { min = 0, max, maxAttr, maxMult } = cost.pdrVariable;
        if (max != null) parts.push(`${min}–${max} PDR`);
        else if (maxAttr) parts.push(`${min} PDR até ${maxMult ? `${maxMult}× ` : ''}${maxAttr}`);
        else parts.push(`Variável (mín. ${min} PDR)`);
    } else if (cost.pdr != null) {
        let pdr = `${cost.pdr} PDR`;
        if (cost.pdrCondition === 'sucesso-teste' && cost.pdrSucesso != null) {
            pdr += ` (${cost.pdrSucesso} no sucesso)`;
        }
        parts.push(pdr);
    }
    if (cost.pdv != null) parts.push(`${cost.pdv} PDV`);
    for (const ex of cost.extras ?? []) {
        const label = ex.resource || ex.kind;
        parts.push(ex.all ? `Todo ${label}` : `${ex.amount} ${label}`);
    }
    if (cost.upkeep) {
        parts.push(`+${cost.upkeep.amount} ${cost.upkeep.resource}/${cost.upkeep.per}`);
    }
    return parts.length ? parts.join(' + ') : 'Sem custo';
}
function formatLevelDamage(damageList) {
    if (!Array.isArray(damageList) || !damageList.length) return '';
    return damageList
        .map((d) => {
            const parts = [];
            if (d.weapon) {
                parts.push(
                    d.weapon.mode === 'multiplica'
                        ? `${d.weapon.multiplier}× Dano da Arma`
                        : 'Dano da Arma'
                );
            }
            if (d.dice) parts.push(d.dice);
            if (d.flat) {
                parts.push(parts.length ? `${d.flat > 0 ? '+' : ''}${d.flat}` : `${d.flat}`);
            }
            if (d.attrs?.length) parts.push(`+${d.attrs.join(' + ')}`);
            if (d.perUnit) {
                const maxStr = d.perUnit.max != null ? ` (máx. ${d.perUnit.max})` : '';
                parts.push(`por ${d.perUnit.unit}${maxStr}`);
            }
            if (d.type && d.type !== 'indefinido') {
                parts.push(d.type === 'da-arma' ? '(da arma)' : d.type);
            }
            if (d.scope === 'proximo-ataque') parts.push('no próximo ataque');
            else if (d.scope === 'area') parts.push('em área');
            else if (d.scope === 'contra-ataque') parts.push('no contra-ataque');
            return parts.join(' ');
        })
        .filter(Boolean)
        .join(' · ');
}
function formatTest(test) {
    if (!test || !test.attr) return '';
    const cd = test.cd ?? {};
    const cdParts = [];
    if (cd.base != null) cdParts.push(`${cd.base}`);
    if (cd.attrs?.length) cdParts.push(cd.attrs.join(' + '));
    if (cd.levelHalf) cdParts.push('½ Nível');
    if (cd.fromRoll === 'acerto') cdParts.push('Rolagem de acerto');
    const cdStr = cdParts.length ? `CD ${cdParts.join(' + ')}` : '';
    const outcome =
        test.onSuccess === 'metade'
            ? ' (½ no sucesso)'
            : test.onSuccess === 'evita'
              ? ' (evita no sucesso)'
              : '';
    return `${test.attr}${cdStr ? ` ${cdStr}` : ''}${outcome}`;
}
function formatBuff(b) {
    const valParts = [];
    if (b.dice) valParts.push(b.dice);
    if (b.value) valParts.push(`${b.value > 0 ? '+' : ''}${b.value}`);
    if (b.attr) {
        const attrText = b.attrHalf ? `½ ${b.attr}` : b.attr;
        valParts.push(b.attrNeg ? `-${attrText}` : `+${attrText}`);
    }
    const valStr = valParts.join(' ') || '0';
    const cond = b.condition ? ` (${b.condition})` : '';
    return `${b.stat} ${valStr}${cond}`;
}
function formatLevelEffects(lv) {
    const statuses = [];
    for (const a of lv.apply ?? []) {
        if (!a.status) continue;
        const extra = [a.dice, a.flat ? `${a.flat}/turno` : ''].filter(Boolean).join(' ');
        statuses.push(extra ? `${a.status} (${extra})` : a.status);
    }
    if (lv.remove?.length) statuses.push(`Remove: ${lv.remove.join(', ')}`);
    if (lv.immunity?.length) statuses.push(`Imune: ${lv.immunity.join(', ')}`);
    const buffs = (lv.buff ?? []).map(formatBuff);
    const resources = (lv.resource ?? []).map((r) => {
        const delta = r.gain ? `+${r.gain}` : r.spend ? `-${r.spend}` : '';
        return `${delta ? `${delta} ` : ''}${r.name}`.trim();
    });
    const spatial = [];
    if (lv.range?.m != null) spatial.push(`Alcance ${lv.range.m} m`);
    if (lv.area && lv.area.shape !== 'nenhuma') {
        const shape = AREA_LABELS[lv.area.shape] ?? lv.area.shape;
        const size = lv.area.radius ?? lv.area.length;
        spatial.push(size != null ? `${shape} ${size} m` : shape);
    }
    if (lv.move?.distance != null) spatial.push(`Desloc. ${lv.move.distance} m`);
    if (lv.push != null) {
        spatial.push(lv.push > 0 ? `Empurra ${lv.push} m` : `Puxa ${Math.abs(lv.push)} m`);
    }
    return {
        statuses: statuses.join(', '),
        buffs: buffs.join('; '),
        resources: resources.join('; '),
        rangeArea: spatial.join(' · '),
    };
}
function prepareFormLevels(sys) {
    return (sys.levels ?? []).map((lv) => {
        const isGap = lv.gap === 'intencional';
        const maneuver =
            lv.maneuver?.label && lv.maneuver.label !== sys.maneuver?.label
                ? lv.maneuver.label
                : '';
        const damage = isGap ? '' : formatLevelDamage(lv.damage);
        const applyTest = (lv.apply ?? []).find((a) => a.test?.attr)?.test;
        const tests = isGap ? '' : formatTest(lv.test || applyTest);
        const { statuses, buffs, resources, rangeArea } = isGap
            ? { statuses: '', buffs: '', resources: '', rangeArea: '' }
            : formatLevelEffects(lv);
        const summary = lv.note || '';
        const unresolved = Array.isArray(lv.unresolved) ? lv.unresolved.filter(Boolean) : [];
        return {
            level: lv.level,
            isGap,
            maneuver,
            cost: formatLevelCost(lv.cost, isGap),
            damage,
            tests,
            statuses,
            buffs,
            resources,
            rangeArea,
            summary,
            unresolved,
            hasDetails: Boolean(
                damage ||
                    tests ||
                    statuses ||
                    buffs ||
                    resources ||
                    rangeArea ||
                    summary ||
                    unresolved.length
            ),
        };
    });
}
function preparePassiveEffects(sys) {
    const list = (sys.effects ?? []).map((e) => ({ name: e.name, note: e.note || '' }));
    for (const s of sys.states ?? []) {
        list.push({
            name: `Estado: ${s.name}`,
            note: (s.effects ?? []).map(formatBuff).join('; '),
        });
    }
    for (const r of sys.resources ?? []) {
        const cap = r.cap != null ? ` (máx. ${r.cap})` : '';
        const gains = (r.gains ?? [])
            .map((g) => g.condition || `+${g.amount} (${g.when})`)
            .join('; ');
        list.push({
            name: `Recurso: ${r.name}${cap}`,
            note: gains,
        });
    }
    return list;
}
export class NasItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-item-sheet'],
        actions: guardActions(
            {
                toggleProficient: this._onToggleProficient,
            },
            'NasItemSheet'
        ),
        position: {
            width: 560,
            height: 640,
        },
        window: {
            resizable: true,
        },
        form: {
            submitOnChange: true,
            closeOnSubmit: false,
        },
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/item/item-sheet.hbs',
            scrollable: ['.nas-item-body'],
        },
    };
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const item = this.document;
        const sys = item.system;
        const level = item.actor?.system?.level ?? 1;
        // Proficiency is asked only for weapons of a Slayer; the lock shows when the legacy name already grants it.
        const onSlayer = item.type === 'weapon' && item.actor?.type === 'slayer';
        const isFormData = FORM_ITEM_LABELS[item.type] !== undefined;
        const formLevels = isFormData ? prepareFormLevels(sys) : [];
        const passiveEffects = item.type === 'breathing-passive' ? preparePassiveEffects(sys) : [];
        const comboSteps =
            item.type === 'form-combo'
                ? (sys.steps ?? []).map((st, idx) => ({
                      index: idx + 1,
                      form: st.form,
                      role: st.role || '',
                      note: st.note || '',
                  }))
                : [];
        const formUnresolved = isFormData
            ? (sys.unresolved ?? []).filter(Boolean)
            : [];
        const formNoteText = isFormData ? sys.description || sys.note || '' : '';
        const formNoteHTML = formNoteText
            ? await foundry.applications.ux.TextEditor.implementation.enrichHTML(formNoteText, {
                  relativeTo: item,
              })
            : '';
        return {
            ...context,
            item,
            system: sys,
            editable: this.isEditable,
            isWeapon: item.type === 'weapon',
            isForm: item.type === 'form',
            isFormCombo: item.type === 'form-combo',
            isFormData,
            isKekkijutsu: item.type === 'kekkijutsu',
            formTypeLabel: FORM_ITEM_LABELS[item.type] ?? '',
            formLevels,
            passiveEffects,
            comboSteps,
            formUnresolved,
            formNoteHTML,
            hasFormDetails:
                formLevels.length > 0 || passiveEffects.length > 0 || comboSteps.length > 0,
            isSpecial: item.type === 'weapon' && sys.category === 'especial',
            showProficiency: onSlayer,
            proficient: onSlayer && weaponProficient(item.actor.system, item),
            proficientLocked: onSlayer && proficientByLegacyName(item.actor.system, item),
            categories: Object.entries(GEAR_CATEGORIES).map(([id, c]) => ({
                id,
                label: c.label,
                selected: id === sys.category,
            })),
            // Alcance para a regra de Paralisia (Tipos de Status:209-221): '' segue o tipo da arma (weaponIsMelee).
            reachOptions: [
                {
                    id: '',
                    label: 'Automático (pelo tipo)',
                    selected: !sys.reach,
                },
                {
                    id: 'corpo',
                    label: 'Corpo a corpo',
                    selected: sys.reach === 'corpo',
                },
                {
                    id: 'alcance',
                    label: 'Alcance',
                    selected: sys.reach === 'alcance',
                },
            ],
            rarities: Object.entries(RARITIES).map(([id, label]) => ({
                id,
                label,
                selected: id === sys.rarity,
            })),
            profiles:
                item.type === 'weapon'
                    ? sys.profiles.map((p, i) => ({
                          index: i,
                          name: p.name,
                          damage: profileLabel(sys, p, level),
                          range: p.range,
                          crit: Math.min(20, p.crit ?? sys.crit),
                          attacks: p.attacks,
                          selected: i === sys.profileIndex,
                      }))
                    : [],
            hitAttrs:
                item.type === 'weapon' ? sys.hitAttrs.map((k) => ATTR[k] ?? k).join(' ou ') : '',
            descriptionHTML: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                sys.description ?? '',
                {
                    relativeTo: item,
                }
            ),
        };
    }
    /** Button, not a form field: the sheet submits on change and would write the absent flag as false. */
    static async _onToggleProficient() {
        const item = this.document;
        const actor = item.actor;
        if (!this.isEditable || item.type !== 'weapon' || actor?.type !== 'slayer') return;
        if (proficientByLegacyName(actor.system, item)) return;
        await item.update({
            'system.proficient': !weaponProficient(actor.system, item),
        });
    }
}
