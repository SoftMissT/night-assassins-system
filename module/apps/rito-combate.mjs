/**
 * Rito da Batalha de Patente no combate: Marcas, confronto, manobras, Brecha e fim do duelo.
 * Regras puras: core/rito-regras.mjs e core/rito-combate.mjs. Fonte: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md
 *
 * Quem escreve: o dono da ficha registra a própria Marca (golpe, Forma). Confronto, manobras, Brecha, Oportunidade e
 * fim do duelo são do Mestre, que arbitra (o cartão de ataque já diz "O Mestre compara com a defesa do alvo"). Assim
 * nenhum cliente altera a ficha de outro duelista.
 */

import { postCard, nasDialog } from './rolls.mjs';
import {
    RITO_CATEGORIAS_FORMA as C,
    RITO_MAX_RODADAS,
    aplicarBrecha,
    avaliarEstadoDuelo,
    consumirBrecha,
    criarBrecha,
    MOTIVOS_ENCERRAMENTO_JUIZ,
    pontuarFormaOfensiva,
    resolverConfrontoAtaque,
    resolverDerrubar,
    resolverDesarmar,
    resolverDisputaTecnica,
    resolverFintar,
    resolverGuardaTecnica,
    tickBrechaFimTurno,
} from '../core/rito-regras.mjs';
import { RITO_FLAG_SCOPE, RITO_META_MARCAS, lerMarcasRito } from '../core/rito-patente.mjs';
import {
    RITO_FLAG_BLOQUEIO,
    RITO_FLAG_BONUS,
    RITO_FLAG_BRECHA,
    RITO_FLAG_QUEDA,
    RITO_FLAG_RODADA,
    RITO_FLAG_VANTAGEM,
    acaoJaPontuou,
    bloqueioDoDuelo,
    chaveDeRodada,
    descritorDeCategoria,
    lerRodadaRito,
    proximaRodadaRito,
} from '../core/rito-combate.mjs';

const DUELO_ENCERRADO = 'Duelo encerrado: o Mestre zera o placar para um novo duelo (Rito, §6).';
const ACAO_JA_PONTUOU = 'Esta Ação de Ataque já pontuou nesta rodada: golpe, Desarmar e Derrubar são alternativas (Rito, L45 e L58).';
const SO_MESTRE = 'Só o Mestre arbitra esta manobra do Rito.';

const aviso = (texto) => ui.notifications.warn(texto);
const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const campo = (nome) => `flags.${RITO_FLAG_SCOPE}.${nome}`;
const ehGM = () => Boolean(game.user?.isGM);
const escopoDe = (actor) => actor?.flags?.[RITO_FLAG_SCOPE] ?? {};

/** Id de uma Ação de Ataque ou de uso de Forma. Único por cartão; quem pontua registra o id na rodada. */
export const novoIdAcao = (actor, tag = 'uso') =>
    `${tag}:${actor.uuid}:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Ator do mundo: token não vinculado traz o ator sintético, e o estado do Rito vive no ator do mundo. */
const base = (ator) => (ator?.isToken ? (game.actors?.get?.(ator.id) ?? ator) : ator);

/** Duelistas (Caçadores) do combate, sem repetir o mesmo ator. Combatants é uma Collection no Foundry: usa map. */
export function duelistasDoCombate(combat) {
    const vistos = new Map();
    for (const c of combat?.combatants?.map?.((x) => x) ?? []) {
        const a = base(c?.actor);
        if (a?.type === 'slayer' && a.uuid && !vistos.has(a.uuid)) vistos.set(a.uuid, a);
    }
    return [...vistos.values()];
}

const outrosFlags = (ator, combat) =>
    duelistasDoCombate(combat)
        .filter((a) => a.uuid !== ator.uuid)
        .map((a) => a.flags);

/** Lê um valor numérico de um campo do diálogo; vazio ou inválido vira null. */
const numero = (valor) => {
    if (valor === '' || valor === null || valor === undefined) return null;
    const n = Number(valor);
    return Number.isFinite(n) ? n : null;
};

/** Diálogo do Mestre com campos numéricos. Devolve { nome: número } ou null se cancelou ou faltou valor obrigatório. */
async function pedirNumeros(titulo, campos) {
    const linhas = campos
        .map(
            (c) =>
                `<div class="nas-rito-campo"><label>${esc(c.label)}</label><input type="number" name="${esc(c.nome)}" value="${c.valor ?? ''}" step="1"></div>`
        )
        .join('');
    const resposta = await foundry.applications.api.DialogV2.wait(
        nasDialog({
            window: { title: titulo },
            content: `<div class="nas-dialog nas-rito-dialog">${linhas}</div>`,
            buttons: [
                {
                    action: 'ok',
                    label: 'Registrar',
                    default: true,
                    callback: (_ev, btn) =>
                        Object.fromEntries(
                            campos.map((c) => [c.nome, numero(btn.form?.elements?.[c.nome]?.value)])
                        ),
                },
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    if (!resposta) return null;
    const faltam = campos.filter((c) => !c.opcional && resposta[c.nome] === null);
    if (faltam.length) {
        aviso(`Informe ${faltam.map((c) => c.label).join(', ')}.`);
        return null;
    }
    return resposta;
}

/** Cartão de Marca Técnica (uso de Forma ou golpe), com a linha de vitória quando o duelo termina. */
function cartaoMarca(ator, { marcas, concedidas, origem, venceu }) {
    return `<div class="nas-chat-card"><p><strong>Marca Técnica (${esc(ator.name)}):</strong> ${marcas}/${RITO_META_MARCAS}${concedidas > 1 ? ` · +${concedidas} neste uso` : ''}${venceu ? ' — <strong>Vitória no Rito da Batalha de Patente!</strong>' : '.'}</p><p class="nas-muted">${esc(origem)} · Marca Técnica não altera PDV, PDR nem a ficha.</p></div>`;
}

/** Grava o placar do duelista e o contador da rodada (a rodada zera sozinha quando a chave muda). */
export async function registrarMarcasRito(ator, resultado, { combat = game.combat, acaoId = '' } = {}) {
    const chave = chaveDeRodada(combat);
    const campos = { [campo('ritoMarcas')]: resultado.marcasFinais };
    if (chave) campos[campo(RITO_FLAG_RODADA)] = proximaRodadaRito(ator.flags, chave, resultado.marcasNaRodadaFinais, acaoId);
    await ator.update(campos);
    // Qualquer caminho que pontua (golpe, Forma, Guarda, Disputa, Desarmar, Derrubar, oportunidade) passa por aqui:
    // a 3ª Marca encerra e bloqueia o duelo (§6, L77).
    if (avaliarEstadoDuelo({ marcasA: resultado.marcasFinais, marcasB: 0, rodada: 1 }).motivo === 'tres_marcas') {
        await bloquearDuelo(ator, combat);
    }
    return resultado;
}

/** Duelo encerrado: bloqueia o próprio duelista e, se o Mestre escreve, os demais do combate. */
async function bloquearDuelo(ator, combat) {
    await ator.update({ [campo(RITO_FLAG_BLOQUEIO)]: true });
    if (!ehGM()) return;
    for (const outro of duelistasDoCombate(combat)) {
        if (outro.uuid !== ator.uuid) await outro.update({ [campo(RITO_FLAG_BLOQUEIO)]: true });
    }
}

/**
 * Pontua um uso ofensivo (Forma com acerto ou golpe de treino acertado). `rito` é o descritor de classificarFormaRito.
 * Crítico não neutralizado rende Marca extra (L40). Um uso vale no máximo uma Marca normal (L65).
 */
export async function pontuarUsoRito(
    ator,
    { rito, crit = false, acaoId = '', combat = game.combat, messageMode, origem = 'Uso de Forma' } = {}
) {
    if (!ator.isOwner && !ehGM()) return aviso('Só o dono da ficha ou o Mestre registra Marca Técnica.');
    if (bloqueioDoDuelo(ator.flags, outrosFlags(ator, combat))) return aviso(DUELO_ENCERRADO);
    const chave = chaveDeRodada(combat);
    if (acaoJaPontuou(ator.flags, chave, acaoId)) return aviso(ACAO_JA_PONTUOU);
    const { marcas: naRodada } = lerRodadaRito(ator.flags, chave);
    const r = pontuarFormaOfensiva({
        categoria: rito.categoria,
        acertos: [
            {
                acertou: true,
                criticoOfensivo: Boolean(crit) && Boolean(rito.permiteCriticoExtra),
                neutralizado: false,
            },
        ],
        marcasAtuais: lerMarcasRito(ator.flags),
        marcasNaRodada: chave ? naRodada : 0,
    });
    if (!rito.pontuaPorUso) return aviso('Esta Forma não pontua no Rito (ver a categoria no Diário J).');
    if (!r.marcasConcedidas) return aviso('Nenhuma Marca a conceder: teto por rodada (2) ou total (3) atingido.');
    await registrarMarcasRito(ator, r, { combat, acaoId });
    const fim = avaliarEstadoDuelo({ marcasA: r.marcasFinais, marcasB: 0, rodada: 1 });
    if (fim.motivo === 'tres_marcas') await bloquearDuelo(ator, combat);
    await postCard(
        ator,
        cartaoMarca(ator, { marcas: r.marcasFinais, concedidas: r.marcasConcedidas, origem, venceu: fim.motivo === 'tres_marcas' }),
        messageMode
    );
    return r;
}

/** Mestre zera o placar: o duelista e os demais do combate voltam a 0, sem Brecha, queda, bônus ou bloqueio. */
export async function zerarRitoDuelo(ator, { combat = game.combat, messageMode } = {}) {
    if (!ehGM()) return aviso('Só o Mestre pode zerar o placar do Rito.');
    const limpo = {
        [campo('ritoMarcas')]: 0,
        [campo(RITO_FLAG_RODADA)]: null,
        [campo(RITO_FLAG_BLOQUEIO)]: false,
        [campo(RITO_FLAG_BRECHA)]: null,
        [campo(RITO_FLAG_QUEDA)]: null,
        [campo(RITO_FLAG_BONUS)]: null,
        [campo(RITO_FLAG_VANTAGEM)]: null,
        [campo('ritoGuarda')]: null,
    };
    await ator.update(limpo);
    for (const outro of duelistasDoCombate(combat)) {
        if (outro.uuid !== ator.uuid) await outro.update(limpo);
    }
    await postCard(
        ator,
        `<div class="nas-chat-card"><p><strong>Rito da Batalha de Patente:</strong> placar de ${esc(ator.name)} zerado (0/${RITO_META_MARCAS} Marcas Técnicas).</p></div>`,
        messageMode
    );
}

const motivoConfronto = {
    acerto_limpo: 'Golpe limpo: +1 Marca.',
    acerto_critico: 'Acerto com crítico: a Marca extra vale se o golpe não foi neutralizado.',
    defesa_venceu: 'A Defesa venceu (empate é da Defesa, L32).',
    critico_defensivo: 'Crítico defensivo (20 natural): golpe anulado; o defensor ganha +2 no próximo acerto contra o atacante.',
    falha_critica_ofensiva: 'Falha crítica ofensiva: o golpe falha e o defensor tem Ataque Padrão de oportunidade.',
};

/**
 * Confronto de um golpe de treino (L36–L45). Ataque: total e natural do cartão. Defesa: o total do defensor e o natural
 * dele, quando houver. Brecha e queda do alvo entram na Defesa e são consumidas aqui.
 */
export async function confrontoRito({
    atacante,
    alvo,
    ataque,
    defesa,
    combat = game.combat,
    messageMode,
} = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    if (!alvo) return aviso('Marque o alvo antes de registrar o confronto.');
    if (bloqueioDoDuelo(atacante.flags, outrosFlags(atacante, combat))) return aviso(DUELO_ENCERRADO);
    const chave = chaveDeRodada(combat);
    if (acaoJaPontuou(atacante.flags, chave, ataque.acaoId)) return aviso(ACAO_JA_PONTUOU);
    const { marcas: naRodada } = lerRodadaRito(atacante.flags, chave);
    const brecha = escopoDe(alvo)[RITO_FLAG_BRECHA] ?? null;
    const quedaAtiva = Boolean(escopoDe(alvo)[RITO_FLAG_QUEDA]?.ativa);
    const r = resolverConfrontoAtaque({
        ataqueTotal: ataque.total,
        defesaTotal: defesa.total,
        naturalAtaque: ataque.natural,
        naturalDefesa: defesa.natural,
        margemCritico: ataque.threshold ?? 20,
        marcasAtuais: lerMarcasRito(atacante.flags),
        marcasNaRodada: chave ? naRodada : 0,
        brechaAtiva: Boolean(brecha?.ativa),
        alvoCaido: quedaAtiva,
    });

    // A Defesa do alvo consome a Brecha e a queda que a enfrentaram (L67, L54).
    const camposAlvo = {};
    if (brecha?.ativa) camposAlvo[campo(RITO_FLAG_BRECHA)] = consumirBrecha(brecha).brecha;
    if (quedaAtiva) camposAlvo[campo(RITO_FLAG_QUEDA)] = null;
    if (r.bonusProximoAcertoDefensor) {
        camposAlvo[campo(RITO_FLAG_BONUS)] = { bonus: r.bonusProximoAcertoDefensor, contra: atacante.uuid };
    }
    if (Object.keys(camposAlvo).length) await alvo.update(camposAlvo);

    await registrarMarcasRito(atacante, r, { combat, acaoId: ataque.acaoId });
    if (r.marcasConcedidas > 0) {
        const fim = avaliarEstadoDuelo({ marcasA: r.marcasFinais, marcasB: 0, rodada: 1 });
        if (fim.motivo === 'tres_marcas') await bloquearDuelo(atacante, combat);
    }

    const linhas = [
        `Ataque <strong>${ataque.total}</strong> (natural ${ataque.natural ?? '—'}) contra Defesa <strong>${defesa.total}</strong> (natural ${defesa.natural ?? '—'}) de ${esc(alvo.name)}.`,
        motivoConfronto[r.motivo] ?? '',
    ];
    if (r.consumiuBrecha) linhas.push('Brecha consumida: −2 na Defesa.');
    if (quedaAtiva) linhas.push('Queda: −2 na primeira Defesa do alvo.');
    if (r.falhaCriticaDefensiva && r.acertou) linhas.push('Falha crítica defensiva: +1 Marca extra.');
    if (r.bonusProximoAcertoDefensor) {
        linhas.push(`${esc(alvo.name)} ganha +2 no próximo acerto contra ${esc(atacante.name)} até o fim do próximo turno. Aplicação: manual nesta entrega.`);
    }
    const botaoOportunidade = r.oportunidadeDefensor
        ? `<div class="nas-chat-buttons"><button type="button" data-nas-duelo="oportunidade" data-actor="${alvo.uuid}" data-acao="${esc(`oport:${ataque.acaoId ?? ''}`)}" data-mode="${esc(messageMode ?? '')}"><i class="fa-solid fa-person-running"></i> Oportunidade: o defensor acertou (+1 Marca)</button></div>`
        : '';
    await postCard(
        atacante,
        `<div class="nas-chat-card"><h3>Confronto do Rito</h3>${linhas.map((l) => `<p>${l}</p>`).join('')}<p class="nas-muted">Marcas de ${esc(atacante.name)}: ${r.marcasFinais}/${RITO_META_MARCAS}${r.venceu ? ' — <strong>Vitória no Rito da Batalha de Patente!</strong>' : ''}</p>${botaoOportunidade}</div>`,
        messageMode
    );
    return r;
}

/** Oportunidade (L42): o defensor acertou o Ataque Padrão de oportunidade. Vale uma Marca, sem crítico. */
export async function oportunidadeRito(alvo, { acaoId = '', combat = game.combat, messageMode } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    return pontuarUsoRito(alvo, {
        rito: descritorDeCategoria(C.OFENSIVA_UM_ACERTO),
        crit: false,
        acaoId,
        combat,
        messageMode,
        origem: 'Oportunidade (falha crítica do atacante, L42)',
    });
}

/**
 * Manobras de Ação de Ataque (Desarmar e Derrubar, L53–L54) e de Ação Especial (Fintar e Guarda técnica, L55–L56).
 * Os totais vêm do Mestre, que rolou no chat. Desarmar e Derrubar consomem a Ação de Ataque do golpe (L58).
 */
export async function manobraRito(tipo, { atacante, alvo = null, acaoId = '', combat = game.combat, messageMode, valores = {} } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    if (bloqueioDoDuelo(atacante.flags, outrosFlags(atacante, combat))) return aviso(DUELO_ENCERRADO);
    const chave = chaveDeRodada(combat);
    const { marcas: naRodada } = lerRodadaRito(atacante.flags, chave);

    if (tipo === 'desarmar' || tipo === 'derrubar') {
        if (acaoJaPontuou(atacante.flags, chave, acaoId)) return aviso(ACAO_JA_PONTUOU);
        const args = {
            ataqueTotal: valores.ataque,
            defesaTotal: valores.defesa,
            marcasAtuais: lerMarcasRito(atacante.flags),
            marcasNaRodada: chave ? naRodada : 0,
        };
        const r = tipo === 'desarmar' ? resolverDesarmar(args) : resolverDerrubar(args);
        await registrarMarcasRito(atacante, r, { combat, acaoId });
        const linhas = [];
        if (tipo === 'desarmar') {
            linhas.push(r.sucesso ? 'Arma de treino caiu adjacente: recuperar exige a próxima Ação de Movimento do alvo.' : 'O desarme falhou.');
        } else {
            if (r.sucesso && alvo) await alvo.update({ [campo(RITO_FLAG_QUEDA)]: { ativa: true, contra: atacante.uuid } });
            linhas.push(r.sucesso ? `${esc(alvo?.name ?? 'O alvo')} caiu: levantar exige Movimento e a primeira Defesa tem −2.` : 'A queda falhou.');
        }
        await postCard(
            atacante,
            `<div class="nas-chat-card"><h3>${tipo === 'desarmar' ? 'Desarmar' : 'Derrubar'} (Rito)</h3><p>Ataque ${esc(valores.ataque)} contra ${esc(valores.defesa)}.</p>${linhas.map((l) => `<p>${l}</p>`).join('')}<p class="nas-muted">Marcas: ${r.marcasFinais}/${RITO_META_MARCAS}${r.venceu ? ' — <strong>Vitória no Rito da Batalha de Patente!</strong>' : ''}</p></div>`,
            messageMode
        );
        if (r.marcasConcedidas > 0 && avaliarEstadoDuelo({ marcasA: r.marcasFinais, marcasB: 0, rodada: 1 }).motivo === 'tres_marcas') {
            await bloquearDuelo(atacante, combat);
        }
        return r;
    }

    if (tipo === 'fintar') {
        if (atacante.system?.actions?.especial) return aviso('Ação Especial já usada neste turno.');
        const r = resolverFintar({ testeAtacanteTotal: valores.ataque, testeDefensorTotal: valores.defesa });
        await atacante.update({ 'system.actions.especial': true, ...(r.vantagemProximoAtaque ? { [campo(RITO_FLAG_VANTAGEM)]: { ativa: true } } : {}) });
        await postCard(
            atacante,
            `<div class="nas-chat-card"><h3>Fintar (Rito)</h3><p>${esc(atacante.name)} ${valores.ataque} contra ${valores.defesa}: ${r.sucesso ? '<strong>Vantagem no próximo ataque deste turno</strong> (aplicação manual nesta entrega). Não pontua por si só.' : 'a finta falhou.'}</p></div>`,
            messageMode
        );
        return r;
    }

    if (tipo === 'guarda') {
        if (atacante.system?.actions?.especial) return aviso('Ação Especial já usada neste turno.');
        await atacante.update({ 'system.actions.especial': true, [campo('ritoGuarda')]: { ativa: true, chave } });
        await postCard(
            atacante,
            `<div class="nas-chat-card"><h3>Guarda técnica (Rito)</h3><p>${esc(atacante.name)} declara Guarda técnica até o início do próximo turno. Um Bloqueio ou Esquiva que superar o ataque por 5 ou mais dá +1 Marca, no máximo uma vez por rodada.</p></div>`,
            messageMode
        );
        return null;
    }

    if (tipo === 'guardaDefesa') {
        const guarda = escopoDe(atacante)['ritoGuarda'];
        if (!guarda?.ativa) return aviso(`${atacante.name} não declarou Guarda técnica neste turno.`);
        const guardaId = `guarda:${chave ?? 'avulsa'}`;
        if (acaoJaPontuou(atacante.flags, chave, guardaId)) return aviso('A Guarda técnica já pontuou nesta rodada.');
        const r = resolverGuardaTecnica({
            ataqueTotal: valores.ataque,
            defesaTotal: valores.defesa,
            jaPontuouNaRodada: acaoJaPontuou(atacante.flags, chave, guardaId),
            marcasAtuais: lerMarcasRito(atacante.flags),
            marcasNaRodada: chave ? naRodada : 0,
        });
        if (r.sucesso) await registrarMarcasRito(atacante, r, { combat, acaoId: guardaId });
        await postCard(
            atacante,
            `<div class="nas-chat-card"><h3>Guarda técnica (Rito)</h3><p>Defesa ${valores.defesa} contra ataque ${valores.ataque}: margem ${r.margem}. ${r.sucesso ? `<strong>+1 Marca</strong> (${r.marcasFinais}/${RITO_META_MARCAS}).` : 'Margem insuficiente: precisa de 5 ou mais.'}</p></div>`,
            messageMode
        );
        return r;
    }
    return null;
}

/** Brecha (L67): o controle vencido vira −2 na próxima Defesa do alvo. Brechas não se acumulam. */
export async function criarBrechaRito(alvo, usuario, { combat = game.combat, messageMode } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    if (!alvo) return aviso('Marque o alvo do controle antes de criar a Brecha.');
    const nova = criarBrecha({ usuarioId: usuario.id });
    nova.criadaNesteTurno = combat?.combatant?.actor?.id === usuario.id;
    const aplicada = aplicarBrecha(escopoDe(alvo)[RITO_FLAG_BRECHA] ?? null, nova);
    aplicada.criadaNesteTurno = nova.criadaNesteTurno;
    await alvo.update({ [campo(RITO_FLAG_BRECHA)]: aplicada });
    await postCard(
        usuario,
        `<div class="nas-chat-card"><p><strong>Brecha (Rito):</strong> ${esc(alvo.name)} tem −2 na próxima Defesa até o fim do próximo turno de ${esc(usuario.name)}.</p></div>`,
        messageMode
    );
    return aplicada;
}

/** Disputa técnica (L68): para dano automático ou persistente. Com teste próprio da Forma, usa o resultado dele. */
export async function disputaRito(atacante, { acaoId = '', rito, combat = game.combat, messageMode, valores = {} } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    if (bloqueioDoDuelo(atacante.flags, outrosFlags(atacante, combat))) return aviso(DUELO_ENCERRADO);
    const chave = chaveDeRodada(combat);
    if (acaoJaPontuou(atacante.flags, chave, acaoId)) return aviso(ACAO_JA_PONTUOU);
    const { marcas: naRodada } = lerRodadaRito(atacante.flags, chave);
    const r = resolverDisputaTecnica({
        ataqueTotal: valores.ataque,
        defesaTotal: valores.defesa,
        usaTesteDaForma: Boolean(rito?.usaTesteDaForma),
        passouTesteForma: Boolean(valores.passou),
        marcasAtuais: lerMarcasRito(atacante.flags),
        marcasNaRodada: chave ? naRodada : 0,
    });
    if (r.sucesso) await registrarMarcasRito(atacante, r, { combat, acaoId });
    await postCard(
        atacante,
        `<div class="nas-chat-card"><h3>Disputa técnica (Rito)</h3><p>${r.sucesso ? '<strong>Disputa vencida: +1 Marca.</strong>' : 'Disputa perdida: sem Marca.'} O dano persistente não é aplicado no duelo.</p><p class="nas-muted">Marcas: ${r.marcasFinais}/${RITO_META_MARCAS}</p></div>`,
        messageMode
    );
    return r;
}

/** Juiz encerra o duelo a qualquer momento (L80): risco físico, arma inadequada, descontrole, infração ou desistência. */
export async function encerrarDueloPeloJuiz(ator, { combat = game.combat, messageMode } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    const escolha = await foundry.applications.api.DialogV2.wait(
        nasDialog({
            window: { title: 'Juiz encerra o duelo' },
            content: `<div class="nas-dialog nas-rito-dialog"><label>Motivo</label><select name="motivo">${MOTIVOS_ENCERRAMENTO_JUIZ.map((m) => `<option value="${m}">${m.replace(/_/g, ' ')}</option>`).join('')}</select></div>`,
            buttons: [
                {
                    action: 'ok',
                    label: 'Encerrar duelo',
                    default: true,
                    callback: (_ev, btn) => btn.form?.elements?.motivo?.value ?? null,
                },
                { action: 'cancel', label: 'Cancelar', callback: () => false },
            ],
            rejectClose: false,
        })
    );
    if (!MOTIVOS_ENCERRAMENTO_JUIZ.includes(escolha)) return null;
    const fim = avaliarEstadoDuelo({ marcasA: lerMarcasRito(ator.flags), marcasB: 0, rodada: 1, encerramentoJuiz: escolha });
    await bloquearDuelo(ator, combat);
    await postCard(
        ator,
        `<div class="nas-chat-card"><p><strong>Duelo encerrado pelo juiz</strong> (${esc(escolha.replace(/_/g, ' '))}). Sem vencedor automático; sem promoção nem XP.</p><p class="nas-muted">${fim.encerrado ? 'Novas Marcas bloqueadas até o Mestre zerar o placar.' : ''}</p></div>`,
        messageMode
    );
    return fim;
}

/** Forma letal (L71): com arma de treino não se executa. Só demonstração, sem PDR, ação ou Marca. */
export async function demonstracaoRito(ator, form, rito, messageMode) {
    await postCard(
        ator,
        `<div class="nas-chat-card"><h3>${esc(form.name)}</h3><p class="nas-muted"><strong>Demonstração no Rito</strong> (${esc(rito.secao)}): ${esc(rito.resumo)}</p><p class="nas-muted">Sem PDR, sem ação e sem Marca Técnica.</p></div>`,
        messageMode
    );
}

/**
 * Botões do Mestre no cartão de uma Forma com arma de treino: Brecha para controle extremo (L67) e disputa técnica
 * para dano persistente ou automático (L68). Os demais efeitos vêm do próprio cartão.
 */
export function ritoFormaExtraHtml(ator, rito, { acaoId = '', messageMode = '' } = {}) {
    const dados = `data-actor="${ator.uuid}" data-acao="${esc(acaoId)}" data-mode="${esc(messageMode ?? '')}"`;
    const partes = [];
    if (rito?.geraBrecha) {
        partes.push(`<button type="button" data-nas-duelo="brecha" ${dados}><i class="fa-solid fa-link-slash"></i> Controle vencido: criar Brecha (Mestre)</button>`);
    }
    if (rito?.exigeDisputaTecnica) {
        partes.push(`<button type="button" data-nas-duelo="disputa" data-usa-teste="${rito.usaTesteDaForma ? 1 : 0}" ${dados}><i class="fa-solid fa-scale-balanced"></i> Disputa técnica (Mestre)</button>`);
    }
    return partes.length ? `<div class="nas-chat-buttons">${partes.join('')}</div>` : '';
}

/** Botões do Mestre no cartão de um golpe de arma de treino: confronto, manobras e encerramento do juiz. */
export function ritoAtaqueHtml(ator, { acaoId = '', total = '', natural = '', threshold = 20, messageMode = '' } = {}) {
    const dados = `data-actor="${ator.uuid}" data-acao="${esc(acaoId)}" data-total="${esc(total)}" data-natural="${esc(natural ?? '')}" data-threshold="${threshold}" data-mode="${esc(messageMode ?? '')}"`;
    return `<div class="nas-chat-buttons nas-rito-mestre">
        <button type="button" data-nas-duelo="confronto" ${dados}><i class="fa-solid fa-scale-balanced"></i> Confronto: defesa do alvo (Mestre)</button>
        <button type="button" data-nas-duelo="desarmar" ${dados}><i class="fa-solid fa-hand"></i> Desarmar (Mestre)</button>
        <button type="button" data-nas-duelo="derrubar" ${dados}><i class="fa-solid fa-person-falling"></i> Derrubar (Mestre)</button>
        <button type="button" data-nas-duelo="fintar" ${dados}><i class="fa-solid fa-masks-theater"></i> Fintar (Mestre)</button>
        <button type="button" data-nas-duelo="guarda" ${dados}><i class="fa-solid fa-shield"></i> Declarar Guarda técnica (Mestre)</button>
        <button type="button" data-nas-duelo="guardaDefesa" ${dados}><i class="fa-solid fa-shield-halved"></i> Defesa vs Guarda técnica (Mestre)</button>
        <button type="button" data-nas-duelo="juiz" ${dados}><i class="fa-solid fa-gavel"></i> Juiz encerra o duelo (Mestre)</button>
    </div>`;
}

/**
 * Despacho dos botões do Mestre (data-nas-duelo). Pede os totais no diálogo; o total do cartão vem como sugestão.
 * `alvo` é o alvo marcado no momento do clique.
 */
export async function acionarDueloRito(tipo, { ator, ds = {}, alvo = null, combat = game.combat, messageMode } = {}) {
    if (!ehGM()) return aviso(SO_MESTRE);
    const sugestaoAtaque = numero(ds.total);
    const naturalDoCartao = numero(ds.natural);
    const threshold = numero(ds.threshold) ?? 20;
    if (tipo === 'oportunidade') return oportunidadeRito(ator, { acaoId: ds.acao ?? '', combat, messageMode });
    if (tipo === 'brecha') return criarBrechaRito(alvo, ator, { combat, messageMode });
    if (tipo === 'juiz') return encerrarDueloPeloJuiz(ator, { combat, messageMode });
    // A Guarda técnica é do defensor (quem bloqueia ou esquiva): declarada e avaliada sobre o alvo marcado.
    if (tipo === 'guarda') {
        if (!alvo) return aviso('Marque o defensor antes de declarar a Guarda técnica.');
        return manobraRito('guarda', { atacante: alvo, combat, messageMode });
    }
    if (tipo === 'confronto') {
        const v = await pedirNumeros('Confronto do Rito: defesa do alvo', [
            { nome: 'defesa', label: 'Total da Defesa (Bloqueio ou Esquiva)' },
            { nome: 'natural', label: 'Natural da Defesa (d20, se rolou)', opcional: true },
        ]);
        if (!v) return null;
        return confrontoRito({
            atacante: ator,
            alvo,
            ataque: { total: sugestaoAtaque, natural: naturalDoCartao, threshold, acaoId: ds.acao ?? '' },
            defesa: { total: v.defesa, natural: v.natural },
            combat,
            messageMode,
        });
    }
    if (tipo === 'disputa') {
        const campos = [{ nome: 'ataque', label: 'Total do usuário (FOR ou DEX)' }, { nome: 'defesa', label: 'Total do alvo (FOR ou DEX)' }];
        if (ds.usaTeste === '1') campos.splice(1, 1, { nome: 'passou', label: 'Teste da Forma vencido? (1 sim, 0 não)' });
        const v = await pedirNumeros('Disputa técnica do Rito', campos);
        if (!v) return null;
        const rito = descritorDeCategoria(C.DANO_PERSISTENTE_NECROTICO, { pontuaPorUso: true });
        return disputaRito(ator, {
            acaoId: ds.acao ?? '',
            rito: { ...rito, usaTesteDaForma: ds.usaTeste === '1' },
            combat,
            messageMode,
            valores: { ataque: v.ataque, defesa: v.defesa, passou: v.passou === 1 },
        });
    }
    if (tipo === 'desarmar' || tipo === 'derrubar' || tipo === 'fintar' || tipo === 'guardaDefesa') {
        const rotulo = { desarmar: 'Desarmar', derrubar: 'Derrubar', fintar: 'Fintar', guardaDefesa: 'Defesa vs Guarda técnica' }[tipo];
        const campos = [
            { nome: 'ataque', label: tipo === 'fintar' ? 'Total do Fintar (INT ou CAR)' : 'Total do atacante', valor: sugestaoAtaque ?? '' },
            { nome: 'defesa', label: tipo === 'fintar' ? 'Total do alvo (SAB ou INT)' : 'Total do defensor' },
        ];
        const v = await pedirNumeros(`${rotulo} do Rito`, campos);
        if (!v) return null;
        // Defesa vs Guarda técnica: a Guarda é do defensor (alvo); as demais manobras são do atacante (ator).
        if (tipo === 'guardaDefesa') {
            if (!alvo) return aviso('Marque o defensor antes de avaliar a Guarda técnica.');
            return manobraRito(tipo, { atacante: alvo, alvo: ator, acaoId: '', combat, messageMode, valores: v });
        }
        return manobraRito(tipo, { atacante: ator, alvo, acaoId: ds.acao ?? '', combat, messageMode, valores: v });
    }
    return null;
}

/**
 * Fim de rodada (L78–L79): duelo com dois Caçadores e placar já em jogo. Só o Mestre avalia (hook de turno).
 * Ao virar a 6ª rodada, `emDesempate` vale: empate técnico encerra sem vencedor.
 */
export async function avaliarFimDeRodadaRito(combat, prior, { messageMode } = {}) {
    if (!ehGM() || !(prior?.round >= 1)) return null;
    // Só duelo de treino: os dois Caçadores precisam estar com arma de treino equipada (L19); combate real não entra aqui.
    const duelistas = duelistasDoCombate(combat).filter(
        (a) => [...(a.items ?? [])].some((i) => i.type === 'weapon' && i.system?.equipped && i.system?.training === true)
    );
    if (duelistas.length !== 2) return null;
    const [a, b] = duelistas;
    if (bloqueioDoDuelo(a.flags, [b.flags])) return null;
    const fim = avaliarEstadoDuelo({
        marcasA: lerMarcasRito(a.flags),
        marcasB: lerMarcasRito(b.flags),
        rodada: prior.round,
        emDesempate: prior.round > RITO_MAX_RODADAS,
    });
    if (fim.encerrado) {
        for (const d of duelistas) await d.update({ [campo(RITO_FLAG_BLOQUEIO)]: true });
        const texto = fim.vencedor
            ? `Vence ${esc(fim.vencedor === 'A' ? a.name : b.name)} (${fim.motivo === 'fim_5_rodadas' ? 'mais Marcas após 5 rodadas' : 'rodada extra decisiva'}).`
            : 'Empate técnico: não se força um vencedor.';
        await postCard(a, `<div class="nas-chat-card"><p><strong>Rito: duelo encerrado.</strong> ${texto} Marcas: ${fim.marcasA} × ${fim.marcasB}.</p></div>`, messageMode);
    } else if (fim.rodadaExtraDesempate) {
        await postCard(a, `<div class="nas-chat-card"><p><strong>Rito: empate após a 5ª rodada.</strong> Rodada extra decisiva. Marcas: ${fim.marcasA} × ${fim.marcasB}.</p></div>`, messageMode);
    }
    return fim;
}

/** Fim do turno do usuário: a Brecha que ele criou perde a marca de "criada neste turno" ou expira (L67). */
export async function tickBrechaRito(usuario, combat) {
    if (!ehGM()) return;
    for (const d of duelistasDoCombate(combat)) {
        const brecha = escopoDe(d)[RITO_FLAG_BRECHA];
        if (!brecha?.ativa) continue;
        const novo = tickBrechaFimTurno(brecha, usuario.id);
        if (novo !== brecha) await d.update({ [campo(RITO_FLAG_BRECHA)]: novo ?? null });
    }
}

/** Início do turno do Caçador: a Guarda técnica declarada vale até aqui (L56). */
export async function expirarGuardaRito(ator) {
    if (!ehGM() || !escopoDe(ator)['ritoGuarda']) return;
    await ator.update({ [campo('ritoGuarda')]: null });
}
