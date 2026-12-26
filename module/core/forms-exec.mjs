/**
 * Executor puro das Formas como Itens (fase 3). Dado o nível tipado de um Item e o contexto do ator, devolve um
 * PLANO resolvido: custo a pagar, rolagens a fazer, componentes de dano (com dados já multiplicados pelas unidades),
 * testes com CD calculada, status e recursos a alterar, limites e requisitos. Não rola dados, não lê o Foundry,
 * não altera ator: quem aplica é o adaptador (module/apps/form-item-use.mjs, ainda não ligado).
 *
 * Contexto (`ctx`): `attrs` {FOR, DEX, VIT, FDV, CAR, SAB, INT}; `playerLevel`; `breathingLevel`; `invest` (PDR
 * investido); `weapon` {damage}; `resources` (recursos do PRÓPRIO usuário por chave: 'cristais', 'acertos-forjados',
 * 'fogo-fatuo', 'gotas-de-vida'...); `alvo` (recursos e estados do INIMIGO: {congelar: n, status: [...]}); `estados`
 * (estados do próprio usuário: ['metal-branco']); `escolha` (atributo escolhido, ex.: 'DEX'); `danoInicial` (dano
 * efetivo do ataque que abre a execução); `unlockedBy` (texto da regra escrita que libera um nível acima do Nível de
 * Respiração; nunca libera lacuna). Contexto ausente vira `problem`, nunca zero.
 *
 * Cada mecânica de MECHANICS tem uma entrada em EXECUTORS; `checkLevel` (forms-item.mjs) já garante o payload
 * mínimo, então o executor só resolve o que está escrito no nível. `note` nunca é lido aqui.
 */
import { MECHANICS } from './forms-item.mjs';

const DICE_RE = /^(\d+)d(\d+)$/;

/** Chave de recurso do contexto a partir do nome da ficha ("Acertos Forjados" -> "acertos-forjados"). */
export const keyOf = (name) =>
    String(name ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-');

/** Unidades de `perUnit`: de onde sai a quantidade que multiplica os dados (ex.: PDR investido). */
/** Unidades de Energia em degraus de N pontos (floor). Sem Energia no contexto devolve undefined, que vira problema. */
const energiaEm = (n) => (ctx) => (Number.isInteger(ctx.resources?.energia) ? Math.floor(ctx.resources.energia / n) : undefined);

const UNIT_SOURCE = Object.freeze({
    'pdr-investido': (ctx) => ctx.invest,
    cicatriz: (ctx) => ctx.cicatrizes,
    'ponto-corrente': (ctx) => ctx.corrente,
    'brasa-no-alvo': (ctx) => ctx.brasasAlvo,
    // Mesma fonte do bônus condicionado: ctx.resources (um caminho só para o mesmo recurso).
    'fogo-fatuo': (ctx) => ctx.resources?.['fogo-fatuo'],
    attr: (ctx, d) => ctx.attrs?.[d.attr],
    participante: (ctx) => ctx.participantes,
    // Cristais de Gelo consumidos na execução (Ceifador da Geada: +1d8 por Cristal; 15ª: +2 por Cristal).
    cristal: (ctx) => ctx.resources?.cristais,
    // Acertos acumulados pela 5ª Forma (Forjado na Batalha), usados pela 8ª (+1d8 por acerto, até 4).
    'acerto-forjado': (ctx) => ctx.resources?.['acertos-forjados'],
    // Energia do Trovão em degraus: floor(Energia / N). Sem Energia no contexto, a unidade não existe (vira problema).
    'energia-3': energiaEm(3),
    'energia-5': energiaEm(5),
    'energia-7': energiaEm(7),
    'energia-10': energiaEm(10),
});

const attrValue = (ctx, attr, problems, where) => {
    const v = ctx.attrs?.[attr];
    if (!Number.isInteger(v)) {
        problems.push(`${where}: contexto sem o atributo ${attr}`);
        return 0;
    }
    return v;
};

/** Limite de PDR investido de um custo variável (ex.: 2 × DEX). */
export function investLimit(pdrVariable, ctx) {
    if (!pdrVariable) return null;
    const attr = pdrVariable.maxAttr ? ctx.attrs?.[pdrVariable.maxAttr] : null;
    if (pdrVariable.maxAttr && !Number.isInteger(attr)) return { error: `contexto sem ${pdrVariable.maxAttr}` };
    return { min: pdrVariable.min, max: pdrVariable.maxAttr ? pdrVariable.maxMult * attr : null };
}

/**
 * Extras de custo. `all` = gasta todo o recurso disponível (até `max`); sem o recurso no contexto vira problema.
 */
function resolveExtras(extras, ctx, problems, where) {
    return extras.map((e) => {
        if (!e.all) return { ...e };
        const disponivel = ctx.resources?.[keyOf(e.resource)];
        if (!Number.isInteger(disponivel)) {
            problems.push(`${where}: contexto sem ${e.resource} para gastar todo o recurso`);
            return { ...e, amount: 0 };
        }
        return { ...e, amount: e.max === null ? disponivel : Math.min(disponivel, e.max) };
    });
}

function resolveCost(level, ctx, problems) {
    const c = level.cost;
    let pdr = c.pdr;
    if (c.pdrVariable) {
        const lim = investLimit(c.pdrVariable, ctx);
        if (lim?.error) problems.push(`custo variável: ${lim.error}`);
        const invest = ctx.invest;
        if (!Number.isInteger(invest)) problems.push('custo variável sem PDR investido no contexto');
        else if (lim && invest < lim.min) problems.push(`PDR investido ${invest} abaixo do mínimo ${lim.min}`);
        else if (lim && lim.max !== null && invest > lim.max) problems.push(`PDR investido ${invest} acima do máximo ${lim.max}`);
        pdr = Number.isInteger(invest) ? invest : null;
    }
    return {
        pdr,
        pdrCondition: c.pdrCondition,
        extras: resolveExtras(c.extras, ctx, problems, `${level.mechanic}.cost`),
        upkeep: c.upkeep ? { ...c.upkeep } : null,
        pdv: c.pdv,
    };
}

/**
 * Unidades de `perUnit` (com o mínimo e o teto `max`). Sem perUnit, 1 unidade. Falta de contexto vira problema.
 */
function unitsOf(d, ctx, problems, where) {
    if (!d.perUnit) return 1;
    const src = UNIT_SOURCE[d.perUnit.unit];
    const raw = src ? src(ctx, d.perUnit) : undefined;
    if (!Number.isInteger(raw)) {
        problems.push(`${where}: contexto sem ${d.perUnit.unit}`);
        return 0;
    }
    const minimo = Math.max(raw, d.perUnit.min ?? 0);
    return d.perUnit.max === null || d.perUnit.max === undefined ? minimo : Math.min(minimo, d.perUnit.max);
}

/** Dados de dano: `NdM` multiplicado pelas unidades de `perUnit`. Dado vazio = nenhum dado (dano fixo). */
function resolveDice(d, units, problems, where) {
    if (!d.dice) return { count: 0, sides: 0 };
    const m = DICE_RE.exec(d.dice);
    if (!m) {
        problems.push(`${where}: dados inválidos ${d.dice}`);
        return { count: 0, sides: 0 };
    }
    return { count: Number(m[1]) * units, sides: Number(m[2]) };
}

/**
 * Gatilho do dano: `quem` = 'alvo' (recurso ou estado do inimigo) ou 'self' (do próprio usuário), faixa min..max.
 * Nível de Respiração exato, se houver. Dado que o contexto não traz vira problema e o dano fica inativo.
 */
function gateActive(d, ctx, problems, where) {
    let ok = true;
    if (d.breathingLevel !== null) {
        if (!Number.isInteger(ctx.breathingLevel)) {
            problems.push(`${where}: contexto sem o nível de Respiração`);
            ok = false;
        } else ok = ok && ctx.breathingLevel === d.breathingLevel;
    }
    if (d.trigger) {
        const self = d.trigger.quem === 'self';
        const recursos = self ? (ctx.resources ?? {}) : (ctx.alvo ?? {});
        const estados = self ? (ctx.estados ?? []) : (ctx.alvo?.status ?? null);
        const quem = self ? 'do próprio usuário' : 'do alvo';
        if (d.trigger.resource) {
            const chave = keyOf(d.trigger.resource);
            const v = recursos[chave];
            if (!Number.isInteger(v)) {
                problems.push(`${where}: contexto sem ${chave} ${quem}`);
                ok = false;
            } else ok = ok && v >= (d.trigger.min ?? 0) && (d.trigger.max === null || v <= d.trigger.max);
        }
        if (d.trigger.status) {
            if (!Array.isArray(estados)) {
                problems.push(`${where}: contexto sem estados ${quem}`);
                ok = false;
            } else ok = ok && estados.includes(d.trigger.status);
        }
    }
    return ok;
}

function resolveDamage(level, ctx, problems) {
    return level.damage.map((d, i) => {
        const where = `${level.mechanic}.damage[${i}]`;
        const units = unitsOf(d, ctx, problems, where);
        const dice = resolveDice(d, units, problems, where);
        const attrs = d.attrs.map((a) => ({ attr: a, value: attrValue(ctx, a, problems, where) }));
        const flat = d.flat + d.flatPerUnit * units + attrs.reduce((s, x) => s + x.value, 0);
        let weapon = null;
        if (d.weapon) {
            const base = Number.isInteger(ctx.weapon?.damage) ? ctx.weapon.damage : null;
            if (base === null) problems.push(`${where}: contexto sem dano da arma`);
            const before = d.weapon.attrsBefore.reduce((s, a) => s + attrValue(ctx, a, problems, where), 0);
            weapon = { mode: d.weapon.mode, multiplier: d.weapon.mode === 'multiplica' ? d.weapon.multiplier : 1, base, attrsBefore: before };
        }
        return {
            type: d.type,
            scope: d.scope,
            when: d.when,
            dice,
            flat,
            attrs,
            weapon,
            perTarget: d.perTarget,
            ignoresResistance: d.ignoresResistance,
            afterMultiplier: d.afterMultiplier,
            active: gateActive(d, ctx, problems, where),
            trigger: d.trigger ? { ...d.trigger } : null,
            breathingLevel: d.breathingLevel,
            maxOnCrit: d.maxOnCrit,
        };
    });
}

/**
 * CD do teste: base + atributos + metade do nível (se levelHalf) + 1 a cada `perDamage` de dano efetivo do ataque
 * inicial (Serpentino Duplo). Dano inicial ausente, quando a regra o pede, vira problema.
 */
function resolveTest(test, level, ctx, problems) {
    if (!test) return null;
    let cd = test.cd.base;
    if (cd !== null) {
        for (const a of test.cd.attrs) cd += attrValue(ctx, a, problems, `${level.mechanic}.test`);
        if (test.cd.levelHalf) {
            if (!Number.isInteger(ctx.playerLevel)) problems.push(`${level.mechanic}.test: contexto sem o nível do personagem (CD pela metade do nível)`);
            else cd += Math.floor(ctx.playerLevel / 2);
        }
    }
    if (test.cd.perDamage) {
        if (!Number.isInteger(ctx.danoInicial)) problems.push(`${level.mechanic}.test: contexto sem o dano efetivo do ataque inicial`);
        else cd += Math.floor(ctx.danoInicial / test.cd.perDamage);
    }
    if (cd === null && !test.cd.fromRoll) problems.push(`${level.mechanic}.test sem CD`);
    return { attr: test.attr, cd, fromRoll: test.cd.fromRoll || null, onSuccess: test.onSuccess, onFail: test.onFail, once: test.once, who: test.who };
}

function resolveApply(level, ctx, problems) {
    return level.apply.map((a) => ({
        status: a.status,
        dice: a.dice,
        amount: a.amountAttrs.reduce((s, attr) => s + attrValue(ctx, attr, problems, `${level.mechanic}.apply`), 0),
        flat: a.flat,
        perTurn: a.perTurn,
        duration: { ...a.duration },
        stacking: a.stacking,
        condition: a.condition,
        once: a.once,
        test: resolveTest(a.test, level, ctx, problems),
        recover: a.recover || null,
    }));
}

/**
 * Bônus e defesas do nível. `value` soma (ou subtrai, `attrNeg`) o atributo de `attr`; `attrOpt` é a escolha do
 * praticante (ctx.escolha, que precisa estar em attrOpt); `attrHalf` usa a metade arredondada para cima; `turns`
 * vem de `turnsAttr`. Atributo ou escolha ausentes viram problema, não zero.
 */
function resolveBuff(level, ctx, problems) {
    return level.buff
        .filter((b) => b.minBreathingLevel === null || (ctx.breathingLevel ?? 0) >= b.minBreathingLevel)
        .map((b) => {
            const where = `${level.mechanic}.buff`;
            let attr = b.attr;
            if (b.attrOpt.length) {
                if (!b.attrOpt.includes(ctx.escolha)) {
                    problems.push(`${where}: escolha de atributo (${b.attrOpt.join(' ou ')}) não informada no contexto`);
                    attr = '';
                } else attr = ctx.escolha;
            }
            const attrVal = attr ? attrValue(ctx, attr, problems, where) : 0;
            const sinal = b.attrNeg ? -1 : 1;
            const valorAtributo = b.attrHalf ? Math.ceil(attrVal / 2) : attrVal;
            const value = b.value + sinal * valorAtributo;
            const turns = b.turnsAttr ? attrValue(ctx, b.turnsAttr, problems, where) : b.turns;
            const dice = b.dice ? resolveDice({ dice: b.dice }, 1, problems, where) : null;
            return { ...b, attr, value, turns, dice };
        });
}

/** Bônus de Acerto condicionado a um recurso (ex.: +2 com 10 Pontos de Fogo Fátuo). */
function acertoBonus(attack, ctx) {
    let bonus = attack.bonus;
    for (const c of attack.conditionalBonus) if ((ctx.resources?.[c.resource] ?? 0) >= c.min) bonus += c.bonus;
    return bonus;
}

/** Acerto: bônus fixo + condicionais + atributos (ex.: Sangue 7 soma FDV ao Acerto). */
function resolveAttack(level, ctx, problems) {
    const a = level.attack;
    const porAtributo = a.attrs.reduce((s, attr) => s + attrValue(ctx, attr, problems, `${level.mechanic}.attack`), 0);
    return {
        roll: a.roll,
        bonus: acertoBonus(a, ctx) + porAtributo,
        advantage: a.advantage,
        count: a.count,
        perAttackRoll: a.perAttackRoll,
        vs: a.vs,
        extraAttacks: a.extraAttacks,
        autoCritOnHit: a.critical === 'automatico',
        critMin: a.critMin,
    };
}

/**
 * Recurso: ganho/perda, teto, dados e atributos da recuperação. `spendAll` gasta o recurso do próprio usuário
 * (Acertos Forjados, teto 4): sem o recurso no contexto vira problema.
 */
function resolveResources(level, ctx, problems) {
    return level.resource.map((r, i) => {
        const where = `${level.mechanic}.resource[${i}]`;
        const attrValues = r.attrs.map((a) => ({ attr: a, value: attrValue(ctx, a, problems, where) }));
        let consumed = null;
        if (r.spendAll) {
            const disponivel = ctx.resources?.[keyOf(r.name)];
            if (!Number.isInteger(disponivel)) problems.push(`${where}: contexto sem ${keyOf(r.name)} para gastar tudo`);
            else consumed = r.cap === null ? disponivel : Math.min(disponivel, r.cap);
        }
        // Gatilho (Maré Crescente, faixas de Cristais): recurso inativo não entra no plano como ativo.
        const active = gateActive(r, ctx, problems, where);
        return {
            ...r,
            delta: r.gain - r.spend,
            capped: r.cap === null ? null : Math.min(r.cap, r.gain),
            dice: resolveDice({ dice: r.dice }, 1, problems, where),
            attrValues,
            consumed,
            active,
            trigger: r.trigger ? { ...r.trigger } : null,
        };
    });
}

/** Regra escrita que libera o nível acima do permitido (`ctx.unlockedBy`); texto vazio ou de outro tipo não conta. */
const unlockRule = (ctx) => (typeof ctx.unlockedBy === 'string' ? ctx.unlockedBy.trim() : '');

const aboveLevel = (breathingLevel, level) =>
    `Nível de Respiração ${breathingLevel} não alcança o nível ${level} da Forma`;

/**
 * O usuário pode usar o nível `number` desta Forma? Com Nível de Respiração N, usa os níveis 1..N, menos os que a
 * ficha marca "Não é possível utilizar" (lacuna), e só depois que a Forma abre (`requiredBreathingLevel`).
 * `ctx.variant` (índice) consulta os níveis de uma modalidade de `system.variants`, que tem lacunas próprias.
 * `ctx.unlockedBy` dispensa o Nível de Respiração insuficiente, nunca a lacuna nem o contexto ausente. Devolve { usable, reasons, unlockedBy }:
 * `reasons` traz todos os motivos da recusa; `unlockedBy`, a regra só quando ela foi necessária.
 */
export function levelAvailability(system, number, ctx = {}) {
    const refuse = (reason) => ({ usable: false, reasons: [reason], unlockedBy: '' });
    const levels = ctx.variant === undefined ? system.levels : system.variants?.[ctx.variant]?.levels;
    if (!levels) return refuse(`modalidade ${ctx.variant} não existe nesta Forma`);
    const level = levels.find((l) => l.level === number);
    if (!level) return refuse(`nível ${number} não existe nesta Forma`);

    const blocked = level.gap === 'intencional' ? [`nível ${number} bloqueado na ficha: não é possível utilizar`] : [];
    const { breathingLevel } = ctx;
    const missing = [];
    if (!Number.isInteger(breathingLevel)) blocked.push('contexto sem o Nível de Respiração');
    else {
        if (breathingLevel < number) missing.push(aboveLevel(breathingLevel, number));
        if (breathingLevel < system.requiredBreathingLevel)
            missing.push(`a Forma exige Nível de Respiração ${system.requiredBreathingLevel} (atual: ${breathingLevel})`);
    }
    const rule = unlockRule(ctx);
    const reasons = [...blocked, ...(rule ? [] : missing)];
    return { usable: reasons.length === 0, reasons, unlockedBy: reasons.length === 0 && missing.length ? rule : '' };
}

/**
 * Executa um nível. Recusa lacuna e nível acima de `ctx.breathingLevel` (quando informado) sem `ctx.unlockedBy`; a
 * exigência da Forma inteira é de `levelAvailability`, porque aqui só chega o nível.
 * Devolve { ok, problems, plan }. `ok` = sem problema de contexto ou de custo. Ver o cabeçalho deste arquivo para o
 * formato de `ctx`.
 */
export function resolveLevel(level, ctx = {}) {
    const problems = [];
    if (level.gap === 'intencional' || level.mechanic === null) {
        return { ok: false, problems: ['nível é lacuna intencional: não executa'], plan: null };
    }
    if (Number.isInteger(ctx.breathingLevel) && ctx.breathingLevel < level.level && !unlockRule(ctx)) {
        return { ok: false, problems: [aboveLevel(ctx.breathingLevel, level.level)], plan: null };
    }
    if (!MECHANICS.includes(level.mechanic)) return { ok: false, problems: [`mecânica fora do enum: ${level.mechanic}`], plan: null };
    const exec = EXECUTORS[level.mechanic];
    const plan = {
        executor: level.mechanic,
        cost: resolveCost(level, ctx, problems),
        attack: level.attack.roll === 'nenhum' ? null : resolveAttack(level, ctx, problems),
        damage: resolveDamage(level, ctx, problems),
        test: resolveTest(level.test, level, ctx, problems),
        apply: resolveApply(level, ctx, problems),
        buff: resolveBuff(level, ctx, problems),
        resource: resolveResources(level, ctx, problems),
        limits: { ...level.limits },
        area: level.area ? { ...level.area } : null,
        range: level.range ? { ...level.range } : null,
        move: level.move ? { ...level.move } : null,
        requires: level.requires.map((r) => ({ ...r })),
        choice: [...level.choice],
        remove: [...level.remove],
        immunity: [...level.immunity],
        push: level.push,
        unresolved: [...level.unresolved],
    };
    exec(plan, level, ctx);
    return { ok: problems.length === 0, problems, plan };
}

/* Cada executor só confere o que é próprio da mecânica; o resto já foi resolvido acima. */
const plain = () => {};
/** Ataque: dano de Acerto. O crítico automático só vale se o ataque acertar (o adaptador dobra o dano final). */
const ataque = plain;
const ataqueMultiplicador = (plan) => {
    plan.multiplierOnHit = plan.damage.some((d) => d.weapon?.mode === 'multiplica');
};
const ataqueMultiplo = (plan) => {
    plan.attacks = plan.attack ? plan.attack.count + plan.attack.extraAttacks : 0;
};
const ataqueArea = (plan) => {
    plan.targets = plan.area.maxTargets ?? null;
};
const ataqueTesteAlvo = plain;
const ataquePreparado = (plan) => {
    plan.preparation = { attr: plan.test.attr, cd: plan.test.cd };
};
const danoProximoAtaque = plain;
const ataqueExtra = (plan) => {
    plan.extraAttackRolls = plan.attack ? plan.attack.extraAttacks : 0;
};
const reacaoBloqueio = plain;
const reacaoBloqueioContraAtaque = (plan) => {
    plan.counterOnBlockSuccess = true;
};
const reacaoContraAtaque = plain;
const reacaoProtecao = (plan) => {
    plan.protects = plan.range ? { m: plan.range.m, target: plan.range.target } : null;
};
const statusNoAlvo = plain;
const recurso = plain;
const utilidade = plain;
const texto = (plan) => {
    plan.manual = true;
};

export const EXECUTORS = Object.freeze({
    ataque,
    'ataque-multiplicador': ataqueMultiplicador,
    'ataque-multiplo': ataqueMultiplo,
    'ataque-area': ataqueArea,
    'ataque-teste-alvo': ataqueTesteAlvo,
    'ataque-preparado': ataquePreparado,
    'dano-proximo-ataque': danoProximoAtaque,
    'ataque-extra': ataqueExtra,
    'reacao-bloqueio': reacaoBloqueio,
    'reacao-bloqueio-contra-ataque': reacaoBloqueioContraAtaque,
    'reacao-contra-ataque': reacaoContraAtaque,
    'reacao-protecao': reacaoProtecao,
    'status-no-alvo': statusNoAlvo,
    recurso,
    utilidade,
    texto,
});
