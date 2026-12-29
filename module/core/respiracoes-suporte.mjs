/**
 * Respirações de Suporte (plans/docs-sistema/02 - Combate/Respirações de Suporte/), pura: sem globais do Foundry.
 * Recuperação (Ação Especial, PDV e PDR), Última Chance (Reação), Concentração Total (Estágios 2 e 3), Ofegante,
 * Treinamento da Mansão Borboleta (Cabaças e Copo de Chá), Autocontrole Celular e a suspensão de Fadiga do Nível 12.
 * Os números e as condições vêm das linhas citadas em cada bloco ("L" = linha do arquivo-fonte). Rolagens, cartões e
 * escrita de documentos ficam em module/apps/combat-actions.mjs.
 */
/* --------------------------------------- Respiração da Recuperação (Recuperacao.md) --------------------------------- */
/** Maior nível de personagem com dados próprios (L51: Nível 14). Acima dele vale a linha 14 (L65, Domínio Máximo). */
export const RECUPERACAO_NIVEL_MAX = 14;
/**
 * Tabela por Nível de Personagem (L25-L51). `pdv` e `pdr` são [quantidade de dados, faces]; o atributo é somado depois:
 * PDV + VIT, PDR + FDV (L25-L51). `cd` é a CD do teste 1d20 + FDV (L25-L51). `linha` é a linha da fonte.
 */
const RECUPERACAO_TABELA = Object.freeze([
    {
        nivel: 1,
        pdv: [2, 8],
        pdr: [1, 6],
        cd: 14,
        linha: 25,
    },
    {
        nivel: 2,
        pdv: [3, 8],
        pdr: [2, 6],
        cd: 14,
        linha: 27,
    },
    {
        nivel: 3,
        pdv: [4, 8],
        pdr: [2, 6],
        cd: 14,
        linha: 29,
    },
    {
        nivel: 4,
        pdv: [4, 10],
        pdr: [3, 6],
        cd: 12,
        linha: 31,
    },
    {
        nivel: 5,
        pdv: [5, 10],
        pdr: [3, 6],
        cd: 12,
        linha: 33,
    },
    {
        nivel: 6,
        pdv: [6, 10],
        pdr: [4, 6],
        cd: 12,
        linha: 35,
    },
    {
        nivel: 7,
        pdv: [7, 10],
        pdr: [4, 6],
        cd: 12,
        linha: 37,
    },
    {
        nivel: 8,
        pdv: [7, 12],
        pdr: [5, 8],
        cd: 10,
        linha: 39,
    },
    {
        nivel: 9,
        pdv: [8, 12],
        pdr: [5, 8],
        cd: 10,
        linha: 41,
    },
    {
        nivel: 10,
        pdv: [9, 12],
        pdr: [6, 8],
        cd: 10,
        linha: 43,
    },
    {
        nivel: 11,
        pdv: [10, 12],
        pdr: [6, 8],
        cd: 10,
        linha: 45,
    },
    {
        nivel: 12,
        pdv: [11, 12],
        pdr: [7, 8],
        cd: 8,
        linha: 47,
    },
    {
        nivel: 13,
        pdv: [12, 12],
        pdr: [8, 8],
        cd: 8,
        linha: 49,
    },
    {
        nivel: 14,
        pdv: [14, 12],
        pdr: [9, 8],
        cd: 8,
        linha: 51,
    },
]);
/** Nível de personagem usado na tabela: inteiro entre 1 e 14 (acima de 14 vale a linha 14, L65). */
export function recuperacaoNivel(nivelPersonagem) {
    const n = Math.trunc(Number(nivelPersonagem) || 0);
    return Math.min(RECUPERACAO_NIVEL_MAX, Math.max(1, n));
}
/** Linha da tabela do nível (dados, CD, linha da fonte) e as fórmulas prontas para rolar com o atributo. */
export function recuperacaoDados(nivelPersonagem) {
    const n = recuperacaoNivel(nivelPersonagem);
    const row = RECUPERACAO_TABELA.find((r) => r.nivel === n);
    return {
        nivel: n,
        cd: row.cd,
        pdv: {
            quantidade: row.pdv[0],
            faces: row.pdv[1],
            atributo: 'VIT',
            formula: `${row.pdv[0]}d${row.pdv[1]}`,
        },
        pdr: {
            quantidade: row.pdr[0],
            faces: row.pdr[1],
            atributo: 'FDV',
            formula: `${row.pdr[0]}d${row.pdr[1]}`,
        },
        linha: row.linha,
    };
}
/**
 * Efeitos por nível (L59, L61, L63, L65): Controle de Sangramento a partir do 4º, Controle de Envenenamento a partir
 * do 8º, Controle de Fadiga a partir do 12º. O Domínio Máximo (14º) só troca os dados, já tratados na tabela.
 */
export function recuperacaoEfeitos(nivelPersonagem) {
    const n = recuperacaoNivel(nivelPersonagem);
    return {
        nivel: n,
        removeSangramento: n >= 4, // L59
        ignoraVeneno: n >= 8, // L61
        suspendeFadiga: n >= 12, // L63
    };
}
/**
 * Teste da Recuperação com 0 PDR: pode usar (a técnica não custa PDR), mas sofre as penalidades de Esgotamento
 * Respiratório aplicáveis ao teste (L81). A fonte não diz o tamanho da penalidade; a regra mínima é Desvantagem,
 * a mesma que o Esgotamento aplica aos testes de FDV ligados a fôlego (Concentração L52).
 */
export function recuperacaoModoTeste({ pdrAtual = 0 } = {}) {
    return Math.trunc(Number(pdrAtual) || 0) <= 0 ? 'desvantagem' : 'normal';
}
/**
 * Motivo (texto) que impede de ativar a Recuperação, ou null. Ofegante não pode ativar Respirações (L83); À Beira da
 * Morte não ativa normalmente (L85); um sucesso por combate (L19); falha não impede (L19, "pode tentar novamente").
 */
export function recuperacaoBloqueio({
    ofegante = false,
    aBeiraDaMorte = false,
    sucessoNoCombate = false,
} = {}) {
    if (ofegante)
        return 'Ofegante: não pode ativar Respirações até remover o status (Recuperação L83).';
    if (aBeiraDaMorte)
        return 'À Beira da Morte: não ativa normalmente; a Última Chance ocorre antes da incapacitação.';
    if (sucessoNoCombate) return 'Limite: um sucesso por combate (Recuperação L19).';
    return null;
}
/**
 * Resolução do teste e da recuperação (L19-L21, L25-L51, L87, L89, L91).
 * - Falha não recupera nada e perde a Ação Especial (L19); o chamador marca a tentativa.
 * - Sucesso: PDV = dados + VIT; PDR = dados + FDV; 20 natural soma 2 PDR por Nível de Respiração (L21).
 * - Fadiga Espiritual reduz a recuperação TOTAL de PDR à metade, arredondada para baixo, com o bônus de crítico
 *   incluído; PDV não sofre redução (L87). A suspensão de Fadiga do Nível 12 vem depois desse cálculo (L87).
 * - Máximos: PDV não passa de `max − necrótico` (Dano Necrótico bloqueia a parcela, L89); PDR não passa do máximo (L21,
 *   L91). Sem máximo (null) não há teto. Nunca desce abaixo do valor atual.
 * `dadosPdv` e `dadosPdr` são as somas já rolladas dos dados (sem atributo).
 */
export function recuperacaoResolver({
    total = 0,
    natural = 0,
    cd = null,
    nivelPersonagem = 1,
    nivelRespiracao = 0,
    vit = 0,
    fdv = 0,
    dadosPdv = 0,
    dadosPdr = 0,
    pdv = {
        atual: 0,
        max: null,
    },
    pdr = {
        atual: 0,
        max: null,
    },
    necrotico = 0,
    fadigaEspiritual = false,
    curar = (n) => n,
} = {}) {
    const dados = recuperacaoDados(nivelPersonagem);
    const efeitos = recuperacaoEfeitos(nivelPersonagem);
    const cdEfetiva = cd === null || cd === undefined ? dados.cd : Math.trunc(Number(cd) || 0);
    const pdvAtual = Math.max(0, Math.trunc(Number(pdv.atual) || 0));
    const pdrAtual = Math.max(0, Math.trunc(Number(pdr.atual) || 0));
    // CD da tabela do nível (L25-L51). A Última Chance passa CD 15 (L69), e o sucesso recupera pelo nível.
    const sucesso = Math.trunc(Number(total) || 0) >= cdEfetiva; // L19
    const critico = sucesso && Math.trunc(Number(natural) || 0) === 20; // L21: o crítico é um sucesso
    if (!sucesso)
        return {
            sucesso: false,
            critico: false,
            cd: cdEfetiva,
            pdvGanho: 0,
            pdrGanho: 0,
            pdvNovo: pdvAtual,
            pdrNovo: pdrAtual,
            efeitos,
        };
    const bonusCritico = critico ? 2 * Math.max(0, Math.trunc(Number(nivelRespiracao) || 0)) : 0; // L21
    let pdrBruto = Math.max(
        0,
        Math.trunc(Number(dadosPdr) || 0) + Math.trunc(Number(fdv) || 0) + bonusCritico
    );
    if (fadigaEspiritual) pdrBruto = Math.floor(pdrBruto / 2); // L87: metade total, arredondada para baixo
    // PDV bruto = dados + VIT (L25-L51). `curar` aplica a cura do alvo antes do teto: Supressão de Cura zera e Corrupção
    // pela metade (healingReceived, status-rules). Dano Necrótico e Ferida entram só no teto abaixo.
    const pdvBruto = Math.max(
        0,
        Math.trunc(
            Number(curar(Math.trunc(Number(dadosPdv) || 0) + Math.trunc(Number(vit) || 0))) || 0
        )
    );
    const necroticoPreso = Math.max(0, Math.trunc(Number(necrotico) || 0));
    const tetoPdv =
        pdv.max === null || pdv.max === undefined
            ? null
            : Math.max(0, Math.trunc(Number(pdv.max) || 0)) - necroticoPreso;
    const pdvNovo =
        tetoPdv === null
            ? pdvAtual + pdvBruto
            : Math.max(pdvAtual, Math.min(pdvAtual + pdvBruto, tetoPdv)); // L89, L91
    const tetoPdr =
        pdr.max === null || pdr.max === undefined
            ? null
            : Math.max(0, Math.trunc(Number(pdr.max) || 0));
    const pdrNovo =
        tetoPdr === null
            ? pdrAtual + pdrBruto
            : Math.max(pdrAtual, Math.min(pdrAtual + pdrBruto, tetoPdr)); // L21, L91
    return {
        sucesso: true,
        critico,
        cd: cdEfetiva,
        pdvGanho: pdvNovo - pdvAtual,
        pdrGanho: pdrNovo - pdrAtual,
        pdvNovo,
        pdrNovo,
        efeitos,
    };
}
/* -------------------------------------------- Autocontrole Celular (passiva, L57) ----------------------------------- */
/** Passiva desde o Nível 1 (L57): Vantagem para resistir à aplicação de Envenenamento e Hemorragia. */
export const AUTOCONTROLE_STATUS = Object.freeze(['envenenado', 'hemorragia']);
/** Não vale para o próprio teste de ativar a Recuperação (L57, "não se aplica automaticamente"). */
export const autocontroleVale = (statusAlvo) =>
    AUTOCONTROLE_STATUS.includes(String(statusAlvo ?? ''));
/* -------------------------------------------- Última Chance (Reação, L67-L77) --------------------------------------- */
/** CD do teste 1d20 + FDV da Última Chance (L69). */
export const ULTIMA_CHANCE_CD = 15;
/**
 * Motivo (texto) que impede a Última Chance, ou null. Requisitos (L71): ter Reação, poder usar Respirações (sem
 * Ofegante, L83) e não ter tentado Recuperação neste combate, inclusive com falha. À Beira da Morte não vale (L69, L85).
 * Limites (L77): não impede morte direta, decapitação, destruição do corpo, PDV Máximo reduzido a zero ou Exaustão 8.
 */
export function ultimaChanceBloqueio({
    reacaoLivre = true,
    statusReacaoBloqueada = false,
    bloqueioTecnica = null,
    ofegante = false,
    aBeiraDaMorte = false,
    tentouNoCombate = false,
    sucessoNoCombate = false,
    mortoDireto = false,
    decapitacao = false,
    pdvMaxZerado = false,
    exaustao = 0,
    dano = 0,
    pdvAntes = 0,
} = {}) {
    if (!reacaoLivre || statusReacaoBloqueada) return 'Sem Reação disponível (Última Chance L71).';
    // Qualquer bloqueio de Respirações (Ofegante, Silenciado, Atordoado, Exaustão): L71 exige poder usar Respirações.
    if (bloqueioTecnica) return bloqueioTecnica;
    if (ofegante) return 'Ofegante: não pode usar Respirações (Última Chance L71, L83).';
    if (aBeiraDaMorte)
        return 'À Beira da Morte: a Última Chance só vale antes de entrar nesse estado.';
    if (tentouNoCombate || sucessoNoCombate)
        return 'Recuperação já tentada neste combate (Última Chance L71).';
    if (mortoDireto || decapitacao || pdvMaxZerado)
        return 'Causa de morte que a Última Chance não impede.';
    if (Math.trunc(Number(exaustao) || 0) >= 8)
        return 'Exaustão 8: a Última Chance não impede a morte.';
    if (!(
        Math.trunc(Number(pdvAntes) || 0) > 0 &&
        Math.trunc(Number(dano) || 0) >= Math.trunc(Number(pdvAntes) || 0)
    ))
        return 'O ataque não reduziria o usuário a 0 PDV.';
    return null;
}
/** Teste da Última Chance (L69): 1d20 + FDV contra CD 15. Sucesso se o total alcança a CD. */
export const ultimaChanceSucesso = (total) => Math.trunc(Number(total) || 0) >= ULTIMA_CHANCE_CD;
/**
 * Após o sucesso, o PDV é recuperado ANTES do dano (L73: "antes da incapacitação"). Com `pdvRecuperado` já em
 * `recuperacaoResolver().pdvNovo`, o dano sai desse valor; quem fica acima de 0 segue consciente (L73).
 * Ambiguidade: a fonte não diz a ordem exata; adota-se recuperar antes de subtrair o dano.
 */
export function ultimaChanceAposDano({ pdvRecuperado = 0, dano = 0 } = {}) {
    const restante = Math.max(
        0,
        Math.trunc(Number(pdvRecuperado) || 0) - Math.max(0, Math.trunc(Number(dano) || 0))
    );
    return {
        pdv: restante,
        consciente: restante > 0,
    };
}
/* --------------------------------------------- Concentração Total (Concentracao.md) -------------------------------- */
/** Valores da Concentração Total (L92, L108-L116, L286-L292). */
export const CONCENTRACAO = Object.freeze({
    estagio2NivelRespiracao: 3, // L92
    estagio3NivelRespiracao: 4, // L268
    vitEstagio2: 2, // L108
    movimentoEstagio2: 1.5, // L109
    descontoPrimeiraForma: 1, // L110, L116: −1 PDR na primeira Forma da rodada, mínimo 1
    vitEstagio3: 1, // L288
    movimentoEstagio3: 1.5, // L289
    exaustaoAoFimDaDuracao: 1, // L122
});
/** Redução de custo do Estágio 3 por nível da Forma (L306-L311; L313: sobre o custo real da Forma). */
const REDUCAO_ESTAGIO3 = Object.freeze({
    1: 1,
    2: 1,
    3: 1,
    4: 3,
});
/** Estágios disponíveis: Estágio 2 a partir do NR 3 (L92); Estágio 3 a partir do NR 4 com o treino completo (L268). */
export function concentracaoEstagios({ nivelRespiracao = 0, treinoConcluido = false } = {}) {
    const nr = Math.trunc(Number(nivelRespiracao) || 0);
    return {
        estagio2: nr >= CONCENTRACAO.estagio2NivelRespiracao, // L92
        estagio3: nr >= CONCENTRACAO.estagio3NivelRespiracao && treinoConcluido === true, // L268, L228
    };
}
/**
 * Motivo (texto) que impede de ativar o Estágio 2, ou null. Ação Especial declarada no início do turno, antes de
 * qualquer outra ação (L92, L101). Sem PDR a técnica não ativa (L50). Ofegante impede Respirações (L58).
 * `acoesGastas` é o número de ações já gastas neste turno (movimento, ataque, única, completa ou especial).
 */
export function concentracaoBloqueio({
    estagio2 = false,
    pdrAtual = 0,
    ofegante = false,
    ativa = false,
    acoesGastas = 0,
    emCombateDoTurno = false,
} = {}) {
    if (!estagio2) return 'Concentração Total exige Nível de Respiração 3.';
    if (ativa) return 'Concentração Total já está ativa.';
    if (!emCombateDoTurno) return 'Ativação no início do próprio turno, em combate.';
    if (Math.trunc(Number(acoesGastas) || 0) > 0)
        return 'Ativação antes de qualquer outra ação do turno.';
    if (Math.trunc(Number(pdrAtual) || 0) <= 0) return 'Com 0 PDR não ativa Concentração Total.';
    if (ofegante) return 'Ofegante: não pode usar Respirações até remover o status.';
    return null;
}
/** Bônus ativos do Estágio 2 e do Estágio 3 (VIT e Movimento, em metros). Somam (L108-L109, L288-L289). */
export function concentracaoBonus({ ativa = false, estagio3 = false } = {}) {
    const vit = (ativa ? CONCENTRACAO.vitEstagio2 : 0) + (estagio3 ? CONCENTRACAO.vitEstagio3 : 0);
    const movimento =
        (ativa ? CONCENTRACAO.movimentoEstagio2 : 0) +
        (estagio3 ? CONCENTRACAO.movimentoEstagio3 : 0);
    return {
        vit,
        movimento: Math.round(movimento * 10) / 10,
    };
}
/**
 * Custo de uma Forma com a Concentração (L110, L116, L304-L313). Ordem: primeiro a redução do Estágio 3 por nível da
 * Forma (L308-L311), depois −1 na primeira Forma com custo da rodada, no Estágio 2 (L110). Mínimo 1 quando o custo
 * era positivo; custo 0 continua 0. A rodada do último desconto (`rodadaUltimoDesconto`) guarda o número da rodada,
 * não um booleano: a rodada seguinte pode usar de novo.
 */
export function concentracaoCustoForma({
    custoBase = 0,
    nivelForma = 1,
    estagio3 = false,
    ativa = false,
    rodadaAtual = 0,
    rodadaUltimoDesconto = 0,
} = {}) {
    const base = Math.max(0, Math.trunc(Number(custoBase) || 0));
    if (base <= 0)
        return {
            custo: 0,
            descontoEstagio3: 0,
            descontoRodada: false,
            rodadaUso: 0,
        };
    let custo = base;
    const reducao = estagio3 ? (REDUCAO_ESTAGIO3[Math.trunc(Number(nivelForma) || 0)] ?? 0) : 0; // L308-L311
    custo -= reducao;
    const rodada = Math.trunc(Number(rodadaAtual) || 0);
    const usaDesconto =
        ativa && rodada > 0 && Math.trunc(Number(rodadaUltimoDesconto) || 0) !== rodada; // L110: uma vez por rodada
    if (usaDesconto) custo -= CONCENTRACAO.descontoPrimeiraForma;
    custo = Math.max(1, custo);
    return {
        custo,
        descontoEstagio3: reducao,
        descontoRodada: usaDesconto,
        rodadaUso: usaDesconto ? rodada : Math.trunc(Number(rodadaUltimoDesconto) || 0),
    };
}
/**
 * Fim da Concentração (L102, L104, L118-L130). `motivo` é 'duracao' quando a rodada chega a inicio + FDV (duração em
 * rodadas, L102; a leitura adotada: ativada na rodada R com FDV F, vale nos turnos de R até R+F−1); 'esgotamento' quando
 * o PDR chega a 0 (L128); 'ofegante' quando o status aparece por outra fonte (L104). Nulo = continua.
 */
export function concentracaoTermina({
    ativa = false,
    inicioRodada = 0,
    fdv = 0,
    rodadaAtual = 0,
    pdrAtual = 0,
    ofegante = false,
} = {}) {
    if (!ativa) return null;
    if (Math.trunc(Number(pdrAtual) || 0) <= 0) return 'esgotamento'; // L128
    if (ofegante) return 'ofegante'; // L104 (encerra quando o Caçador fica Ofegante)
    const fim = Math.trunc(Number(inicioRodada) || 0) + Math.max(0, Math.trunc(Number(fdv) || 0));
    if (Math.trunc(Number(rodadaAtual) || 0) >= fim && fim > 0) return 'duracao';
    return null;
}
/**
 * Efeitos de encerrar a Concentração (L118-L130, L291-L292). Fim por duração dá 1 Exaustão, exceto no Estágio 3 (L291).
 * Fim por esgotamento deixa Ofegante até o início do próximo turno (L128-L130), exceto no Estágio 3 (L292: imune).
 * Fim por Ofegante de outra fonte não dá Exaustão nem Ofegante extra (a fonte não diz; regra mínima).
 */
export function concentracaoEfeitosDoFim({ motivo = null, estagio3 = false } = {}) {
    return {
        exaustao: motivo === 'duracao' && !estagio3 ? CONCENTRACAO.exaustaoAoFimDaDuracao : 0, // L122, L291
        ofegante: motivo === 'esgotamento' && !estagio3, // L130, L292
        ofeganteAteProximoTurno: motivo === 'esgotamento' && !estagio3,
    };
}
/**
 * Mesmo custo para a Forma da ficha e para o Item de Forma: lê o derivado `suporte` (Estágio 3) e o estado de
 * Concentração da ficha (`sys.suporte`). `rodada` = rodada do combate, 0 fora dele.
 */
export function custoComConcentracao(sys, { custoBase = 0, nivelForma = 1, rodada = 0 } = {}) {
    return concentracaoCustoForma({
        custoBase,
        nivelForma,
        estagio3: Boolean(sys?.derived?.suporte?.estagio3),
        ativa: Boolean(sys?.derived?.suporte?.concentracaoAtiva),
        rodadaAtual: rodada,
        rodadaUltimoDesconto: sys?.suporte?.concentracao?.descontoRodada ?? 0,
    });
}
/* --------------------------------------------------------- Ofegante (L56-L62) --------------------------------------- */
/** Ofegante: Deslocamento 0 m (L60). Impede Respirações até remover (L58). Remoção: Ação Especial ou aliado adjacente (L62). */
export const OFEGANTE = Object.freeze({
    deslocamento: 0,
    bloqueiaRespiracoes: true,
    removeComAcaoEspecial: true,
});
/* ----------------------------------- Treinamento da Mansão Borboleta (Respiração de Concentração Total, L134-L262) -- */
/** Etapas do treino (L160-L262). `ordem` vale para as Cabaças (L141-L143, L154). */
export const TREINO = Object.freeze({
    cabacaPequena: {
        ordem: 1,
        rotulo: 'Cabaça Pequena',
        cd: 14,
        teste: 'VIT',
        linha: 162,
    },
    cabacaMedia: {
        ordem: 2,
        rotulo: 'Cabaça Média',
        cd: 16,
        teste: 'VIT + FDV',
        linha: 185,
    },
    cabacaGigante: {
        ordem: 3,
        rotulo: 'Cabaça Gigante',
        cd: 18,
        teste: 'VIT + FDV',
        linha: 208,
    },
    cha: {
        ordem: 0,
        rotulo: 'Copo de Chá Medicinal (Olhos de Falcão)',
        cd: 20,
        teste: 'DEX',
        linha: 252,
    },
});
export const ETAPAS_TREINO = Object.freeze([
    'cabacaPequena',
    'cabacaMedia',
    'cabacaGigante',
    'cha',
]);
const CABACAS = Object.freeze(['cabacaPequena', 'cabacaMedia', 'cabacaGigante']);
/** Treino concluído: as três Cabaças (L268, "Treinamento de Reabilitação completo"). O Copo de Chá é opcional (L236). */
export const treinoConcluido = (treino = {}) =>
    Boolean(treino.cabacaPequena && treino.cabacaMedia && treino.cabacaGigante);
/**
 * O Mestre marca uma etapa concluída. As Cabaças são em ordem (L154): uma etapa só entra depois da anterior. Devolve
 * { treino, erro }; `erro` é texto quando a marcação não vale (etapa desconhecida ou fora de ordem).
 */
export function treinoMarcar(treino = {}, etapa = '') {
    const base = {
        cabacaPequena: false,
        cabacaMedia: false,
        cabacaGigante: false,
        cha: false,
        ...(treino ?? {}),
    };
    if (!ETAPAS_TREINO.includes(etapa))
        return {
            treino: base,
            erro: `Etapa desconhecida: ${etapa}.`,
        };
    if (etapa === 'cha')
        return {
            treino: {
                ...base,
                cha: true,
            },
            erro: null,
        };
    const ordem = TREINO[etapa].ordem;
    // Ordem só entre as Cabaças (L154); o Copo de Chá (ordem 0) não entra na cadeia.
    const anterior = CABACAS.find((k) => TREINO[k].ordem === ordem - 1);
    if (anterior && !base[anterior])
        return {
            treino: base,
            erro: `${TREINO[etapa].rotulo} vem depois de ${TREINO[anterior].rotulo}: as Cabaças são feitas em ordem.`,
        };
    return {
        treino: {
            ...base,
            [etapa]: true,
        },
        erro: null,
    };
}
/** Marca as três Cabaças de uma vez (o Mestre conclui o treino, L268); o Copo de Chá não muda. */
export function treinoCompleto(treino = {}) {
    return {
        ...(treino ?? {}),
        cabacaPequena: true,
        cabacaMedia: true,
        cabacaGigante: true,
    };
}
/**
 * Desmarca uma etapa (o Mestre corrige uma marcação errada). As Cabaças são em ordem (L154): desmarcar uma Cabaça também
 * desmarca as seguintes, porque o treino não pode ter etapa sem a anterior. O Copo de Chá sai sozinho.
 */
export function treinoDesmarcar(treino = {}, etapa = '') {
    const base = {
        cabacaPequena: false,
        cabacaMedia: false,
        cabacaGigante: false,
        cha: false,
        ...(treino ?? {}),
    };
    if (!ETAPAS_TREINO.includes(etapa))
        return {
            treino: base,
            erro: `Etapa desconhecida: ${etapa}.`,
        };
    if (etapa === 'cha')
        return {
            treino: {
                ...base,
                cha: false,
            },
            erro: null,
        };
    const ordem = TREINO[etapa].ordem;
    const proximo = {
        ...base,
    };
    for (const k of CABACAS) if (TREINO[k].ordem >= ordem) proximo[k] = false;
    return {
        treino: proximo,
        erro: null,
    };
}
/**
 * Recompensas que entram nos derivados (L179, L202, L260, L288-L290). PDV Máximo +2 (Cabaça Pequena); PDR +2 em
 * Sono Militar ou Sono Completo (Cabaça Média, L202); +2 de Iniciativa (Copo de Chá, L260).
 */
export function treinoRecompensas(treino = {}) {
    return {
        pdvMaximo: treino.cabacaPequena ? 2 : 0, // L179
        pdrPorSono: treino.cabacaMedia ? 2 : 0, // L202
        iniciativa: treino.cha ? 2 : 0, // L260
    };
}
/**
 * PDR extra de um descanso (L202, L290). `tipo` 'campo' = Sono Militar; 'completo' = Sono Completo (Sono Militar e
 * Sono Completo vêm da Progressão; o mapeamento para os descansos da ficha é decisão registrada no relatório).
 * +2 da Cabaça Média e +FDV do Estágio 3 se somam. Outros descansos não recebem.
 */
export function sonoBonusPdr({ tipo = '', treino = {}, estagio3 = false, fdv = 0 } = {}) {
    if (tipo !== 'campo' && tipo !== 'completo') return 0;
    const media = treino.cabacaMedia ? treinoRecompensas(treino).pdrPorSono : 0; // L202
    const estagio = estagio3 ? Math.max(0, Math.trunc(Number(fdv) || 0)) : 0; // L290
    return media + estagio;
}
/* ----------------------------------------------- Suspensão de Fadiga, Nível 12 (L63) --------------------------------- */
export const FADIGAS = Object.freeze(['fadiga_corporal', 'fadiga_espiritual', 'fadiga_mental']);
/** Fadigas que o personagem possui e que podem ser escolhidas (L63: "que possua"). */
export function fadigasPossuidas(statuses) {
    const set = statuses instanceof Set ? statuses : new Set(statuses ?? []);
    return FADIGAS.filter((id) => set.has(id));
}
/** Conjunto de status sem a Fadiga suspensa (L63: ignora as penalidades; a condição permanece). */
export function statusesEfetivos(statuses, suspensa = '') {
    const set = statuses instanceof Set ? statuses : new Set(statuses ?? []);
    if (!suspensa || !set.has(suspensa)) return set;
    const out = new Set(set);
    out.delete(suspensa);
    return out;
}
