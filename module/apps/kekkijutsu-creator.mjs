import {
    KEKKIJUTSU_ACTIONS,
    KEKKIJUTSU_ATTRIBUTES,
    KEKKIJUTSU_CASTING,
    KEKKIJUTSU_DAMAGE,
    KEKKIJUTSU_DICE,
    KEKKIJUTSU_LIMITATIONS,
    KEKKIJUTSU_SCALES,
    KEKKIJUTSU_TYPES,
    KEKKIJUTSU_WOUNDS,
    formatKekkijutsuTemplate,
    kekkijutsuCd,
    kekkijutsuCost,
} from '../core/kekkijutsu.mjs';
import { oniKekkijutsuRank } from '../core/oni.mjs';
import { KEKKIJUTSU_IMG } from '../core/forms-items-sync.mjs';
import { guardActions } from './error-log.mjs';
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const option = (value, label, selected) => ({
    value,
    label,
    selected,
});
export class KekkijutsuCreator extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(actor, options = {}) {
        super({
            id: `nas-kekkijutsu-${actor.id}`,
            ...options,
        });
        this.actor = actor;
    }
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-kekkijutsu-creator'],
        window: {
            title: 'Criador de Kekkijutsu',
            icon: 'fa-solid fa-droplet',
            resizable: true,
        },
        position: {
            width: 880,
            height: 'auto',
        },
        actions: guardActions(
            {
                create: this.#onCreate,
                cancel: this.#onCancel,
            },
            'KekkijutsuCreator'
        ),
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/apps/kekkijutsu-creator.hbs',
        },
    };
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const attrs = this.actor.system.attributes ?? {};
        const value = (id) => Number(attrs[id.toLowerCase()] ?? attrs[id] ?? 0);
        const attributeValues = Object.fromEntries(
            KEKKIJUTSU_ATTRIBUTES.map((id) => [id, value(id)])
        );
        this._attributeValues = attributeValues;
        const rank = oniKekkijutsuRank(this.actor.system.level) ?? '';
        return {
            ...context,
            actor: this.actor,
            rank,
            scales: KEKKIJUTSU_SCALES.map((s) =>
                option(s.id, `${s.name} (CD +${s.cdBonus})`, s.id === 'oni_comum')
            ),
            types: KEKKIJUTSU_TYPES.map((t) => option(t, t, t === 'Dano')),
            wounds: KEKKIJUTSU_WOUNDS.map((w) => option(w, w, w === 'Ira')),
            attributes: KEKKIJUTSU_ATTRIBUTES.map((a) => option(a, a, a === 'FOR')),
            casting: KEKKIJUTSU_CASTING.map((a) => option(a, a, a === 'INT')),
            actions: KEKKIJUTSU_ACTIONS.map((a) => option(a, a, a === 'Ação Especial')),
            dice: KEKKIJUTSU_DICE.map((d) => option(d, d, d === 'd8')),
            damageTypes: [
                option('', 'Sem dano direto', true),
                ...Object.entries(KEKKIJUTSU_DAMAGE).map(([id, d]) => option(id, d.name, false)),
            ],
            limitations: KEKKIJUTSU_LIMITATIONS,
            attributeValues,
            defaultAttributeValue: attributeValues.INT,
        };
    }
    _onRender(context, options) {
        super._onRender(context, options);
        const form = this.element.querySelector('form');
        if (!form) return;
        form.addEventListener('input', () => this.#preview());
        form.addEventListener('change', () => this.#preview());
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#create();
        });
        const casting = form.elements.namedItem('castingAttribute');
        const attributeValue = form.elements.namedItem('attributeValue');
        casting?.addEventListener('change', () => {
            const next = this._attributeValues?.[casting.value];
            if (attributeValue && next !== undefined) {
                attributeValue.value = next;
                this.#preview();
            }
        });
        this.#preview();
    }
    #read() {
        const form = this.element.querySelector('form');
        const fd = new FormData(form);
        const text = (name) => String(fd.get(name) ?? '').trim();
        const num = (name) => Number(fd.get(name)) || 0;
        const limitations = fd.getAll('limitations').map(String);
        const damageType = text('damageType');
        const die = text('die') || 'd4';
        const dice = Math.max(1, num('dice'));
        const cost = kekkijutsuCost({
            damageType,
            die,
            dice,
            extras: num('extras'),
            limitations,
        });
        const scale = KEKKIJUTSU_SCALES.find((s) => s.id === text('scale')) ?? KEKKIJUTSU_SCALES[1];
        const damage = damageType ? `${dice}${die} ${KEKKIJUTSU_DAMAGE[damageType].name}` : '';
        const cd = kekkijutsuCd(num('attributeValue'), scale.id);
        return {
            name: text('name'),
            scale,
            type: text('type'),
            wound: text('wound'),
            attackAttribute: text('attackAttribute'),
            castingAttribute: text('castingAttribute'),
            action: text('action'),
            range: text('range'),
            target: text('target'),
            test: text('test'),
            cd,
            damage,
            effect: text('effect'),
            duration: text('duration'),
            limit: text('limit'),
            counterplay: text('counterplay'),
            signal: text('signal'),
            note: text('note'),
            cost,
            damageType,
            die,
            dice,
            extras: num('extras'),
            limitations,
        };
    }
    #preview() {
        const form = this.element.querySelector('form');
        if (!form) return;
        const fd = new FormData(form);
        const damageType = String(fd.get('damageType') ?? '');
        const die = String(fd.get('die') ?? 'd4');
        const dice = Math.max(1, Number(fd.get('dice')) || 1);
        const limitations = fd.getAll('limitations').map(String);
        const cost = kekkijutsuCost({
            damageType,
            die,
            dice,
            extras: Number(fd.get('extras')) || 0,
            limitations,
        });
        const scale = String(fd.get('scale') ?? 'oni_comum');
        const cd = kekkijutsuCd(Number(fd.get('attributeValue')) || 0, scale);
        const damage = damageType ? `${dice}${die} ${KEKKIJUTSU_DAMAGE[damageType].name}` : '—';
        const set = (key, text) => {
            const el = form.querySelector(`[data-preview="${key}"]`);
            if (el) el.textContent = text;
        };
        set('cost', `${cost} PDK`);
        set('cd', String(cd));
        set('damage', damage);
    }
    static async #onCancel() {
        await this.close();
    }
    static async #onCreate() {
        await this.#create();
    }
    async #create() {
        const data = this.#read();
        if (!data.name) return ui.notifications.warn('Dê um nome ao Kekkijutsu.');
        if (!data.effect) return ui.notifications.warn('Descreva o efeito do Kekkijutsu.');
        if (!this.actor.isOwner)
            return ui.notifications.error('Só o dono da ficha pode criar um Kekkijutsu.');
        const formatted = formatKekkijutsuTemplate({
            ...data,
            scaleName: data.scale.name,
        });
        await this.actor.createEmbeddedDocuments('Item', [
            {
                name: data.name,
                type: 'kekkijutsu',
                img: KEKKIJUTSU_IMG,
                system: {
                    rank: oniKekkijutsuRank(this.actor.system.level) ?? '',
                    cost: data.cost,
                    action: data.action,
                    damage: data.damage,
                    range: data.range,
                    test: data.test,
                    description: '',
                    effect: data.effect,
                    detail: formatted,
                },
            },
        ]);
        ui.notifications.info(
            `Kekkijutsu "${data.name}" criado (${data.cost} PDK, CD ${data.cd}).`
        );
        await this.close();
    }
}
