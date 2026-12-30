/**
 * Foundry adapter for typed Form Items (`form`, `form-combo`, `breathing-passive` from packs/formas).
 * Executes `resolveLevel(level, ctx)` from module/core/forms-exec.mjs, spends PDR/PDV/resources/actions,
 * updates breathing resources/states, posts the technique card and rolls attack/damage with Dice So Nice.
 */
import { illuminationCost } from '../core/abilities.mjs';
import { custoComConcentracao } from '../core/respiracoes-suporte.mjs';
import { idPergaminhoDoItem, podeUsarForma } from '../core/pergaminhos.mjs';
import { acertoStatusTotal } from '../core/status-rules.mjs';
import { STATUSES } from '../core/statuses.mjs';
import {
    actionOptions,
    BREATHINGS,
    catalogExecIdOf,
    catalogIdOfFormItem,
    FORMS,
    formEffectLine,
    formHitFormula,
    formHitRule,
} from '../core/breathing.mjs';
import {
    applyResourceDeltas,
    buildExecContext,
    formSideInfo,
    instintoNebulosoBonus,
    planDamageSummary,
} from '../core/breathing-resources.mjs';
import { ACERTOS_FORJADOS, FORJADO_ID, FORJA_FINAL_ID, novaForja } from '../core/metal-forge.mjs';
import { ativacaoForja, combateDaForja, confirmarAcertoForjado, forjaDoGolpe } from './metal-forge.mjs';
import {
    buffLabel,
    custoComTeste,
    keyOf,
    formulaDoAcertoDoPlano,
    levelOptions,
    linhaDeRecurso,
    planRollsHit,
    requisitosNaoCumpridos,
    resolveLevel,
} from '../core/forms-exec.mjs';
import {
    aoConcluirDoNivel,
    aplicarNoPool,
    classificarRecuperacoes,
    gravarManutencao,
    lerManutencoes,
    mesclarPendente,
    totaisPorChave,
} from '../core/recuperacao-pool.mjs';
import { flameTier, isPassiveForm } from '../core/passives.mjs';
import { itemActionSpec } from '../core/forms-items-sync.mjs';
import {
    alvosNaMare,
    bonusMareCrescente,
    distanciaNaGrade,
    MARE_RAIO_M,
} from '../core/breathing-resources.mjs';
import {
    aplicarCuraDaForma,
    aplicarPenalidadesLua,
    alvoDaHemodialise,
    blockedByDeath,
    chooseSpend,
    formDamageButtonHtml,
    formaTreinoHtml,
    rollDamage,
    treinoEquipado,
} from './combat-actions.mjs';
import { messageModeField, postCard, rollToChat, SYSTEM_ID, nasDialog } from './rolls.mjs';
import { confirmHit } from './combat-actions.mjs';
import { demonstracaoRito, novoIdAcao, ritoFormaExtraHtml } from './rito-combate.mjs';
import { formaDoItemParaRito } from '../core/rito-combate.mjs';
import { weaponDamageFormula, weaponProficient } from '../core/weapons.mjs';
import {
    ehGolpeComArma,
    formulaDoGolpe,
    ganhoDeEnergiaNoGolpe,
    golpeUsaArma,
    minimoDeEnergia,
} from '../core/trovao-hachiren.mjs';
const { DialogV2 } = foundry.applications.api;
/** Nome de exibição do status (statuses.mjs), para o cartão não mostrar a chave interna ("cegueira_parcial"). */
const NOME_DO_STATUS = new Map(STATUSES.map((s) => [s.id, s.name]));
/** Formas de catálogo por id: o Item com `catalogId` consulta a mesma regra de acerto (formHitRule). */
const CATALOGO_LEGADO = new Map(
    Object.values(FORMS)
        .flat()
        .map((f) => [f.id, f])
);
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
/** Nome da Respiração para o texto ao jogador ("Respiração das Chamas"), ou a chave se o catálogo não a conhece. */
const breathingNameOf = (key) => BREATHINGS.find((b) => b.key === key)?.name ?? String(key ?? '');
/**
 * Escolhe o nível e o PDR a investir de uma Forma tipada (Item). Cancelar, o X e "Executar" sem nível escolhível devolvem
 * `false`: o retorno do callback do DialogV2 é o `action` quando é nulo (`null` ou `undefined`), então `null` viraria
 * `'cancel'`, e a execução cairia no nível 1.
 */
export async function askFormItemLevel(actor, item) {
    if (blockedByDeath(actor, 'tecnica')) return null;
    const acessoPergaminho = podeUsarForma(actor, idPergaminhoDoItem(item), {
        breathing: item.system?.breathing,
    });
    if (!acessoPergaminho.ok) {
        ui.notifications.warn(`${item.name}: ${acessoPergaminho.motivo}`);
        return null;
    }
    const sys = actor.system;
    const executaveis = (item.system?.levels ?? []).filter(
        (l) => l.gap !== 'intencional' && l.mechanic
    );
    if (!executaveis.length) return ui.notifications.warn(`${item.name}: nenhum nível executável.`);
    const side = formSideInfo(item.system?.breathing, {
        primaryKey: sys.derived?.breathing?.key,
        secondaryKey: sys.derived?.secondaryBreathing?.key,
        primaryLevel: sys.derived?.breathingLevel ?? 1,
        secondaryLevel: sys.derived?.secondaryLevel ?? 0,
        pairCost: sys.derived?.breathingPair?.cost,
    });
    const bLevel = side.effectiveBreathingLevel;
    const pdrAvail = (sys.resources?.pdr?.value ?? 0) + (sys.passives?.ninjaPdr ?? 0);
    const red = sys.derived?.alma?.formPdrReduction ?? 0;
    const opcoes = levelOptions(item.system, {
        breathingLevel: bLevel,
        pdrAvail,
        reduction: red,
        extraPdr: side.extraPdr,
        extraPdv: side.extraPdv,
    });
    // Custo com a Concentração Total (mesma regra de useFormItem): o que o nível pede a mais que o PDR disponível já
    // conta com o desconto. Custo variável (pdrVariable) não tem número fixo e fica como está.
    const rodada = game.combat?.started ? game.combat.round : 0;
    for (const o of opcoes) {
        if (o.pdrVariable || typeof o.cost !== 'number') continue;
        const custo = custoComConcentracao(sys, {
            custoBase: o.cost,
            nivelForma: o.level,
            rodada,
        }).custo;
        const semPdr = (o.reasons ?? []).filter((r) => !String(r).startsWith('PDR insuficiente'));
        o.cost = custo;
        o.enabled = Boolean(o.usable) && pdrAvail >= custo;
        o.reasons = o.enabled ? semPdr : [...semPdr, `PDR insuficiente (${custo} necessário)`];
    }
    const rows = opcoes
        .map((o) => {
            const teto = o.pdrVariable?.max ?? null;
            const costLabel = o.pdrVariable
                ? `variável (mín. ${o.pdrVariable.min}${teto !== null ? `, máx. ${teto}` : ''}${side.extraPdr ? ` + ${side.extraPdr} par` : ''})`
                : o.pdrOpcional !== null
                  ? `opcional: até ${o.pdrOpcional} PDR (gasto na rolagem, não debitado aqui)`
                  : o.pdrSucesso !== null
                    ? `${o.cost} PDR (${o.pdrSucesso} se passar no teste)`
                    : `${o.cost} PDR${o.pdv ? ` + ${o.pdv} PDV` : ''}`;
            return `<label class="nas-level-option ${o.enabled ? '' : 'is-locked'}">
                <input type="radio" name="level" value="${o.level}" data-min="${o.pdrVariable?.min ?? ''}" data-max="${teto ?? ''}" ${o.enabled ? '' : 'disabled'}>
                <strong>Nível ${o.level}</strong> <span>${esc(costLabel)}</span> <span>${esc(o.label)}</span>
                ${o.reasons.length ? `<small class="nas-muted">${esc(o.reasons.join(' · '))}</small>` : ''}
            </label>`;
        })
        .join('');
    const hasVar = executaveis.some((l) => l.cost?.pdrVariable);
    // Teste opcional que reduz o custo (Lua 4ª N4): quem decide é o praticante, e o teste sai antes do débito.
    const comTeste = opcoes.find((o) => o.teste);
    const needsDanoInicial = executaveis.some(
        (l) => l.test?.cdFrom === 'dano-inicial' || l.mechanic === 'ataque-teste-alvo'
    );
    const pairNote = side.isSecondary
        ? ` · <strong>Secundária</strong>${side.extraPdr || side.extraPdv ? ` (+${side.extraPdr} PDR${side.extraPdv ? `, +${side.extraPdv} PDV` : ''} do par)` : ''}`
        : '';
    return DialogV2.wait(
        nasDialog({
            window: {
                title: `Executar: ${item.name}`,
            },
            position: {
                width: 520,
            },
            content: `<div class="nas-dialog">
            <p>${esc(breathingNameOf(item.system?.breathing))} · Nível de Respiração <strong>${bLevel}</strong>${pairNote} · PDR disponível: <strong>${pdrAvail}</strong>${red ? ` (redução Alma: -${red} PDR)` : ''}</p>
            <div class="nas-level-list">${rows}</div>
            ${hasVar ? `<label class="nas-dialog-field">PDR a investir (se custo variável)<input type="number" name="invest" min="1" value="2"></label>` : ''}
            ${comTeste ? `<label class="nas-dialog-field"><input type="checkbox" name="testeFdv"> Fazer o teste de ${esc(comTeste.teste.attr)} CD ${esc(comTeste.teste.cd.base)} (sucesso: ${comTeste.pdrSucesso} PDR; falha ou sem teste: ${comTeste.cost} PDR)</label>` : ''}
            ${needsDanoInicial ? `<label class="nas-dialog-field">Dano do ataque inicial (se a Forma depender do golpe)<input type="number" name="danoInicial" min="0" value="0"></label>` : ''}
            <label class="nas-dialog-field">Bônus manual no dano<input type="text" name="manual" placeholder="ex.: +2, 1d4"></label>
            ${messageModeField()}
        </div>`,
            render: (ev, dialog) => {
                const enabled = [
                    ...dialog.element.querySelectorAll('input[name="level"]:not(:disabled)'),
                ];
                if (enabled.length) enabled.at(-1).checked = true;
                // O campo de investimento acompanha o teto do nível marcado (mínimo e máximo), e corrige o valor digitado.
                const invest = dialog.element.querySelector('input[name="invest"]');
                const sincronizar = () => {
                    const marcado = dialog.element.querySelector('input[name="level"]:checked');
                    if (!invest || !marcado || marcado.dataset.min === '') return;
                    const min = Number(marcado.dataset.min);
                    const max = marcado.dataset.max === '' ? null : Number(marcado.dataset.max);
                    invest.min = String(min);
                    if (max === null) invest.removeAttribute('max');
                    else invest.max = String(max);
                    const atual = Number(invest.value);
                    const corrigido = Math.min(max ?? Infinity, Math.max(min, Number.isFinite(atual) ? atual : min));
                    invest.value = String(corrigido);
                };
                dialog.element
                    .querySelectorAll('input[name="level"]')
                    .forEach((r) => r.addEventListener('change', sincronizar));
                sincronizar();
            },
            buttons: [
                {
                    action: 'use',
                    label: 'Executar Forma',
                    default: true,
                    callback: (e, b) => {
                        const level = Number(b.form.elements.level?.value);
                        if (!Number.isInteger(level)) {
                            ui.notifications.warn(
                                `${item.name}: nenhum nível disponível para executar agora.`
                            );
                            return false;
                        }
                        return {
                            level,
                            invest: b.form.elements.invest
                                ? Number(b.form.elements.invest.value)
                                : undefined,
                            danoInicial: b.form.elements.danoInicial
                                ? Number(b.form.elements.danoInicial.value)
                                : undefined,
                            testeFdv: b.form.elements.testeFdv?.checked === true,
                            manual: b.form.elements.manual?.value ?? '',
                            messageMode: b.form.elements.messageMode?.value,
                        };
                    },
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    callback: () => false,
                },
            ],
            rejectClose: false,
        })
    );
}
/**
 * Linha da Maré Crescente no card do Modo I: faixa de Gotas (não consome), fórmula por alvo e quantos alvos marcados
 * estão a até 6 m do usuário (canvas.grid.measurePath, Foundry v14). Sem cena, token ou alvo marcado, a regra mínima vale só
 * para o usuário e o card avisa para conferir os alvos (decisão do operador, 2026-12-28).
 */
function linhaMareCrescente(actor) {
    const gotas = Number(actor.system?.breathingResources?.['gotas-de-vida']) || 0;
    const formula = bonusMareCrescente(gotas);
    if (!formula)
        return `<p><strong>Maré Crescente:</strong> sem bônus com ${gotas} Gota(s) (faixas: 2–3, 4–5, 6–7).</p>`;
    const token = actor.getActiveTokens?.()[0] ?? null;
    const alvos = Array.from(game.user?.targets ?? []);
    const distancias = token
        ? alvos.map((t) => distanciaNaGrade(canvas?.grid, token.center, t.center))
        : [];
    if (!token || !alvos.length || distancias.some((d) => d === null))
        return `<p><strong>Maré Crescente:</strong> +${formula} por alvo com ${gotas} Gota(s), sem medir o raio de ${MARE_RAIO_M} m (sem cena, token ou alvo marcado): aplique só ao usuário e confira os alvos a até ${MARE_RAIO_M} m.</p>`;
    const dentro = alvosNaMare(distancias);
    return `<p><strong>Maré Crescente:</strong> +${formula} por alvo com ${gotas} Gota(s), sem consumir. ${dentro} de ${alvos.length} alvo(s) marcado(s) a até ${MARE_RAIO_M} m.</p>`;
}
/**
 * Trovão Hachiren (E, rodada 4): um golpe por vez. Acerto de cada golpe (com Vantagem enquanto a Energia cumpre o mínimo),
 * confirmação do acerto, dano da arma equipada no golpe que acerta, e +1 de Energia por golpe que acerta (até 2 por rodada).
 * A Energia e o contador da rodada são gravados ao fim. Devolve os golpes executados.
 */
async function executarGolpesHachiren(
    actor,
    item,
    plan,
    { weapon, energiaInicial = 0, messageMode, manual = '' }
) {
    const sys = actor.system;
    const minimo = minimoDeEnergia(plan);
    const count = Math.max(1, Number(plan.attack?.count) || 1);
    const bonusAcerto =
        (sys.derived?.bonuses?.acerto?.total ?? 0) +
        acertoStatusTotal(actor.statuses) +
        (Number(plan.attack?.bonus) || 0);
    const armaFormula = weaponDamageFormula(
        weapon.system,
        weapon.system.profile ?? {},
        sys.derived?.attributes,
        {
            proficient: weaponProficient(sys, weapon),
            level: sys.level,
            secondary: false,
        }
    );
    const demais = planDamageSummary(
        plan.damage.filter((d) => !d.weapon && d.when !== 'acerto')
    ).formula;
    const extraAcerto = plan.damage
        .filter((d) => d.when === 'acerto' && !d.weapon)
        .reduce((s, d) => s + (Number(d.flat) || 0), 0);
    const tipos = planDamageSummary(plan.damage).types;
    const combate = game.combat?.started ? game.combat : null;
    const rodada = combate ? `${combate.id}:${combate.round}` : `execucao:${Date.now()}`;
    const guardado = sys.passives?.trovaoEnergia ?? {};
    let usados = guardado.rodada === rodada ? Number(guardado.usados) || 0 : 0;
    let energia = Number(energiaInicial) || 0;
    const golpes = [];
    const forja = forjaDoGolpe(actor);
    const idForja = forja ? novoIdAcao(actor, 'hachiren') : '';
    for (let i = 1; i <= count; i++) {
        const formulaAcerto = formulaDoGolpe(formHitFormula(sys.derived?.attributes, bonusAcerto), {
            energiaAtual: energia,
            minimo,
            vantagem: plan.attack?.advantage,
        });
        const roll = await rollToChat(
            formulaAcerto,
            actor,
            `${item.name} · Golpe ${i}/${count} · Acerto`,
            {
                messageMode,
            }
        );
        const natural = Number(roll.dice?.[0]?.results?.[0]?.result);
        const decisao = await confirmHit({
            index: i,
            of: count,
            total: roll.total,
            natural: Number.isFinite(natural) ? natural : null,
            threshold: 20,
            crit: false,
            cd: null,
            name: item.name,
        });
        if (!decisao || decisao.stop) break;
        const acertou = decisao.hit === true;
        const ganho = ganhoDeEnergiaNoGolpe({
            acertou,
            ganhosNaRodada: usados,
        });
        usados = ganho.ganhosNaRodada;
        energia += ganho.ganho;
        if (acertou) {
            if (!weapon.system.training) await confirmarAcertoForjado(actor, forja, `${idForja}:${i}`);
            const base = golpeUsaArma(i) ? armaFormula : demais;
            const formulaDano = extraAcerto ? `${base} + ${extraAcerto}` : base;
            await rollDamage(
                actor,
                formulaDano,
                `${item.name} · Golpe ${i}/${count}`,
                tipos,
                manual,
                {
                    messageMode,
                }
            );
        }
        golpes.push({
            i,
            total: roll.total,
            natural: Number.isFinite(natural) ? natural : null,
            acertou,
        });
        if (!decisao.continue) break;
    }
    await actor.update({
        'system.breathingResources.energia': energia,
        'system.passives.trovaoEnergia': {
            rodada,
            usados,
        },
    });
    return golpes;
}
/** Execute a typed `form` Item using `forms-exec.mjs#resolveLevel`. */
export async function useFormItem(
    actor,
    item,
    { level = 1, invest, escolha, danoInicial, testeFdv = false, manual = '', messageMode } = {}
) {
    if (!actor?.isOwner) return ui.notifications.error('Só o dono da ficha executa esta Forma.');
    if (blockedByDeath(actor, 'tecnica')) return null;
    const acessoPergaminho = podeUsarForma(actor, idPergaminhoDoItem(item), {
        breathing: item.system?.breathing,
    });
    if (!acessoPergaminho.ok) {
        ui.notifications.warn(`${item.name}: ${acessoPergaminho.motivo}`);
        return null;
    }
    const sys = actor.system;
    const formaMetal = item.system?.breathing === 'metal';
    const forjado = formaMetal && (item.system.itemKey === 'metal.5' || item.system.catalogId === FORJADO_ID);
    const forjaFinal = formaMetal && (item.system.itemKey === 'metal.8' || item.system.catalogId === FORJA_FINAL_ID);
    const combateForja = combateDaForja();
    if (forjaFinal && combateForja && sys.passives?.forjaFinalMetal === combateForja)
        return ui.notifications.warn(`${item.name}: uma vez por combate.`);
    const forjaConfirmavel = forjado || forjaFinal ? '' : forjaDoGolpe(actor);
    const attributesForjaFinal = forjaFinal ? { ...sys.derived?.attributes } : null;
    const levelObj = (item.system?.levels ?? []).find((l) => l.level === Number(level));
    if (!levelObj) return ui.notifications.warn(`${item.name}: nível ${level} não encontrado.`);
    // Rito da Batalha de Patente (L71, §5.8): com arma de treino, Forma que não se executa no duelo só é demonstrada.
    if (treinoEquipado(actor)) {
        const ritoGate = formaDoItemParaRito(item, levelObj, { catalogId: catalogIdOfFormItem(item.system) });
        if (!ritoGate.permiteExecucao) return demonstracaoRito(actor, item, ritoGate, messageMode);
    }
    const side = formSideInfo(item.system?.breathing, {
        primaryKey: sys.derived?.breathing?.key,
        secondaryKey: sys.derived?.secondaryBreathing?.key,
        primaryLevel: sys.derived?.breathingLevel ?? 1,
        secondaryLevel: sys.derived?.secondaryLevel ?? 0,
        pairCost: sys.derived?.breathingPair?.cost,
    });
    const weapon = actor.items.find((i) => i.type === 'weapon' && i.system.equipped);
    const flameBefore =
        item.system?.breathing === 'chamas' && weapon ? flameTier(weapon.system.heat) : null;
    const ctx = buildExecContext({
        attributes: sys.derived?.attributes,
        level: sys.level,
        breathingLevel: side.effectiveBreathingLevel,
        resources: sys.breathingResources,
        states: sys.breathingStates,
        weaponHeat: weapon?.system?.heat ?? 0,
        weaponStoneBreak: weapon?.system?.stoneBreak ?? 0,
        freeze: sys.passives?.freeze ?? 0,
        invest,
        escolha,
        danoInicial,
    });
    const { ok, problems, plan } = resolveLevel(levelObj, {
        ...ctx,
        niveisSaoQuantidade: item.system?.niveisSaoQuantidade === true,
    });
    if (!plan) {
        return ui.notifications.warn(`${item.name} N${level}: ${problems.join('; ')}`);
    }
    // Requisito de Energia ou de Nível não cumprido recusa antes de gastar PDR, ação ou recurso (Trovão Hachiren, L96).
    const naoCumpridos = requisitosNaoCumpridos(plan);
    if (naoCumpridos.length)
        return ui.notifications.warn(`${item.name} N${level}: ${naoCumpridos.join('; ')}.`);
    // Investimento fora do teto ou do mínimo recusa antes de gastar qualquer recurso (Íris do Céu Noturno: teto por nível).
    if (plan.cost?.recusa)
        return ui.notifications.warn(`${item.name} N${level}: ${plan.cost.recusa}.`);
    // Custo em recurso (Fluxo: 2 Cristais, L245) sem saldo recusa antes de gastar, como o PDR.
    const faltaRecurso = (plan.cost?.extras ?? []).find(
        (e) =>
            e.kind === 'recurso' &&
            !e.all &&
            Number(e.amount) > (Number(sys.breathingResources?.[keyOf(e.resource)]) || 0)
    );
    if (faltaRecurso)
        return ui.notifications.warn(
            `${item.name} N${level}: ${faltaRecurso.resource} insuficiente (${faltaRecurso.amount} necessário).`
        );
    // Revalidate and spend PDR (with Alma da Lâmina reduction + Dual Breathing pair cost + Iluminação Economia) and PDV (Sangue / pair)
    const red = sys.derived?.alma?.formPdrReduction ?? 0;
    const ability = sys.abilities ?? {};
    const illumination =
        game.combat?.started &&
        ability.illuminationForm === catalogExecIdOf(item.system) &&
        !ability.iluminacaoUsed &&
        sys.level >= 17
            ? ability.illuminationMastery
            : '';
    // Custo de PDR de um valor-base: Alma (redução), par Dual Breathing, Iluminação e Concentração Total (L110, L308-L311).
    const custoDePdr = (base) => {
        let c = Math.max(0, Math.max(0, Number(base) || 0) + side.extraPdr - red);
        if (illumination === 'economia') c = illuminationCost(c, 'economia');
        return custoComConcentracao(sys, {
            custoBase: c,
            nivelForma: level,
            rodada: game.combat?.started ? game.combat.round : 0,
        });
    };
    // Sem teste, o custo é o do nível (no custo condicional, o da falha: o pior caso, conferido antes de rolar).
    let conc = custoDePdr(custoComTeste(plan.cost, null));
    let pdrCost = conc.custo;
    const ninja = sys.passives?.ninjaPdr ?? 0;
    if ((sys.resources?.pdr?.value ?? 0) + ninja < pdrCost) {
        return ui.notifications.warn(
            `PDR insuficiente: ${item.name} N${level} custa ${pdrCost} PDR.`
        );
    }
    const pdvCost = Math.max(0, Number(plan.cost?.pdv) || 0) + side.extraPdv;
    if (pdvCost && (sys.resources?.pdv?.value ?? 0) <= pdvCost) {
        return ui.notifications.warn(
            `PDV insuficiente para pagar o custo de sangue (${pdvCost} PDV).`
        );
    }
    // O Item guarda a manobra em `maneuver` (SPEC); o nível pode trocá-la (Hemodiálise N3+ também aceita Reação).
    // Sem manobra nenhuma ação seria gasta.
    // Com mais de uma alternativa livre (Ataque, Única ou Reação), quem usa escolhe (Respiração do Sangue, L171).
    const actionSpec = itemActionSpec(levelObj.maneuver ?? item.system?.maneuver);
    const choices = actionOptions(actionSpec, sys.actions);
    if (!choices.length) {
        return ui.notifications.warn(
            `Sem ação disponível para ${item.name} (${actionSpec.label}).`
        );
    }
    let spend = choices[0];
    if (choices.length > 1) {
        spend = await chooseSpend(`${item.name}: qual ação gastar?`, choices);
        if (!spend) return null;
    }
    // Hemodiálise (2º Pacto, L171-L173): até uma utilização por rodada, qualquer que seja a ação (como na ficha).
    const rodada = game.combat?.started ? `${game.combat.id}:${game.combat.round}` : '';
    const hemodialise = item.system?.catalogId === 'sangue_02';
    if (hemodialise && rodada && sys.passives?.hemodialise === rodada) {
        return ui.notifications.warn(
            `${item.name}: uma utilização por rodada, qualquer que seja a ação.`
        );
    }
    // Hemodiálise: um alvo por toque (1,5 m), conferido antes de gastar PDR, ação ou a utilização da rodada.
    const alvoHemo = item.system?.catalogId === 'sangue_02' ? alvoDaHemodialise(actor) : null;
    if (alvoHemo?.erro) return ui.notifications.warn(alvoHemo.erro);
    // Mesma trava de Movimento e Reação da Forma em ficha (combat-actions useForm).
    if (spend.includes('movimento') && blockedByDeath(actor, 'movimento')) return null;
    if (spend.includes('reacao') && blockedByDeath(actor, 'reacao')) return null;
    // Trovão Hachiren (E): cada golpe usa o dano da arma equipada, então sem arma nada é gasto.
    const hachiren = ehGolpeComArma(plan);
    if (hachiren && !weapon)
        return ui.notifications.warn(
            `${item.name} N${level}: sem arma equipada: cada golpe usa o dano da arma. Equipe a arma e tente de novo.`
        );
    // Lua 4ª, N4 (teste de FDV CD 14, opcional): o teste sai antes do débito, e o custo segue o resultado (2 ou 3 PDR).
    let resultadoTeste = null;
    if (testeFdv && plan.cost?.pdrCondition === 'sucesso-teste' && plan.test) {
        const chave = String(plan.test.attr ?? 'FDV').toLowerCase();
        const valor = Number(sys.derived?.attributes?.[chave]) || 0;
        const roll = await rollToChat(
            `1d20 + ${valor}`,
            actor,
            `${item.name} · Teste de ${plan.test.attr} CD ${plan.test.cd}`,
            { messageMode }
        );
        const sucesso = roll.total >= plan.test.cd;
        resultadoTeste = { attr: plan.test.attr, cd: plan.test.cd, total: roll.total, sucesso };
        conc = custoDePdr(custoComTeste(plan.cost, sucesso));
        pdrCost = conc.custo;
    }
    const ninjaUsed = Math.min(ninja, pdrCost);
    // Recuperação de PDR e PDV: no pool do ator, com teto (module/core/recuperacao-pool.mjs), nunca em breathingResources.
    // Ao concluir (Nostalgia, Tinta 7ª N1) fica pendente até o início do próximo turno; o que depende de evento não aplica.
    const rec = classificarRecuperacoes(plan.resource, {
        aoConcluir: aoConcluirDoNivel(item.system?.catalogId, Number(level)),
    });
    // Hachiren: a Energia cresce por golpe que acerta (até 2 por rodada), e não uma vez por execução.
    const recursosDoPlano = plan.resource.filter(
        (r) => !/^(pdr|pdv)$/i.test(r.name) &&
            !(hachiren && /energia/i.test(r.name)) &&
            !(forjado && keyOf(r.name) === ACERTOS_FORJADOS)
    );
    // Recuperação com dado (cristal_02: +1 e 1d4 de PDV ao ativar): o dado sai no chat e soma à recuperação.
    for (const x of rec.imediatas) {
        if (!x.dado) continue;
        const rolagem = await rollToChat(x.dado, actor, `${item.name} · Recuperação de ${x.nome}`, { messageMode });
        x.delta += Number(rolagem.total) || 0;
    }
    const totImediato = totaisPorChave(rec.imediatas);
    const nextRes = applyResourceDeltas(
        sys.breathingResources,
        recursosDoPlano,
        plan.cost?.extras,
        item.system?.breathing
    );
    const pdrDepois = (sys.resources?.pdr?.value ?? 0) - (pdrCost - ninjaUsed);
    const update = {
        'system.resources.pdr.value': aplicarNoPool(
            pdrDepois,
            totImediato.pdr,
            sys.resources?.pdr?.max
        ),
        'system.breathingResources': nextRes,
    };
    if (forjado) {
        update['system.passives.forjaMetal'] = ativacaoForja(combateForja);
        nextRes[ACERTOS_FORJADOS] = 0;
    }
    if (forjaFinal) {
        update['system.passives.forjaMetal'] = novaForja();
        nextRes[ACERTOS_FORJADOS] = 0;
        if (combateForja) update['system.passives.forjaFinalMetal'] = combateForja;
    }
    if (conc.descontoRodada) update['system.suporte.concentracao.descontoRodada'] = conc.rodadaUso;
    const pdvDepois = (sys.resources?.pdv?.value ?? 0) - pdvCost;
    if (pdvCost || totImediato.pdv)
        update['system.resources.pdv.value'] = aplicarNoPool(
            pdvDepois,
            totImediato.pdv,
            sys.resources?.pdv?.max
        );
    if (ninjaUsed) update['system.passives.ninjaPdr'] = ninja - ninjaUsed;
    if (illumination) update['system.abilities.iluminacaoUsed'] = true;
    for (const k of spend) update[`system.actions.${k}`] = true;
    if (hemodialise && rodada) update['system.passives.hemodialise'] = rodada;
    if (nextRes.congelar !== undefined && nextRes.congelar !== sys.passives?.freeze) {
        update['system.passives.freeze'] = Math.min(5, Math.max(0, nextRes.congelar));
    }
    // Névoa · Véu Nebuloso: ativa automaticamente até o início do próximo turno ao usar Forma da Névoa.
    if (item.system?.breathing === 'nevoa') {
        const states = new Set(sys.breathingStates ?? []);
        if (!states.has('veu-nebuloso')) {
            states.add('veu-nebuloso');
            update['system.breathingStates'] = [...states];
        }
    }
    // Recuperação "ao concluir" ou de turno: pendente até o início do próximo turno do ator (combat-actions).
    const pend = totaisPorChave(rec.pendentes);
    if (pend.pdr || pend.pdv)
        update['system.passives.recuperacaoPendente'] = mesclarPendente(
            sys.passives?.recuperacaoPendente,
            pend.pdr,
            pend.pdv,
            item.name
        );
    // Manutenção por turno (cost.upkeep, em PDR): cobrada no início de cada turno do dono, até faltar PDR.
    const manut = plan.cost?.upkeep;
    if (manut?.amount > 0 && /pdr|pdv/i.test(manut.resource ?? ''))
        update['system.passives.manutencoes'] = gravarManutencao(
            lerManutencoes(sys.passives?.manutencoes),
            {
                id: item.id,
                nome: item.name,
                recurso: /pdv/i.test(manut.resource) ? 'pdv' : 'pdr',
                qtd: manut.amount,
            }
        );
    await actor.update(update);
    // Cura automática do Item (Última Transfusão, Hemodiálise): a mesma regra da ficha, pelo nível do catálogo.
    const idCura = catalogIdOfFormItem(item.system);
    const formCura = CATALOGO_LEGADO.get(idCura);
    const nivelCura = formCura?.levels?.find((l) => l.level === Number(level));
    if (nivelCura?.heal && (idCura === 'sangue_10' || idCura === 'sangue_02'))
        await aplicarCuraDaForma({
            actor,
            form: formCura,
            entry: nivelCura,
            alvoHemo,
            messageMode,
        });
    if (weapon) {
        const wPatch = {};
        if (item.system?.breathing === 'chamas' && nextRes['fogo-fatuo'] !== weapon.system.heat) {
            wPatch['system.heat'] = Math.min(60, Math.max(0, Number(nextRes['fogo-fatuo']) || 0));
        }
        if (item.system?.breathing === 'pedra' && nextRes.quebra !== weapon.system.stoneBreak) {
            wPatch['system.stoneBreak'] = Math.max(0, Number(nextRes.quebra) || 0);
        }
        if (Object.keys(wPatch).length) await weapon.update(wPatch);
    }
    // Build rich chat card from resolved plan
    const lines = [];
    if (resultadoTeste)
        lines.push(
            `<p><strong>Teste de ${esc(resultadoTeste.attr)}:</strong> ${resultadoTeste.total} contra CD ${resultadoTeste.cd}: ${resultadoTeste.sucesso ? 'sucesso' : 'falha'}, custo de ${pdrCost} PDR.</p>`
        );
    if (plan.cost?.pdrOpcional !== null && plan.cost?.pdrOpcional !== undefined)
        lines.push(
            `<p><strong>Custo opcional:</strong> até ${plan.cost.pdrOpcional} PDR, gastos na rolagem (não debitados aqui).</p>`
        );
    if (item.system?.niveisSaoQuantidade)
        lines.push(
            `<p><strong>Sementes:</strong> ${levelObj.level} semente(s) ativada(s) por ${pdrCost} PDR. Limite de quatro sementes por inimigo: conferir no alvo, porque o motor não conta por alvo. Plantar custa 1 PDR por acerto (não debitado aqui).</p>`
        );
    const linhasRec = [];
    if (rec.imediatas.length)
        linhasRec.push(`recuperado agora: ${rec.imediatas.map((x) => `${x.nome} +${x.delta}`).join(' · ')}`);
    if (rec.pendentes.length)
        linhasRec.push(
            `no início do próximo turno: ${rec.pendentes.map((x) => `${x.nome} +${x.delta}`).join(' · ')} (cancela se receber dano antes)`
        );
    if (rec.fora.length)
        linhasRec.push(
            `condição de evento, não aplicada: ${rec.fora.map((x) => `${x.nome} +${x.delta} (${x.condicao || x.when})`).join(' · ')}`
        );
    if (linhasRec.length) lines.push(`<p><strong>Recuperação:</strong> ${esc(linhasRec.join('. '))}.</p>`);
    if (plan.cost?.upkeep?.amount > 0)
        lines.push(
            `<p><strong>Manutenção:</strong> ${plan.cost.upkeep.amount} ${esc(plan.cost.upkeep.resource || 'PDR')} por turno, cobrados no início de cada turno do usuário; a Forma se encerra quando faltar o recurso.</p>`
        );
    if (plan.test && !resultadoTeste)
        lines.push(
            plan.test.fromRoll === 'acerto'
                ? `<p><strong>Teste do usuário:</strong> ${esc(plan.test.attr)} contra o Acerto do inimigo (a rolagem que este teste reduz, L388-L392).</p>`
                : `<p><strong>${plan.test.who === 'self' ? 'Teste do usuário' : 'Teste do alvo'}:</strong> ${esc(plan.test.attr)} contra <strong>CD ${plan.test.cd}</strong>.</p>`
        );
    if (plan.apply?.length)
        lines.push(
            `<p><strong>Status:</strong> ${plan.apply.map((a) => esc(NOME_DO_STATUS.get(a.status) ?? a.status)).join(', ')}.</p>`
        );
    if (plan.buff?.length) {
        lines.push(
            `<p><strong>Bônus:</strong> ${plan.buff.map((b) => esc(buffLabel(b))).join(' · ')}.</p>`
        );
    }
    if (plan.resource?.length) {
        lines.push(
            `<p><strong>Recursos:</strong> ${plan.resource.map((r) => esc(linhaDeRecurso(r))).join(' · ')}.</p>`
        );
    }
    // Maré Crescente no Modo I da Última Transfusão (Respiração do Sangue.md linha 372): bônus por alvo, sem consumir Gotas.
    if (catalogIdOfFormItem(item.system) === 'sangue_10') lines.push(linhaMareCrescente(actor));
    if (!ok && problems.length) {
        lines.push(
            `<p class="nas-muted"><em>Notas de contexto:</em> ${esc(problems.join(' · '))}</p>`
        );
    }
    // Acerto primeiro, como a Forma de catálogo (regra de 2026-12-27): só rola com rolagem de acerto do catálogo.
    // O acerto sai antes do cartão, que mostra o resultado e o botão de dano; sem acerto, o dano sai direto, como antes.
    const passiva = isPassiveForm({
        name: item.name,
        action: {
            label: actionSpec.label,
        },
    });
    // Sem dano e com Forma de catálogo de mesmo nível, vale a decisão de formHitRule. Com dano, o gatilho segue sem acerto
    // (o classificador do catálogo erra em buff com dano, como metal_02 e Ilusão de Granizo). veneno_04 tem o próprio
    // botão no catálogo, então não rola acerto aqui também.
    const catForm = CATALOGO_LEGADO.get(catalogExecIdOf(item.system));
    const catLevel = catForm?.levels?.find((l) => l.level === Number(level));
    const semDanoNoItem = !(levelObj.damage ?? []).length;
    const catalogRolls =
        semDanoNoItem && catForm && catLevel && item.system?.catalogId !== 'veneno_04'
            ? formHitRule(catForm, catLevel).rollsHit
            : null;
    const { rollsHit: hitFirstPlano } = planRollsHit(plan, {
        passive: passiva,
        catalogRolls,
    });
    // Hachiren rola cada golpe no executor próprio (abaixo), não no acerto único da Forma.
    const hitFirst = hitFirstPlano && !hachiren && !forjado;
    const hits = [];
    if (hitFirst) {
        // Mesma fórmula do catálogo (formHitFormula): melhor entre FOR e DEX, mais o canal de Acerto.
        const instinto =
            item.system?.breathing === 'nevoa'
                ? instintoNebulosoBonus(side.effectiveBreathingLevel)
                : 0;
        // Bônus da própria Forma (plan.attack.bonus: acerto fixo, condicional e atributos) soma ao canal de Acerto.
        // Status do Acerto (Forma atacando) entram na mesma soma que a rolagem e a ficha usam.
        const acerto =
            (sys.derived?.bonuses?.acerto?.total ?? 0) +
            acertoStatusTotal(actor.statuses) +
            instinto +
            (Number(plan.attack?.bonus) || 0);
        const count = Math.max(1, Number(plan.attack?.count) || 1);
        for (let i = 1; i <= count; i++) {
            const roll = await rollToChat(
                formulaDoAcertoDoPlano(formHitFormula(attributesForjaFinal ?? sys.derived?.attributes, acerto), plan),
                actor,
                `${item.name} · Acerto${instinto ? ` (+${instinto} Instinto Nebuloso)` : ''}${count > 1 ? ` (${i}/${count})` : ''}`,
                {
                    messageMode,
                }
            );
            const natural = Number(roll.dice?.[0]?.results?.[0]?.result);
            hits.push({
                total: roll.total,
                natural: Number.isFinite(natural) ? natural : null,
            });
        }
    }
    if (hachiren) {
        const golpes = await executarGolpesHachiren(actor, item, plan, {
            weapon,
            energiaInicial: nextRes.energia ?? sys.breathingResources?.energia ?? 0,
            messageMode,
            manual,
        });
        for (const g of golpes)
            hits.push({
                total: g.total,
                natural: g.natural,
            });
    }
    const dmg = planDamageSummary(plan.damage);
    // Rito da Batalha de Patente (L64): com arma de treino a Forma não rola dano.
    const treino = treinoEquipado(actor);
    const formula =
        treino || hachiren
            ? ''
            : flameBefore?.techniqueDie && dmg.formula
              ? `${dmg.formula} + ${flameBefore.techniqueDie}`
              : dmg.formula;
    // Uma linha de efeito, sem o cabeçalho "Nível N -" da nota do nível. O texto inteiro da Forma não vai para o chat.
    const efeito = formEffectLine(
        {
            description: '',
        },
        {
            effect: String(levelObj.note ?? '').replace(/^\s*Nível\s*\d+\s*[-–—]\s*/i, ''),
        }
    );
    const hitHtml = hits.length
        ? `<p class="nas-hit"><strong>Acerto:</strong> ${hits.map((h) => `${h.total}${h.natural === null ? '' : ` (d20 ${h.natural})`}`).join(' · ')}${formula ? ' · confirme o acerto antes do dano.' : ''}</p>`
        : '';
    const damageButton =
        hitFirst && formula
            ? formDamageButtonHtml({
                  actorUuid: actor.uuid,
                  formula,
                  label: `${item.name} (N${level})`,
                  types: dmg.types,
                  manual,
                  mode: messageMode ?? '',
              })
            : '';
    // Rito (L45, L58): categoria com o acerto de fato e id da Ação para não pontuar duas vezes.
    const ritoCartao = treino ? formaDoItemParaRito(item, levelObj, { catalogId: catalogIdOfFormItem(item.system), rollsHit: hitFirst }) : null;
    const acaoRito = treino ? novoIdAcao(actor, 'forma') : '';
    await postCard(
        actor,
        `<div class="nas-chat-card nas-chat-card--form">
            <h3>${esc(item.name)} <small>Nível ${level}</small></h3>
            <p>${esc(breathingNameOf(item.system?.breathing))} · ${pdrCost} PDR${pdvCost ? ` + ${pdvCost} PDV` : ''} · ${esc(item.system?.maneuver?.label || actionSpec.label || 'Ação')}</p>
            ${efeito ? `<p class="nas-effect">${esc(efeito)}</p>` : ''}
            ${forjado ? '<p><strong>Forjado na Batalha:</strong> ativo por 8 turnos. Confirme os golpes acertados para acumular os bônus.</p>' : ''}
            ${lines.join('')}
            ${hitHtml}
            ${treino ? formaTreinoHtml(actor, { acerto: hitFirst, mode: messageMode, rito: ritoCartao, crit: Boolean(hits.some((h) => h.natural >= 20)), acaoId: acaoRito }) + ritoFormaExtraHtml(actor, ritoCartao, { acaoId: acaoRito, messageMode: messageMode ?? '' }) : ''}
            ${damageButton}
        </div>`,
        messageMode,
        forjaConfirmavel && hitFirst && formula ? { forjaMetal: { ativacao: forjaConfirmavel } } : null
    );
    if (formula && !hitFirst) {
        await rollDamage(actor, formula, `${item.name} (N${level})`, dmg.types, manual, {
            messageMode,
        });
    }
    await aplicarPenalidadesLua(actor, idPergaminhoDoItem(item), {
        messageMode,
    });
    return plan;
}
