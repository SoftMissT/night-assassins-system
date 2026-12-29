/**
 * Cerimônia de Vínculo (Armas de Pacto v3.0 — Demônio Único) + Cinematic Fullscreen Urna Video Overlay.
 * Plays systems/night-assassins/assets/media/geXanD_HrPWDFifCiCJ-sg.mp4 on Ritual de Sangue / replay.
 */
import {
    BAPTISMS,
    BLADE_COLORS,
    CEREMONY_INNER_WORLD_CD,
    CEREMONY_WEIGHT_CD,
    URNA_RESPONSES,
    URNA_WEAPONS,
    baptismFromD6,
    bloodRitualPdv,
    colorFromD12,
    intensityFrom3d20,
    postureFromD20,
    triggerFrom3d20,
} from '../core/pacto.mjs';
import { guardActions } from './error-log.mjs';
import { SYSTEM_ID, chatNotice, rollToChat } from './rolls.mjs';
const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const VIDEO_PATH = `systems/${SYSTEM_ID}/assets/media/geXanD_HrPWDFifCiCJ-sg.mp4`;
const SOCKET_EVENT = `system.${SYSTEM_ID}`;
const esc = (t) =>
    String(t ?? '').replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c]
    );
/**
 * Fullscreen cinematic overlay for the Urna blood ritual animation.
 * Broadcasts via Foundry socket when `broadcast` is true so every connected player sees the seal break.
 */
export function playUrnaAnimation({
    title = 'Ritual de Sangue',
    subtitle = 'O selo da Urna se rompe',
    weaponName = '',
    demonName = '',
    broadcast = false,
} = {}) {
    if (broadcast && game?.socket) {
        game.socket.emit(SOCKET_EVENT, {
            type: 'pacto-urna-video',
            title,
            subtitle,
            weaponName,
            demonName,
        });
    }
    return renderUrnaOverlay({
        title,
        subtitle,
        weaponName,
        demonName,
    });
}
/** Encerra o overlay em exibição. Usado quando outro momento o substitui, para a Promise pendente não ficar presa. */
let activeUrnaFinish = null;

function renderUrnaOverlay({ title, subtitle, weaponName, demonName }) {
    return new Promise((resolve) => {
        // Um momento novo (local ou broadcast) substitui o atual. Encerra o anterior antes de remover o DOM:
        // um <video> removido não dispara 'ended', então a Promise antiga ficaria pendente (e a Cerimônia em busy).
        activeUrnaFinish?.();
        document.getElementById('nas-urna-overlay')?.remove();
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const overlay = document.createElement('div');
        overlay.id = 'nas-urna-overlay';
        overlay.className = 'nas-urna-overlay';
        const caption = [weaponName, demonName].filter(Boolean).join(' · ');
        overlay.innerHTML = `
            <div class="nas-urna-stage">
                <video class="nas-urna-video" src="${VIDEO_PATH}" playsinline preload="auto"></video>
                <div class="nas-urna-vignette"></div>
                <div class="nas-urna-caption">
                    <span class="nas-urna-kicker">${esc(caption || 'Câmara das Urnas')}</span>
                    <h2>${esc(title)}</h2>
                    <p>${esc(subtitle)}</p>
                </div>
                <div class="nas-urna-controls">
                    <button type="button" class="nas-urna-btn" data-urna="mute"><i class="fa-solid fa-volume-high"></i> Som</button>
                    <button type="button" class="nas-urna-btn" data-urna="skip"><i class="fa-solid fa-forward"></i> Pular</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);
        const video = overlay.querySelector('video');
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            if (activeUrnaFinish === finish) activeUrnaFinish = null;
            document.removeEventListener('keydown', onKey);
            overlay.classList.add('is-leaving');
            window.setTimeout(
                () => {
                    overlay.remove();
                    resolve();
                },
                reduced ? 80 : 420
            );
        };
        activeUrnaFinish = finish;
        const onKey = (ev) => {
            if (ev.key === 'Escape') finish();
        };
        document.addEventListener('keydown', onKey);
        overlay.querySelector('[data-urna="skip"]')?.addEventListener('click', finish);
        const muteBtn = overlay.querySelector('[data-urna="mute"]');
        muteBtn?.addEventListener('click', () => {
            video.muted = !video.muted;
            muteBtn.innerHTML = video.muted
                ? '<i class="fa-solid fa-volume-xmark"></i> Mudo'
                : '<i class="fa-solid fa-volume-high"></i> Som';
        });
        video.addEventListener('ended', finish, {
            once: true,
        });
        video.addEventListener('error', finish, {
            once: true,
        });
        if (reduced) {
            video.currentTime = 2.5;
            window.setTimeout(finish, 2400);
            return;
        }
        video.play().catch(() => {
            video.muted = true;
            if (muteBtn) muteBtn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i> Mudo';
            video.play().catch(finish);
        });
    });
}
/** Listen for broadcast Pacto Urna animations from GM or other clients. */
export function registerPactoSocket() {
    Hooks.once('ready', () => {
        game.socket?.on(SOCKET_EVENT, (payload) => {
            if (payload?.type === 'pacto-urna-video') {
                renderUrnaOverlay(payload);
            }
        });
    });
}
const STEPS = ['Urna e Demônio', 'Peso e Mundo Interior', 'Ritual de Sangue', 'Cerimônia e Cor'];
/**
 * Custo de PDV do Ritual de Sangue (regra do operador, fora de plans/docs-sistema/): 10% do PDV atual.
 * Cobrado só no primeiro Pacto (stage 0); reabrir a Cerimônia depois não cobra de novo.
 */
function pdvPreview(actor) {
    const current = Math.trunc(Number(actor.system.resources?.pdv?.value) || 0);
    return {
        current,
        after: bloodRitualPdv(current),
        costApplies: (Number(actor.system.pacto?.stage) || 0) === 0,
    };
}
export class PactoCeremonyApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(actor, options = {}) {
        super({
            id: `nas-pacto-ceremony-${actor.id}`,
            ...options,
        });
        this.actor = actor;
        const p = actor.system.pacto ?? {};
        const a = actor.system.alma ?? {};
        this.ceremony = {
            step: 0,
            busy: false,
            weaponName: options.weaponName || p.weaponName || '',
            demonName: options.demonName || p.demonName || '',
            familiarForm: p.familiarForm || '',
            demonWillMod: Number(p.demonWillMod) || 4,
            rupturaCd: Number(p.rupturaCd) || 15,
            aetherion: Boolean(a.aetherion ?? true),
            koe: a.koe || '',
            weightTotal: null,
            weightMode: 'normal',
            urnaResponse: 'escolhido',
            namedLie: false,
            innerWorldTotal: null,
            innerWorldPassed: null,
            declaration: p.declaration || '',
            costlyDeclaration: false,
            ritualPlayed: false,
            postureRoll: null,
            posture: p.posture || '',
            intensityRoll: null,
            intensity: Number(p.intensity) || 0,
            intensityLabel: p.intensityLabel || '',
            triggerRoll: null,
            trigger: p.trigger || '',
            baptismRoll: null,
            baptism: a.baptism || 'comum',
            colorRoll: null,
            color: a.color || '',
        };
    }
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-pacto-ceremony'],
        window: {
            title: 'Cerimônia de Vínculo — O Chamado das Urnas',
            icon: 'fa-solid fa-fire-flame-curved',
            resizable: true,
        },
        position: {
            width: 780,
            height: 'auto',
        },
        actions: guardActions(
            {
                pickUrna: this.#onPickUrna,
                rollWeight: this.#onRollWeight,
                rollInnerWorld: this.#onRollInnerWorld,
                playRitual: this.#onPlayRitual,
                rollCeremony: this.#onRollCeremony,
                rollColor: this.#onRollColor,
                next: this.#onNext,
                back: this.#onBack,
                finish: this.#onFinish,
            },
            'PactoCeremonyApp'
        ),
    };
    static PARTS = {
        body: {
            template: `systems/${SYSTEM_ID}/templates/apps/pacto-ceremony.hbs`,
        },
    };
    get title() {
        return `Cerimônia de Vínculo: ${this.actor.name}`;
    }
    async _prepareContext() {
        const c = this.ceremony;
        return {
            actor: this.actor,
            c,
            steps: STEPS.map((label, i) => ({
                label,
                n: i + 1,
                active: i === c.step,
                done: i < c.step,
            })),
            isStep: Object.fromEntries(STEPS.map((_, i) => [i, i === c.step])),
            first: c.step === 0,
            last: c.step === STEPS.length - 1,
            urnaWeapons: URNA_WEAPONS,
            urnaResponses: Object.values(URNA_RESPONSES).map((r) => ({
                ...r,
                selected: r.id === c.urnaResponse,
            })),
            baptisms: Object.values(BAPTISMS).map((b) => ({
                ...b,
                selected: b.id === c.baptism,
            })),
            colors: Object.values(BLADE_COLORS).map((col) => ({
                ...col,
                selected: col.id === c.color,
            })),
            selectedColor: BLADE_COLORS[c.color] ?? null,
            fdv: this.actor.system.derived?.attributes?.fdv ?? 0,
            weightCd: CEREMONY_WEIGHT_CD,
            innerWorldCd: CEREMONY_INNER_WORLD_CD,
            pdv: pdvPreview(this.actor),
        };
    }
    _onRender(context, options) {
        super._onRender?.(context, options);
        const el = this.element;
        const bind = (selector, key, transform = (v) => v) => {
            el.querySelector(selector)?.addEventListener('change', (ev) => {
                const target = ev.currentTarget;
                this.ceremony[key] =
                    target.type === 'checkbox' ? target.checked : transform(target.value);
                this.render();
            });
        };
        bind('[name="weaponName"]', 'weaponName');
        bind('[name="demonName"]', 'demonName');
        bind('[name="familiarForm"]', 'familiarForm');
        bind('[name="demonWillMod"]', 'demonWillMod', (v) => Number(v) || 0);
        bind('[name="rupturaCd"]', 'rupturaCd', (v) => Math.max(1, Number(v) || 15));
        bind('[name="aetherion"]', 'aetherion');
        bind('[name="koe"]', 'koe');
        bind('[name="urnaResponse"]', 'urnaResponse');
        bind('[name="namedLie"]', 'namedLie');
        bind('[name="declaration"]', 'declaration');
        bind('[name="costlyDeclaration"]', 'costlyDeclaration');
        bind('[name="baptism"]', 'baptism');
        bind('[name="color"]', 'color');
    }
    static async #onPickUrna(event, target) {
        const idx = Number(target.dataset.index);
        const entry = URNA_WEAPONS[idx];
        if (!entry) return;
        this.ceremony.weaponName = entry.weapon;
        this.ceremony.demonName = entry.demon;
        this.render();
    }
    static async #onRollWeight() {
        const c = this.ceremony;
        if (c.busy) return;
        c.busy = true;
        this.render();
        try {
            const fdv = this.actor.system.derived?.attributes?.fdv ?? 0;
            const roll = await rollToChat(
                `1d20 + ${fdv}`,
                this.actor,
                `Cerimônia · Teste do Peso (FDV vs CD ${CEREMONY_WEIGHT_CD})`
            );
            c.weightTotal = roll.total;
            c.weightMode =
                roll.total >= CEREMONY_WEIGHT_CD + 5
                    ? 'vantagem'
                    : roll.total < CEREMONY_WEIGHT_CD
                      ? 'desvantagem'
                      : 'normal';
        } finally {
            c.busy = false;
            this.render();
        }
    }
    static async #onRollInnerWorld() {
        const c = this.ceremony;
        if (c.busy) return;
        c.busy = true;
        this.render();
        try {
            const fdv = this.actor.system.derived?.attributes?.fdv ?? 0;
            let score =
                (c.weightMode === 'vantagem' ? 1 : c.weightMode === 'desvantagem' ? -1 : 0) +
                (c.namedLie ? 1 : 0);
            const die = score > 0 ? '2d20kh1' : score < 0 ? '2d20kl1' : '1d20';
            const roll = await rollToChat(
                `${die} + ${fdv}`,
                this.actor,
                `Cerimônia · Mundo Interior (FDV vs CD ${CEREMONY_INNER_WORLD_CD})`
            );
            c.innerWorldTotal = roll.total;
            c.innerWorldPassed = roll.total >= CEREMONY_INNER_WORLD_CD;
        } finally {
            c.busy = false;
            this.render();
        }
    }
    static async #onPlayRitual() {
        const c = this.ceremony;
        if (c.busy) return;
        c.busy = true;
        this.render();
        try {
            await playUrnaAnimation({
                title: 'Ritual de Sangue',
                subtitle: c.declaration
                    ? `“${c.declaration.slice(0, 90)}”`
                    : 'O sangue desperta a Urna e o selo se rompe.',
                weaponName: c.weaponName,
                demonName: c.demonName,
                broadcast: true,
            });
            c.ritualPlayed = true;
            c.step = 3;
        } finally {
            c.busy = false;
            this.render();
        }
    }
    static async #onRollCeremony() {
        const c = this.ceremony;
        if (c.busy) return;
        c.busy = true;
        this.render();
        try {
            const resp = URNA_RESPONSES[c.urnaResponse] ?? URNA_RESPONSES.escolhido;
            const postureDie =
                resp.postureMode === 'vantagem'
                    ? '2d20kh1'
                    : resp.postureMode === 'desvantagem'
                      ? '2d20kl1'
                      : '1d20';
            const rPosture = await rollToChat(
                postureDie,
                this.actor,
                'Cerimônia · Teste 1: Postura do Demônio'
            );
            const rInt = await rollToChat(
                resp.intensityBonus ? `3d20 + ${resp.intensityBonus}` : '3d20',
                this.actor,
                'Cerimônia · Teste 2: Intensidade do Vínculo (Capacidade inicial)'
            );
            const rTrig = await rollToChat(
                '3d20',
                this.actor,
                'Cerimônia · Teste 3: Gatilho de Despertar'
            );
            c.postureRoll = rPosture.total;
            c.posture = postureFromD20(rPosture.total).name;
            c.intensityRoll = rInt.total;
            const intInfo = intensityFrom3d20(rInt.total);
            c.intensity = rInt.total;
            c.intensityLabel = `${intInfo.name} (+${intInfo.bonus})`;
            c.triggerRoll = rTrig.total;
            c.trigger = triggerFrom3d20(rTrig.total).name;
        } finally {
            c.busy = false;
            this.render();
        }
    }
    static async #onRollColor() {
        const c = this.ceremony;
        if (c.busy) return;
        c.busy = true;
        this.render();
        try {
            const rBap = await rollToChat('1d6', this.actor, 'Forja · Batismo da Lâmina (1d6)');
            const rCol = await rollToChat(
                '1d12',
                this.actor,
                'Primeiro Toque · Cor da Lâmina (1d12)'
            );
            const bap = baptismFromD6(rBap.total);
            const col = colorFromD12(rCol.total);
            c.baptismRoll = rBap.total;
            if (bap) c.baptism = bap.id;
            c.colorRoll = rCol.total;
            if (col) c.color = col.id;
        } finally {
            c.busy = false;
            this.render();
        }
    }
    static async #onNext() {
        if (this.ceremony.busy) return;
        this.ceremony.step = Math.min(STEPS.length - 1, this.ceremony.step + 1);
        this.render();
    }
    static async #onBack() {
        if (this.ceremony.busy) return;
        this.ceremony.step = Math.max(0, this.ceremony.step - 1);
        this.render();
    }
    static async #onFinish() {
        const c = this.ceremony;
        if (c.busy) return;
        if (!c.weaponName.trim() || !c.demonName.trim()) {
            return ui.notifications.warn('Informe o nome da Arma e do Demônio.');
        }
        if (!this.actor.isOwner) {
            return ui.notifications.error('Só o dono da ficha pode concluir a Cerimônia.');
        }
        const marks = [...(this.actor.system.pacto?.relationMarks ?? [])];
        if (c.innerWorldPassed && c.namedLie && !marks.includes('Isca Nomeada')) {
            marks.push('Isca Nomeada');
        }
        if (c.costlyDeclaration && !marks.includes('Declaração')) {
            marks.push('Declaração');
        }
        // Estado lido agora, no momento do registro (não no construtor): o custo só vale se for o primeiro Pacto.
        const pdv = pdvPreview(this.actor);
        const update = {
            'system.alma.aetherion': c.aetherion,
            'system.alma.koe': c.koe.trim(),
            'system.alma.baptism': c.baptism,
            'system.alma.color': c.color,
            'system.alma.integration': Math.max(
                1,
                Number(this.actor.system.alma?.integration) || 1
            ),
            'system.pacto.stage': Math.max(1, Number(this.actor.system.pacto?.stage) || 1),
            'system.pacto.active': false,
            'system.pacto.weaponName': c.weaponName.trim(),
            'system.pacto.demonName': c.demonName.trim(),
            'system.pacto.familiarForm': c.familiarForm.trim(),
            'system.pacto.posture': c.posture,
            'system.pacto.intensity': c.intensity,
            'system.pacto.intensityLabel': c.intensityLabel,
            'system.pacto.trigger': c.trigger,
            'system.pacto.declaration': c.declaration.trim(),
            'system.pacto.relationMarks': marks,
            'system.pacto.demonWillMod': c.demonWillMod,
            'system.pacto.rupturaCd': c.rupturaCd,
        };
        if (pdv.costApplies && pdv.after !== pdv.current) {
            update['system.resources.pdv.value'] = pdv.after;
        }
        await this.actor.update(update);
        const col = BLADE_COLORS[c.color];
        await chatNotice(
            this.actor,
            `<div class="nas-chat-card nas-chat-card--pacto">
                <h3>【Pacto Registrado】 · ${esc(c.weaponName)}</h3>
                <p><strong>Portador:</strong> ${esc(this.actor.name)} · <strong>Demônio Único:</strong> ${esc(c.demonName)}${c.familiarForm ? ` (${esc(c.familiarForm)})` : ''}</p>
                <p><strong>Estágio I — Pacto Inicial:</strong> Postura ${esc(c.posture || '—')} · Intensidade ${esc(c.intensityLabel || String(c.intensity || '—'))} · Gatilho ${esc(c.trigger || '—')}</p>
                <p><strong>Alma da Lâmina:</strong> ${c.aetherion ? 'Aetherion (+1 Acerto) · ' : ''}Cor ${esc(col?.name ?? '—')} · ${esc(BAPTISMS[c.baptism]?.name ?? 'Batismo Comum')}${c.koe ? ` · Koe: ${esc(c.koe)}` : ''}</p>
                ${pdv.costApplies ? `<p><strong>Ritual de Sangue:</strong> PDV ${pdv.current} → <strong>${pdv.after}</strong> (10% do PDV atual)</p>` : ''}
                ${c.declaration ? `<p class="nas-muted">“${esc(c.declaration)}”</p>` : ''}
            </div>`
        );
        await this.close();
    }
}
