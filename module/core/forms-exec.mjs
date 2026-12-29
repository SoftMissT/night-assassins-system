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
const energiaEm = (n) => (ctx) =>
    Number.isInteger(ctx.resources?.energia) ? Math.floor(ctx.resources.energia / n) : undefined;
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
    // Recursos dos lotes (Patch 2): praticante (ctx.resources) e alvo (ctx.alvo).
    anel: (ctx) => ctx.resources?.aneis,
    constelacao: (ctx) => ctx.resources?.constelacoes,
    ferocidade: (ctx) => ctx.resources?.ferocidade,
    dose: (ctx) =>
        Number.isInteger(ctx.alvo?.['doses-de-contaminacao'])
            ? ctx.alvo['doses-de-contaminacao']
            : ctx.alvo?.doses,
    'acumulo-de-centelha': (ctx) =>
        Number.isInteger(ctx.alvo?.['acumulos-de-centelha'])
            ? ctx.alvo['acumulos-de-centelha']
            : ctx.alvo?.centelhas,
    marca: (ctx) =>
        Number.isInteger(ctx.alvo?.['marcas-do-dragao'])
            ? ctx.alvo['marcas-do-dragao']
            : ctx.alvo?.marcas,
});
const attrValue = (ctx, attr, problems, where) => {
    const v = ctx.attrs?.[attr];
    if (!Number.isInteger(v)) {
        problems.push(`${where}: contexto sem o atributo ${attr}`);
        return 0;
    }
    return v;
};
/**
 * Limite de PDR investido de um custo variável. Teto fixo (`max`, ex.: Íris 2 a 5 PDR) ou teto por atributo
 * (`maxMult` × atributo, ex.: 2 × DEX). Sem teto nenhum, `max` é null.
 */
export function investLimit(pdrVariable, ctx) {
    if (!pdrVariable) return null;
    if (pdrVariable.max !== null && pdrVariable.max !== undefined)
        return {
            min: pdrVariable.min,
            max: pdrVariable.max,
        };
    const attr = pdrVariable.maxAttr ? ctx.attrs?.[pdrVariable.maxAttr] : null;
    if (pdrVariable.maxAttr && !Number.isInteger(attr))
        return {
            error: `contexto sem ${pdrVariable.maxAttr}`,
        };
    return {
        min: pdrVariable.min,
        max: pdrVariable.maxAttr ? pdrVariable.maxMult * attr : null,
    };
}
/**
 * Extras de custo. `all` = gasta todo o recurso disponível (até `max`); sem o recurso no contexto vira problema.
 */
function resolveExtras(extras, ctx, problems, where) {
    return extras.map((e) => {
        if (!e.all)
            return {
                ...e,
            };
        const disponivel = ctx.resources?.[keyOf(e.resource)];
        if (!Number.isInteger(disponivel)) {
            problems.push(`${where}: contexto sem ${e.resource} para gastar todo o recurso`);
            return {
                ...e,
                amount: 0,
            };
        }
        return {
            ...e,
            amount: e.max === null ? disponivel : Math.min(disponivel, e.max),
        };
    });
}

/**
 * Custo do nível. `recusa` (texto ou null) é o motivo que impede gastar: investimento ausente, abaixo do mínimo ou
 * acima do teto. Só ele recusa a execução antes do débito; os demais problemas são notas de contexto.
 * `pdrCondition` 'opcional': o nível custa `pdr` só se o praticante quiser (rolagem, não debitado aqui): `pdr` sai 0 e
 * `pdrOpcional` traz o valor. 'sucesso-teste': `pdr` é o custo na falha e `pdrSucesso` o custo no sucesso do teste;
 * quem decide é o adaptador, depois de rolar (ver decidirCustoTeste).
 */
function resolveCost(level, ctx, problems) {
    const c = level.cost;
    let pdr = c.pdr;
    let recusa = null;
    if (c.pdrVariable) {
        const lim = investLimit(c.pdrVariable, ctx);
        const invest = ctx.invest;
        if (lim?.error) {
            problems.push(`custo variável: ${lim.error}`);
            recusa ??= `custo variável: ${lim.error}`;
        }
        if (!Number.isInteger(invest)) {
            problems.push('custo variável sem PDR investido no contexto');
            recusa ??= 'escolha quanto PDR investir';
        } else if (lim && invest < lim.min) {
            problems.push(`PDR investido ${invest} abaixo do mínimo ${lim.min}`);
            recusa ??= `o investimento mínimo é ${lim.min} PDR`;
        } else if (lim && lim.max !== null && invest > lim.max) {
            problems.push(`PDR investido ${invest} acima do máximo ${lim.max}`);
            recusa ??= `o investimento máximo é ${lim.max} PDR`;
        }
        pdr = Number.isInteger(invest) ? invest : null;
    }
    let pdrOpcional = null;
    if (c.pdrCondition === 'opcional') {
        pdrOpcional = c.pdr;
        pdr = 0;
    }
    return {
        pdr,
        pdrOpcional,
        pdrSucesso: c.pdrSucesso ?? null,
        recusa,
        pdrCondition: c.pdrCondition,
        extras: resolveExtras(c.extras, ctx, problems, `${level.mechanic}.cost`),
        upkeep: c.upkeep
            ? {
                  ...c.upkeep,
              }
            : null,
        pdv: c.pdv,
    };
}
/**
 * PDR a debitar depois do teste da Forma (Lua, 4ª Forma, N4: FDV CD 14, sucesso 2 PDR, falha 3 PDR). `sucesso` é o
 * resultado do teste rolado pelo adaptador; sem custo condicional, vale `cost.pdr` como antes.
 */
export function custoComTeste(cost, sucesso) {
    if (cost?.pdrCondition !== 'sucesso-teste') return cost?.pdr ?? 0;
    return sucesso === true ? cost.pdrSucesso : cost.pdr;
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
    return d.perUnit.max === null || d.perUnit.max === undefined
        ? minimo
        : Math.min(minimo, d.perUnit.max);
}
/** Dados de dano: `NdM` multiplicado pelas unidades de `perUnit`. Dado vazio = nenhum dado (dano fixo). */
function resolveDice(d, units, problems, where) {
    if (!d.dice)
        return {
            count: 0,
            sides: 0,
        };
    const m = DICE_RE.exec(d.dice);
    if (!m) {
        problems.push(`${where}: dados inválidos ${d.dice}`);
        return {
            count: 0,
            sides: 0,
        };
    }
    return {
        count: Number(m[1]) * units,
        sides: Number(m[2]),
    };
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
            } else
                ok =
                    ok &&
                    v >= (d.trigger.min ?? 0) &&
                    (d.trigger.max === null || v <= d.trigger.max);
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
        const attrs = d.attrs.map((a) => ({
            attr: a,
            value: attrValue(ctx, a, problems, where),
        }));
        const flat = d.flat + d.flatPerUnit * units + attrs.reduce((s, x) => s + x.value, 0);
        let weapon = null;
        if (d.weapon) {
            const base = Number.isInteger(ctx.weapon?.damage) ? ctx.weapon.damage : null;
            if (base === null) problems.push(`${where}: contexto sem dano da arma`);
            const before = d.weapon.attrsBefore.reduce(
                (s, a) => s + attrValue(ctx, a, problems, where),
                0
            );
            weapon = {
                mode: d.weapon.mode,
                multiplier: d.weapon.mode === 'multiplica' ? d.weapon.multiplier : 1,
                base,
                attrsBefore: before,
            };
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
            trigger: d.trigger
                ? {
                      ...d.trigger,
                  }
                : null,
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
            if (!Number.isInteger(ctx.playerLevel))
                problems.push(
                    `${level.mechanic}.test: contexto sem o nível do personagem (CD pela metade do nível)`
                );
            else cd += Math.floor(ctx.playerLevel / 2);
        }
    }
    if (test.cd.perDamage) {
        if (!Number.isInteger(ctx.danoInicial))
            problems.push(`${level.mechanic}.test: contexto sem o dano efetivo do ataque inicial`);
        else cd += Math.floor(ctx.danoInicial / test.cd.perDamage);
    }
    if (cd === null && !test.cd.fromRoll) problems.push(`${level.mechanic}.test sem CD`);
    return {
        attr: test.attr,
        cd,
        fromRoll: test.cd.fromRoll || null,
        onSuccess: test.onSuccess,
        onFail: test.onFail,
        once: test.once,
        who: test.who,
    };
}

function resolveApply(level, ctx, problems) {
    return level.apply.map((a) => ({
        status: a.status,
        dice: a.dice,
        amount: a.amountAttrs.reduce(
            (s, attr) => s + attrValue(ctx, attr, problems, `${level.mechanic}.apply`),
            0
        ),
        flat: a.flat,
        perTurn: a.perTurn,
        duration: {
            ...a.duration,
        },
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
        .filter(
            (b) => b.minBreathingLevel === null || (ctx.breathingLevel ?? 0) >= b.minBreathingLevel
        )
        .map((b) => {
            const where = `${level.mechanic}.buff`;
            let attr = b.attr;
            if (b.attrOpt.length) {
                if (!b.attrOpt.includes(ctx.escolha)) {
                    problems.push(
                        `${where}: escolha de atributo (${b.attrOpt.join(' ou ')}) não informada no contexto`
                    );
                    attr = '';
                } else attr = ctx.escolha;
            }
            const attrVal = attr ? attrValue(ctx, attr, problems, where) : 0;
            const sinal = b.attrNeg ? -1 : 1;
            const valorAtributo = b.attrHalf ? Math.ceil(attrVal / 2) : attrVal;
            const value = b.value + sinal * valorAtributo;
            const turns = b.turnsAttr ? attrValue(ctx, b.turnsAttr, problems, where) : b.turns;
            const dice = b.dice
                ? resolveDice(
                      {
                          dice: b.dice,
                      },
                      1,
                      problems,
                      where
                  )
                : null;
            return {
                ...b,
                attr,
                value,
                turns,
                dice,
            };
        });
}
/** Bônus de Acerto condicionado a um recurso (ex.: +2 com 10 Pontos de Fogo Fátuo). */
function acertoBonus(attack, ctx) {
    let bonus = attack.bonus;
    for (const c of attack.conditionalBonus)
        if ((ctx.resources?.[c.resource] ?? 0) >= c.min) bonus += c.bonus;
    return bonus;
}
/** Acerto: bônus fixo + condicionais + atributos (ex.: Sangue 7 soma FDV ao Acerto). */
function resolveAttack(level, ctx, problems) {
    const a = level.attack;
    const porAtributo = a.attrs.reduce(
        (s, attr) => s + attrValue(ctx, attr, problems, `${level.mechanic}.attack`),
        0
    );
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
        const attrValues = r.attrs.map((a) => ({
            attr: a,
            value: attrValue(ctx, a, problems, where),
        }));
        let consumed = null;
        if (r.spendAll) {
            const disponivel = ctx.resources?.[keyOf(r.name)];
            if (!Number.isInteger(disponivel))
                problems.push(`${where}: contexto sem ${keyOf(r.name)} para gastar tudo`);
            else consumed = r.cap === null ? disponivel : Math.min(disponivel, r.cap);
        }
        // Gatilho (Maré Crescente, faixas de Cristais): recurso inativo não entra no plano como ativo.
        const active = gateActive(r, ctx, problems, where);
        return {
            ...r,
            delta: r.gain - r.spend,
            capped: r.cap === null ? null : Math.min(r.cap, r.gain),
            dice: resolveDice(
                {
                    dice: r.dice,
                },
                1,
                problems,
                where
            ),
            attrValues,
            consumed,
            active,
            trigger: r.trigger
                ? {
                      ...r.trigger,
                  }
                : null,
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
    const refuse = (reason) => ({
        usable: false,
        reasons: [reason],
        unlockedBy: '',
    });
    const levels =
        ctx.variant === undefined ? system.levels : system.variants?.[ctx.variant]?.levels;
    if (!levels) return refuse(`modalidade ${ctx.variant} não existe nesta Forma`);
    const level = levels.find((l) => l.level === number);
    if (!level) return refuse(`nível ${number} não existe nesta Forma`);
    const blocked =
        level.gap === 'intencional'
            ? [`nível ${number} bloqueado na ficha: não é possível utilizar`]
            : [];
    const { breathingLevel } = ctx;
    const missing = [];
    if (!Number.isInteger(breathingLevel)) blocked.push('contexto sem o Nível de Respiração');
    else {
        // Níveis que são quantidade (Sementes Acopladas) não dependem do Nível de Respiração.
        if (breathingLevel < number && !system.niveisSaoQuantidade)
            missing.push(aboveLevel(breathingLevel, number));
        if (breathingLevel < system.requiredBreathingLevel)
            missing.push(
                `a Forma exige Nível de Respiração ${system.requiredBreathingLevel} (atual: ${breathingLevel})`
            );
    }
    const rule = unlockRule(ctx);
    const reasons = [...blocked, ...(rule ? [] : missing)];
    return {
        usable: reasons.length === 0,
        reasons,
        unlockedBy: reasons.length === 0 && missing.length ? rule : '',
    };
}
/**
 * Acerto de um plano de Forma tipada (Item), regra de 2026-12-27: rola com rolagem de acerto do catálogo
 * (attack.roll "acerto"). "teste-alvo" (o teste é do alvo) não rola. Passiva nunca rola.
 * `catalogRolls` (true/false) é a decisão de formHitRule para a Forma de catálogo de mesmo nível; ela decide só quando
 * o Item não tem rolagem própria (attack.roll "nenhum") e não tem dano. Com dano, o gatilho segue sem acerto.
 * Devolve { rollsHit, reason }.
 */
/**
 * Requisitos de recurso ou Nível de Respiração que o plano não cumpre (met === false). Recusam a execução antes de gastar
 * PDR, ação ou recurso (Trovão Hachiren: 10 de Energia; Respiração de nível mínimo).
 */
export function requisitosNaoCumpridos(plan) {
    return (plan?.requires ?? [])
        .filter(
            (r) => r.met === false && (r.kind === 'recurso-minimo' || r.kind === 'nivel-respiracao')
        )
        .map((r) => r.reason || `${r.kind} ${r.value}`);
}
/** Fórmula do acerto com Vantagem quando o plano tem attack.advantage (2d20, mantém o maior). */
export function formulaDoAcertoDoPlano(formula, plan) {
    return plan?.attack?.advantage ? String(formula).replace(/^1d20/, '2d20kh1') : formula;
}
/** Linha de um recurso no cartão: "Energia (+1)", "Gotas de Vida (-2)". O delta sai sempre com sinal. */
export function linhaDeRecurso(r) {
    const delta = Number(r?.delta) || 0;
    return `${r?.name ?? ''} (${delta > 0 ? '+' : ''}${delta})`;
}
export function planRollsHit(plan, { passive = false, catalogRolls = null } = {}) {
    if (passive)
        return {
            rollsHit: false,
            reason: 'passiva',
        };
    if (plan?.attack?.roll === 'acerto')
        return {
            rollsHit: true,
            reason: 'rolagem de acerto do catálogo',
        };
    if (plan?.attack)
        return {
            rollsHit: false,
            reason: `sem acerto (${plan.attack.roll})`,
        };
    if (catalogRolls === true)
        return {
            rollsHit: true,
            reason: 'mesma regra do catálogo (Forma de Ataque sem dano)',
        };
    return {
        rollsHit: false,
        reason:
            catalogRolls === false
                ? 'mesma regra do catálogo (sem acerto)'
                : 'sem rolagem de acerto',
    };
}
/** Recursos cujo contador pertence ao alvo (inimigo), não ao praticante. */
const TARGET_RESOURCE_KEYS = new Set([
    'doses-de-contaminacao',
    'acumulos-de-centelha',
    'acumulos-de-mumificacao',
    'marcas-do-dragao',
    'aneis-de-cerco',
]);
/**
 * Interpreta o `value` de um `requires` de tipo `recurso-minimo`.
 * Aceita `<Nome>:<N>` (ex.: "Anéis:3", "Acúmulos de Centelha:25", "raios-de-luz:6", "Ferocidade: 4 (L298)")
 * e `<N> [pontos de] <Nome>` (ex.: "6 Raios de Luz (L334)", "15 pontos de Energia (L420)").
 */
function parseResourceRequirement(value) {
    const clean = String(value ?? '')
        .replace(/\s*\(L\d+[^)]*\)\s*$/i, '')
        .trim();
    if (!clean) return null;
    const colon = /^(.+?)\s*:\s*(\d+)\b/.exec(clean);
    if (colon) {
        return {
            name: colon[1].trim(),
            key: keyOf(colon[1]),
            min: Number(colon[2]),
        };
    }
    const lead = /^(\d+)\s+(?:pontos?\s+de\s+)?(.+)$/i.exec(clean);
    if (lead) {
        return {
            name: lead[2].trim(),
            key: keyOf(lead[2]),
            min: Number(lead[1]),
        };
    }
    return null;
}
/**
 * Avalia `requires` de um nível contra `ctx`.
 * Suporta:
 * - `recurso-minimo` (`Anéis:3`, `Anéis:1`, `Acúmulos de Centelha:25`, `Acúmulos de Centelha:40`, `raios-de-luz:6`, etc.)
 * - `dex-minima` (ex.: `'4'`, `'3 (L132)'`)
 * - `forma-anterior` (`ctx.formaAnterior`: booleano ou nome/chave da Forma anterior)
 * - `adjacencia` (`ctx.adjacente` / `ctx.alvo?.adjacente` ou distância <= 1,5 m)
 * - `nivel-respiracao` (ex.: `'2'`, `'4 (L334)'`)
 * Campos `condition` em texto livre (buffs, recursos, status) continuam NÃO avaliados automaticamente.
 * Requisitos de tipos narrativos/externos devolvem `met: null` (verificação manual pela mesa).
 */
export function evaluateRequires(requires = [], ctx = {}) {
    return (requires ?? []).map((r) => {
        const kind = r?.kind ?? '';
        const value = String(r?.value ?? '');
        if (kind === 'recurso-minimo') {
            const parsed = parseResourceRequirement(value);
            if (!parsed)
                return {
                    ...r,
                    parsed: null,
                    met: null,
                    reason: '',
                };
            const onTarget = TARGET_RESOURCE_KEYS.has(parsed.key);
            const primary = onTarget ? ctx.alvo?.[parsed.key] : ctx.resources?.[parsed.key];
            const fallback = onTarget ? ctx.resources?.[parsed.key] : ctx.alvo?.[parsed.key];
            const current = Number.isInteger(primary)
                ? primary
                : Number.isInteger(fallback)
                  ? fallback
                  : undefined;
            if (!Number.isInteger(current)) {
                return {
                    ...r,
                    parsed,
                    met: false,
                    reason: `contexto sem ${parsed.key} (requer ${parsed.min})`,
                };
            }
            const met = current >= parsed.min;
            return {
                ...r,
                parsed,
                met,
                reason: met
                    ? ''
                    : `${parsed.name} insuficiente (requer ${parsed.min}, atual: ${current})`,
            };
        }
        if (kind === 'dex-minima') {
            const m = /^(\d+)/.exec(value.trim());
            if (!m)
                return {
                    ...r,
                    parsed: null,
                    met: null,
                    reason: '',
                };
            const min = Number(m[1]);
            const dex = ctx.attrs?.DEX;
            if (!Number.isInteger(dex)) {
                return {
                    ...r,
                    parsed: {
                        attr: 'DEX',
                        min,
                    },
                    met: false,
                    reason: `contexto sem DEX (requer ${min})`,
                };
            }
            const met = dex >= min;
            return {
                ...r,
                parsed: {
                    attr: 'DEX',
                    min,
                },
                met,
                reason: met ? '' : `DEX insuficiente (requer ${min}, atual: ${dex})`,
            };
        }
        if (kind === 'forma-anterior') {
            const prev = ctx.formaAnterior;
            if (prev === true)
                return {
                    ...r,
                    parsed: {
                        expected: value,
                    },
                    met: true,
                    reason: '',
                };
            if (prev === false || prev === undefined || prev === null || prev === '') {
                return {
                    ...r,
                    parsed: {
                        expected: value,
                    },
                    met: false,
                    reason: `requer forma anterior${value ? ` (${value})` : ''}`,
                };
            }
            if (!value.trim())
                return {
                    ...r,
                    parsed: {
                        expected: '',
                    },
                    met: true,
                    reason: '',
                };
            const normPrev = keyOf(prev);
            const normVal = keyOf(value);
            const met =
                Boolean(normPrev) && (normVal.includes(normPrev) || normPrev.includes(normVal));
            return {
                ...r,
                parsed: {
                    expected: value,
                },
                met,
                reason: met
                    ? ''
                    : `forma anterior não corresponde (requer: ${value}, atual: ${prev})`,
            };
        }
        if (kind === 'adjacencia') {
            const flag = ctx.adjacente ?? ctx.alvo?.adjacente;
            if (typeof flag === 'boolean') {
                return {
                    ...r,
                    parsed: {
                        maxDistM: 1.5,
                    },
                    met: flag,
                    reason: flag ? '' : 'alvo precisa estar adjacente',
                };
            }
            const dist = ctx.alvo?.distancia ?? ctx.distanciaAlvo;
            if (Number.isFinite(dist)) {
                const met = dist <= 1.5;
                return {
                    ...r,
                    parsed: {
                        maxDistM: 1.5,
                        distance: dist,
                    },
                    met,
                    reason: met ? '' : `alvo fora de adjacência (${dist} m; máximo 1,5 m)`,
                };
            }
            return {
                ...r,
                parsed: {
                    maxDistM: 1.5,
                },
                met: false,
                reason: 'contexto sem informação de adjacência do alvo',
            };
        }
        if (kind === 'nivel-respiracao') {
            const m = /^(\d+)/.exec(value.trim());
            if (!m)
                return {
                    ...r,
                    parsed: null,
                    met: null,
                    reason: '',
                };
            const min = Number(m[1]);
            if (!Number.isInteger(ctx.breathingLevel)) {
                return {
                    ...r,
                    parsed: {
                        min,
                    },
                    met: false,
                    reason: `contexto sem Nível de Respiração (requer ${min})`,
                };
            }
            const met = ctx.breathingLevel >= min;
            return {
                ...r,
                parsed: {
                    min,
                },
                met,
                reason: met
                    ? ''
                    : `Nível de Respiração insuficiente (requer ${min}, atual: ${ctx.breathingLevel})`,
            };
        }
        return {
            ...r,
            parsed: null,
            met: null,
            reason: '',
        };
    });
}
/**
 * Executa um nível. Recusa lacuna e nível acima de `ctx.breathingLevel` (quando informado) sem `ctx.unlockedBy`; a
 * exigência da Forma inteira é de `levelAvailability`, porque aqui só chega o nível.
 * Devolve { ok, problems, plan }. `ok` = sem problema de contexto ou de custo. Ver o cabeçalho deste arquivo para o
 * formato de `ctx`. `plan.requires` traz a avaliação de cada requisito (`met`: true/false/null) e `plan.requiresMet`
 * resume se nenhum requisito avaliável falhou. Campos `condition` em texto livre não são avaliados aqui.
 */
export function resolveLevel(level, ctx = {}) {
    const problems = [];
    if (level.gap === 'intencional' || level.mechanic === null) {
        return {
            ok: false,
            problems: ['nível é lacuna intencional: não executa'],
            plan: null,
        };
    }
    if (
        Number.isInteger(ctx.breathingLevel) &&
        ctx.breathingLevel < level.level &&
        !ctx.niveisSaoQuantidade &&
        !unlockRule(ctx)
    ) {
        return {
            ok: false,
            problems: [aboveLevel(ctx.breathingLevel, level.level)],
            plan: null,
        };
    }
    if (!MECHANICS.includes(level.mechanic))
        return {
            ok: false,
            problems: [`mecânica fora do enum: ${level.mechanic}`],
            plan: null,
        };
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
        limits: {
            ...level.limits,
        },
        area: level.area
            ? {
                  ...level.area,
              }
            : null,
        range: level.range
            ? {
                  ...level.range,
              }
            : null,
        move: level.move
            ? {
                  ...level.move,
              }
            : null,
        requires: evaluateRequires(level.requires, ctx),
        choice: [...level.choice],
        remove: [...level.remove],
        immunity: [...level.immunity],
        push: level.push,
        unresolved: [...level.unresolved],
    };
    exec(plan, level, ctx);
    plan.requiresMet = plan.requires.every((r) => r.met !== false);
    return {
        ok: problems.length === 0,
        problems,
        plan,
    };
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
    plan.preparation = {
        attr: plan.test.attr,
        cd: plan.test.cd,
    };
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
    plan.protects = plan.range
        ? {
              m: plan.range.m,
              target: plan.range.target,
          }
        : null;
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
/* Leitura para o diálogo e o cartão: o enum de `mechanic` e de `buff.stat` não aparece cru ("reacao-protecao"). */
export const MECHANIC_LABELS = Object.freeze({
    ataque: 'Ataque',
    'ataque-multiplicador': 'Ataque multiplicador',
    'ataque-multiplo': 'Ataques múltiplos',
    'ataque-area': 'Ataque em área',
    'ataque-teste-alvo': 'Ataque com teste do alvo',
    'ataque-preparado': 'Ataque preparado',
    'dano-proximo-ataque': 'Dano no próximo ataque',
    'ataque-extra': 'Ataque extra',
    'reacao-bloqueio': 'Reação · Bloqueio',
    'reacao-bloqueio-contra-ataque': 'Reação · Bloqueio com contra-ataque',
    'reacao-contra-ataque': 'Reação · Contra-ataque',
    'reacao-protecao': 'Reação · Proteção',
    'status-no-alvo': 'Status no alvo',
    recurso: 'Recurso',
    utilidade: 'Utilidade',
    texto: 'Texto',
});
export const BUFF_STAT_LABELS = Object.freeze({
    acerto: 'Acerto',
    bloqueio: 'Bloqueio',
    esquiva: 'Esquiva',
    defesa: 'Defesa',
    vit: 'VIT',
    'dano-arma': 'Dano da arma',
    'dano-final': 'Dano final',
    'vantagem-acerto': 'Vantagem em Acerto',
    furtividade: 'Furtividade',
    rd: 'Redução de Dano',
    anulacao: 'Anulação',
    'reducao-pct': 'Redução percentual',
    deslocamento: 'Deslocamento',
    'vantagem-defesa': 'Vantagem em Defesa',
    'anulacao-ataque': 'Anulação de ataque',
    'anulacao-condicao': 'Anulação de condição',
    iniciativa: 'Iniciativa',
    desvantagem: 'Desvantagem',
    FOR: 'FOR',
    FDV: 'FDV',
});
export const mechanicLabel = (mechanic) => MECHANIC_LABELS[mechanic] ?? String(mechanic ?? '');
/** Dado do buff: texto ("1d6") ou o objeto que resolveBuff devolve ({count, sides}). Sem dado, ''. */
const dadoDoBuff = (d) => {
    if (typeof d === 'string') return d.trim();
    if (d && typeof d === 'object' && Number(d.count) > 0 && Number(d.sides) > 0)
        return `${d.count}d${d.sides}`;
    return '';
};
/**
 * Linha de bônus para o cartão: "Bloqueio +1 (contra o ataque anunciado)", "Redução de Dano 1d6 + 3". Sem valor nem
 * dado não sai "+0"; a condição, se houver, vai entre parênteses.
 */
export function buffLabel(b) {
    const stat = BUFF_STAT_LABELS[b?.stat] ?? String(b?.stat ?? 'Bônus');
    const dado = dadoDoBuff(b?.dice);
    const valor = Math.trunc(Number(b?.value) || 0);
    let quanto = '';
    if (dado && valor) quanto = `${dado} ${valor >= 0 ? '+' : '-'} ${Math.abs(valor)}`;
    else if (dado) quanto = `+${dado}`;
    else if (valor) quanto = `${valor >= 0 ? '+' : ''}${valor}`;
    return [stat, quanto].filter(Boolean).join(' ') + (b?.condition ? ` (${b.condition})` : '');
}
/**
 * Linhas do diálogo de nível de uma Forma tipada. Cada nível traz custo (PDR, PDV), se o Nível de Respiração e a Forma
 * permitem usá-lo (`levelAvailability` recebe o número do nível), e se o PDR disponível cobre. `enabled` = dá para escolher.
 */
export function levelOptions(
    system,
    { breathingLevel, pdrAvail = 0, reduction = 0, extraPdr = 0, extraPdv = 0 } = {}
) {
    return (system?.levels ?? [])
        .filter((l) => l.gap !== 'intencional' && l.mechanic)
        .map((l) => {
            const av = levelAvailability(system, l.level, {
                breathingLevel,
            });
            // Custo variável: o mínimo decide se dá para pagar. Custo condicional ao teste: vale a falha (o pior caso).
            // Custo opcional (pdrCondition 'opcional'): não é debitado na execução, então conta zero.
            const c = l.cost ?? {};
            const basePdr = c.pdrVariable
                ? (Number(c.pdrVariable.min) || 0)
                : c.pdrCondition === 'opcional'
                  ? 0
                  : c.pdr !== null && c.pdr !== undefined
                    ? c.pdr
                    : 0;
            const cost = Math.max(0, basePdr + extraPdr - reduction);
            const payable = pdrAvail >= cost;
            return {
                level: l.level,
                mechanic: l.mechanic,
                label: mechanicLabel(l.mechanic),
                cost,
                pdv: (Number(c.pdv) || 0) + extraPdv,
                pdrVariable: c.pdrVariable ?? null,
                pdrOpcional: c.pdrCondition === 'opcional' ? (c.pdr ?? null) : null,
                pdrSucesso: c.pdrCondition === 'sucesso-teste' ? (c.pdrSucesso ?? null) : null,
                teste: c.pdrCondition === 'sucesso-teste' ? (l.test ?? null) : null,
                usable: av.usable,
                enabled: av.usable && payable,
                reasons: payable
                    ? av.reasons
                    : [...av.reasons, `PDR insuficiente (${cost} necessário)`],
            };
        });
}
