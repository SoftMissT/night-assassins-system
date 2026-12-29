import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    AUTOCONTROLE_STATUS,
    CONCENTRACAO,
    FADIGAS,
    OFEGANTE,
    TREINO,
    ULTIMA_CHANCE_CD,
    autocontroleVale,
    concentracaoBloqueio,
    concentracaoBonus,
    concentracaoCustoForma,
    concentracaoEfeitosDoFim,
    concentracaoEstagios,
    concentracaoTermina,
    fadigasPossuidas,
    recuperacaoBloqueio,
    recuperacaoDados,
    recuperacaoEfeitos,
    recuperacaoModoTeste,
    recuperacaoNivel,
    recuperacaoResolver,
    sonoBonusPdr,
    statusesEfetivos,
    treinoConcluido,
    treinoMarcar,
    treinoRecompensas,
    ultimaChanceAposDano,
    ultimaChanceBloqueio,
    ultimaChanceSucesso,
} from '../module/core/respiracoes-suporte.mjs';

/* Fonte: plans/docs-sistema/02 - Combate/Respirações de Suporte/Respiração da Recuperação.md (linhas citadas por teste). */

test('tabela da Recuperação: 14 níveis com dados e CD literais da fonte (L25-L51)', () => {
    const esperado = [
        [1, '2d8', '1d6', 14, 25],
        [2, '3d8', '2d6', 14, 27],
        [3, '4d8', '2d6', 14, 29],
        [4, '4d10', '3d6', 12, 31],
        [5, '5d10', '3d6', 12, 33],
        [6, '6d10', '4d6', 12, 35],
        [7, '7d10', '4d6', 12, 37],
        [8, '7d12', '5d8', 10, 39],
        [9, '8d12', '5d8', 10, 41],
        [10, '9d12', '6d8', 10, 43],
        [11, '10d12', '6d8', 10, 45],
        [12, '11d12', '7d8', 8, 47],
        [13, '12d12', '8d8', 8, 49],
        [14, '14d12', '9d8', 8, 51],
    ];
    for (const [nivel, pdv, pdr, cd, linha] of esperado) {
        const d = recuperacaoDados(nivel);
        assert.equal(d.pdv.formula, pdv, `PDV nível ${nivel} (L${linha})`);
        assert.equal(d.pdr.formula, pdr, `PDR nível ${nivel} (L${linha})`);
        assert.equal(d.cd, cd, `CD nível ${nivel} (L${linha})`);
        assert.equal(d.linha, linha);
        assert.equal(d.pdv.atributo, 'VIT');
        assert.equal(d.pdr.atributo, 'FDV');
    }
});

test('nível acima de 14 usa a linha 14 (Domínio Máximo, L65); abaixo de 1 vira 1', () => {
    assert.equal(recuperacaoNivel(20), 14);
    assert.equal(recuperacaoDados(20).pdv.formula, '14d12');
    assert.equal(recuperacaoDados(20).cd, 8);
    assert.equal(recuperacaoNivel(0), 1);
    assert.equal(recuperacaoNivel(NaN), 1);
});

test('efeitos por nível: Sangramento no 4º (L59), veneno no 8º (L61), Fadiga no 12º (L63)', () => {
    assert.equal(recuperacaoEfeitos(3).removeSangramento, false);
    assert.equal(recuperacaoEfeitos(4).removeSangramento, true);
    assert.equal(recuperacaoEfeitos(7).ignoraVeneno, false);
    assert.equal(recuperacaoEfeitos(8).ignoraVeneno, true);
    assert.equal(recuperacaoEfeitos(11).suspendeFadiga, false);
    assert.equal(recuperacaoEfeitos(12).suspendeFadiga, true);
});

test('0 PDR: pode usar, com penalidade de Esgotamento no teste (L81) = Desvantagem', () => {
    assert.equal(recuperacaoModoTeste({ pdrAtual: 0 }), 'desvantagem');
    assert.equal(recuperacaoModoTeste({ pdrAtual: 1 }), 'normal');
});

test('bloqueios da ativação: Ofegante (L83), À Beira da Morte (L85), um sucesso por combate (L19); falha não bloqueia', () => {
    assert.match(recuperacaoBloqueio({ ofegante: true }), /Ofegante/);
    assert.match(recuperacaoBloqueio({ aBeiraDaMorte: true }), /À Beira da Morte/);
    assert.match(recuperacaoBloqueio({ sucessoNoCombate: true }), /um sucesso por combate/);
    assert.equal(recuperacaoBloqueio({}), null, 'após falha (L19) pode tentar de novo');
});

test('teste contra a CD (L19): total igual à CD é sucesso; abaixo não recupera e perde a Especial', () => {
    const base = { nivelPersonagem: 1, pdv: { atual: 5, max: 30 }, pdr: { atual: 2, max: 9 }, dadosPdv: 4, dadosPdr: 3 };
    const igual = recuperacaoResolver({ ...base, total: 14, natural: 9 });
    assert.equal(igual.sucesso, true);
    const abaixo = recuperacaoResolver({ ...base, total: 13, natural: 9 });
    assert.equal(abaixo.sucesso, false);
    assert.equal(abaixo.pdvGanho, 0);
    assert.equal(abaixo.pdrGanho, 0);
    assert.equal(abaixo.pdvNovo, 5);
});

test('recuperação do nível: PDV = dados + VIT; PDR = dados + FDV (L25-L27)', () => {
    const r = recuperacaoResolver({
        total: 16,
        natural: 9,
        nivelPersonagem: 1,
        vit: 3,
        fdv: 2,
        dadosPdv: 9,
        dadosPdr: 4,
        pdv: { atual: 5, max: 40 },
        pdr: { atual: 1, max: 20 },
    });
    assert.equal(r.pdvGanho, 12, '2d8 (9) + VIT 3 (L25)');
    assert.equal(r.pdrGanho, 6, '1d6 (4) + FDV 2 (L25)');
    assert.equal(r.pdvNovo, 17);
    assert.equal(r.pdrNovo, 7);
});

test('20 natural em sucesso soma 2 PDR por Nível de Respiração (L21)', () => {
    const r = recuperacaoResolver({
        total: 22,
        natural: 20,
        nivelPersonagem: 14,
        nivelRespiracao: 4,
        vit: 0,
        fdv: 4,
        dadosPdv: 0,
        dadosPdr: 10,
        pdv: { atual: 0, max: 99 },
        pdr: { atual: 0, max: 99 },
    });
    assert.equal(r.critico, true);
    assert.equal(r.pdrGanho, 10 + 4 + 8, 'dados + FDV + 2×NR4 (L21)');
});

test('20 natural que não alcança a CD não é crítico (crítico é um sucesso, L19/L21)', () => {
    const r = recuperacaoResolver({ total: 4, natural: 20, nivelPersonagem: 1, nivelRespiracao: 3, fdv: -16, pdv: { atual: 5, max: 10 } });
    assert.equal(r.sucesso, false);
    assert.equal(r.critico, false);
    assert.equal(r.pdrGanho, 0);
});

test('crítico não ultrapassa o PDR máximo (L21, L91)', () => {
    const r = recuperacaoResolver({
        total: 20,
        natural: 20,
        nivelPersonagem: 14,
        nivelRespiracao: 4,
        fdv: 4,
        dadosPdr: 10,
        pdr: { atual: 6, max: 20 },
        pdv: { atual: 1, max: 99 },
    });
    assert.equal(r.pdrNovo, 20);
    assert.equal(r.pdrGanho, 14);
});

test('Fadiga Espiritual: a recuperação total de PDR (com crítico) cai à metade, arredondada para baixo; PDV não (L87)', () => {
    const r = recuperacaoResolver({
        total: 20,
        natural: 20,
        nivelPersonagem: 1,
        nivelRespiracao: 4,
        fdv: 2,
        dadosPdr: 3,
        dadosPdv: 6,
        vit: 1,
        fadigaEspiritual: true,
        pdv: { atual: 1, max: 50 },
        pdr: { atual: 0, max: 50 },
    });
    // PDR bruto = 3 + 2 + 2×4 = 13 → metade arredondada para baixo = 6 (L87)
    assert.equal(r.pdrGanho, 6);
    assert.equal(r.pdvGanho, 7, 'PDV não sofre redução (L87)');
});

test('Dano Necrótico bloqueia a parcela de PDV (L89): o teto é máximo − necrótico', () => {
    const r = recuperacaoResolver({
        total: 20,
        natural: 12,
        nivelPersonagem: 14,
        vit: 4,
        dadosPdv: 20,
        necrotico: 5,
        pdv: { atual: 10, max: 30 },
        pdr: { atual: 0, max: 30 },
    });
    assert.equal(r.pdvNovo, 25, 'teto = 30 − 5 necrótico');
});

test('PDV máximo já reduzido por Ferida é o teto (L89, máximo perdido não volta)', () => {
    const r = recuperacaoResolver({
        total: 20,
        natural: 12,
        nivelPersonagem: 5,
        vit: 5,
        dadosPdv: 50,
        pdv: { atual: 3, max: 18 },
        pdr: { atual: 0, max: 10 },
    });
    assert.equal(r.pdvNovo, 18);
});

test('máximo null (ficha sem máximo) não põe teto (ficha ainda não criada)', () => {
    const r = recuperacaoResolver({ total: 20, natural: 12, nivelPersonagem: 1, vit: 1, dadosPdv: 4, pdv: { atual: 2, max: null }, pdr: { atual: 0, max: null }, dadosPdr: 3 });
    assert.equal(r.pdvNovo, 7);
});

test('exemplo do Nível 14 (L97): VIT 4, FDV 4, NR 4, 20 natural soma +8 PDR', () => {
    const r = recuperacaoResolver({
        total: 20,
        natural: 20,
        nivelPersonagem: 14,
        nivelRespiracao: 4,
        vit: 4,
        fdv: 4,
        dadosPdv: 40,
        dadosPdr: 20,
        pdv: { atual: 0, max: 200 },
        pdr: { atual: 0, max: 200 },
    });
    assert.equal(r.pdvGanho, 44, '14d12 (40) + 4 PDV (L97)');
    assert.equal(r.pdrGanho, 20 + 4 + 8, '9d8 (20) + 4 PDR + 8 crítico (L97)');
});

test('Autocontrole Celular (L57): Vantagem para Envenenamento e Hemorragia; não para outros status', () => {
    assert.deepEqual([...AUTOCONTROLE_STATUS], ['envenenado', 'hemorragia']);
    assert.equal(autocontroleVale('envenenado'), true);
    assert.equal(autocontroleVale('hemorragia'), true);
    assert.equal(autocontroleVale('sangramento'), false);
    assert.equal(autocontroleVale(''), false);
});

test('Última Chance: CD 15, 1d20 + FDV (L69)', () => {
    assert.equal(ULTIMA_CHANCE_CD, 15);
    assert.equal(ultimaChanceSucesso(15), true);
    assert.equal(ultimaChanceSucesso(14), false);
});

test('Última Chance: requisitos e limites (L69, L71, L77, L83, L85)', () => {
    const dano = { dano: 10, pdvAntes: 10 };
    assert.equal(ultimaChanceBloqueio({ ...dano }), null, 'elegível quando o ataque reduz a 0');
    assert.match(ultimaChanceBloqueio({ ...dano, reacaoLivre: false }), /Reação/, 'sem Reação (L71)');
    assert.match(ultimaChanceBloqueio({ ...dano, statusReacaoBloqueada: true }), /Reação/, 'Desequilibrado/sem Reação (L71)');
    assert.match(ultimaChanceBloqueio({ ...dano, ofegante: true }), /Ofegante/, 'Ofegante (L83)');
    assert.match(ultimaChanceBloqueio({ ...dano, aBeiraDaMorte: true }), /À Beira da Morte/, 'depois de À Beira da Morte (L69, L85)');
    assert.match(ultimaChanceBloqueio({ ...dano, tentouNoCombate: true }), /já tentada/, 'não tentou Recuperação neste combate, inclusive com falha (L71)');
    assert.match(ultimaChanceBloqueio({ ...dano, sucessoNoCombate: true }), /já tentada/, 'consumida pelo sucesso (L73)');
    assert.match(ultimaChanceBloqueio({ ...dano, mortoDireto: true }), /não impede/, 'morte direta (L77)');
    assert.match(ultimaChanceBloqueio({ ...dano, decapitacao: true }), /não impede/, 'decapitação (L77)');
    assert.match(ultimaChanceBloqueio({ ...dano, pdvMaxZerado: true }), /não impede/, 'PDV Máximo zerado (L77)');
    assert.match(ultimaChanceBloqueio({ ...dano, exaustao: 8 }), /Exaustão 8/, 'Exaustão 8 (L77)');
    assert.match(ultimaChanceBloqueio({ dano: 4, pdvAntes: 10 }), /não reduziria/, 'não reduz a 0 PDV (L69)');
});

test('Última Chance: o PDV é recuperado antes do dano; fica consciente acima de 0 (L73)', () => {
    assert.deepEqual(ultimaChanceAposDano({ pdvRecuperado: 15, dano: 10 }), { pdv: 5, consciente: true });
    assert.deepEqual(ultimaChanceAposDano({ pdvRecuperado: 10, dano: 10 }), { pdv: 0, consciente: false });
});

test('Concentração: Estágio 2 a partir do NR 3 (L92); Estágio 3 a partir do NR 4 com treino completo (L268)', () => {
    assert.deepEqual(concentracaoEstagios({ nivelRespiracao: 2 }), { estagio2: false, estagio3: false });
    assert.deepEqual(concentracaoEstagios({ nivelRespiracao: 3 }), { estagio2: true, estagio3: false });
    assert.deepEqual(concentracaoEstagios({ nivelRespiracao: 4, treinoConcluido: false }), { estagio2: true, estagio3: false });
    assert.deepEqual(concentracaoEstagios({ nivelRespiracao: 4, treinoConcluido: true }), { estagio2: true, estagio3: true });
    assert.equal(CONCENTRACAO.estagio3NivelRespiracao, 4);
});

test('Concentração: ativação no próprio turno, antes de outra ação, com PDR, sem Ofegante (L92, L101, L50, L58)', () => {
    const ok = { estagio2: true, pdrAtual: 3, emCombateDoTurno: true, acoesGastas: 0 };
    assert.equal(concentracaoBloqueio(ok), null);
    assert.match(concentracaoBloqueio({ ...ok, estagio2: false }), /Nível de Respiração 3/);
    assert.match(concentracaoBloqueio({ ...ok, ativa: true }), /já está ativa/);
    assert.match(concentracaoBloqueio({ ...ok, emCombateDoTurno: false }), /início do próprio turno/);
    assert.match(concentracaoBloqueio({ ...ok, acoesGastas: 1 }), /antes de qualquer outra ação/);
    assert.match(concentracaoBloqueio({ ...ok, pdrAtual: 0 }), /0 PDR/, 'Esgotamento não ativa (L50)');
    assert.match(concentracaoBloqueio({ ...ok, ofegante: true }), /Ofegante/);
});

test('Concentração: VIT +2 e Movimento +1,5 m no Estágio 2 (L108-L109); Estágio 3 soma +1 VIT e +1,5 m (L288-L289)', () => {
    assert.deepEqual(concentracaoBonus({ ativa: true }), { vit: 2, movimento: 1.5 });
    assert.deepEqual(concentracaoBonus({ estagio3: true }), { vit: 1, movimento: 1.5 });
    assert.deepEqual(concentracaoBonus({ ativa: true, estagio3: true }), { vit: 3, movimento: 3 }, 'somam (a fonte não proíbe)');
    assert.deepEqual(concentracaoBonus({}), { vit: 0, movimento: 0 });
});

test('custo das Formas no Estágio 3: −1, −1, −1 e −3 por nível (L308-L311); mínimo 1 (custo 0 segue 0)', () => {
    const e3 = { estagio3: true };
    assert.equal(concentracaoCustoForma({ custoBase: 2, nivelForma: 1, ...e3 }).custo, 1, 'L308: 2 → 1');
    assert.equal(concentracaoCustoForma({ custoBase: 4, nivelForma: 2, ...e3 }).custo, 3, 'L309: 4 → 3');
    assert.equal(concentracaoCustoForma({ custoBase: 7, nivelForma: 3, ...e3 }).custo, 6, 'L310: 7 → 6');
    assert.equal(concentracaoCustoForma({ custoBase: 13, nivelForma: 4, ...e3 }).custo, 10, 'L311: 13 → 10');
    assert.equal(concentracaoCustoForma({ custoBase: 1, nivelForma: 4, ...e3 }).custo, 1, 'mínimo 1');
    assert.equal(concentracaoCustoForma({ custoBase: 0, nivelForma: 1, ...e3 }).custo, 0, 'custo 0 continua 0');
    assert.equal(concentracaoCustoForma({ custoBase: 2, nivelForma: 1 }).custo, 2, 'sem Concentração nem Estágio 3, sem desconto');
});

test('Estágio 2: a primeira Forma da rodada custa −1 PDR, mínimo 1 (L110, L116); guarda a rodada do desconto', () => {
    const r1 = concentracaoCustoForma({ custoBase: 3, nivelForma: 2, ativa: true, rodadaAtual: 4, rodadaUltimoDesconto: 0 });
    assert.equal(r1.custo, 2);
    assert.equal(r1.descontoRodada, true);
    assert.equal(r1.rodadaUso, 4);
    const segunda = concentracaoCustoForma({ custoBase: 3, nivelForma: 2, ativa: true, rodadaAtual: 4, rodadaUltimoDesconto: 4 });
    assert.equal(segunda.custo, 3, 'segunda Forma da mesma rodada paga cheio');
    const proxima = concentracaoCustoForma({ custoBase: 3, nivelForma: 2, ativa: true, rodadaAtual: 5, rodadaUltimoDesconto: 4 });
    assert.equal(proxima.custo, 2, 'rodada seguinte o desconto volta');
    assert.equal(concentracaoCustoForma({ custoBase: 1, nivelForma: 1, ativa: true, rodadaAtual: 2 }).custo, 1, 'mínimo 1');
});

test('Estágio 2 e Estágio 3 somam no custo: 2 → 1 (Estágio 3) → 0 e volta ao mínimo 1 (L110, L308)', () => {
    const r = concentracaoCustoForma({ custoBase: 2, nivelForma: 1, estagio3: true, ativa: true, rodadaAtual: 1 });
    assert.equal(r.custo, 1, 'mínimo 1 quando o desconto zeraria');
});

test('fim da Concentração por duração em rodadas (L102): ativada na rodada R com FDV F vale até R+F−1', () => {
    const base = { ativa: true, inicioRodada: 1, fdv: 2 };
    assert.equal(concentracaoTermina({ ...base, rodadaAtual: 2, pdrAtual: 4 }), null, 'segunda rodada ainda ativa');
    assert.equal(concentracaoTermina({ ...base, rodadaAtual: 3, pdrAtual: 4 }), 'duracao');
    assert.equal(concentracaoTermina({ ativa: false, inicioRodada: 1, fdv: 2, rodadaAtual: 9, pdrAtual: 4 }), null);
});

test('fim por 0 PDR é imediato (L128) e Ofegante de outra fonte também encerra (L104)', () => {
    assert.equal(concentracaoTermina({ ativa: true, inicioRodada: 1, fdv: 5, rodadaAtual: 1, pdrAtual: 0 }), 'esgotamento');
    assert.equal(concentracaoTermina({ ativa: true, inicioRodada: 1, fdv: 5, rodadaAtual: 1, pdrAtual: 3, ofegante: true }), 'ofegante');
});

test('efeitos do fim: duração dá 1 Exaustão (L122), esgotamento deixa Ofegante até o próximo turno (L130); Estágio 3 não sofre (L291-L292)', () => {
    assert.deepEqual(concentracaoEfeitosDoFim({ motivo: 'duracao' }), { exaustao: 1, ofegante: false, ofeganteAteProximoTurno: false });
    assert.deepEqual(concentracaoEfeitosDoFim({ motivo: 'esgotamento' }), { exaustao: 0, ofegante: true, ofeganteAteProximoTurno: true });
    assert.deepEqual(concentracaoEfeitosDoFim({ motivo: 'duracao', estagio3: true }), { exaustao: 0, ofegante: false, ofeganteAteProximoTurno: false });
    assert.deepEqual(concentracaoEfeitosDoFim({ motivo: 'esgotamento', estagio3: true }), { exaustao: 0, ofegante: false, ofeganteAteProximoTurno: false });
    assert.deepEqual(concentracaoEfeitosDoFim({ motivo: 'ofegante' }), { exaustao: 0, ofegante: false, ofeganteAteProximoTurno: false });
});

test('Ofegante: Deslocamento 0 m (L60), bloqueia Respirações (L58), removido por Ação Especial ou aliado (L62)', () => {
    assert.equal(OFEGANTE.deslocamento, 0);
    assert.equal(OFEGANTE.bloqueiaRespiracoes, true);
    assert.equal(OFEGANTE.removeComAcaoEspecial, true);
});

test('treino em ordem: Cabaça Média só depois da Pequena; Gigante só depois da Média (L154)', () => {
    const vazio = { cabacaPequena: false, cabacaMedia: false, cabacaGigante: false, cha: false };
    assert.match(treinoMarcar(vazio, 'cabacaMedia').erro, /em ordem/);
    const p = treinoMarcar(vazio, 'cabacaPequena');
    assert.equal(p.erro, null);
    assert.equal(p.treino.cabacaPequena, true);
    const m = treinoMarcar(p.treino, 'cabacaMedia');
    assert.equal(m.erro, null);
    assert.match(treinoMarcar(p.treino, 'cabacaGigante').erro, /em ordem/);
    assert.match(treinoMarcar(vazio, 'nada').erro, /desconhecida/);
    assert.equal(treinoMarcar(vazio, 'cha').treino.cha, true, 'Copo de Chá não tem ordem (L236)');
});

test('treino concluído exige as três Cabaças (L268); Copo de Chá é opcional (L236)', () => {
    assert.equal(treinoConcluido({ cabacaPequena: true, cabacaMedia: true, cabacaGigante: false, cha: true }), false);
    assert.equal(treinoConcluido({ cabacaPequena: true, cabacaMedia: true, cabacaGigante: true, cha: false }), true);
    assert.equal(TREINO.cabacaGigante.cd, 18);
    assert.equal(TREINO.cabacaPequena.cd, 14);
    assert.equal(TREINO.cabacaMedia.cd, 16);
    assert.equal(TREINO.cha.cd, 20);
});

test('recompensas do treino: +2 PDV Máximo (L179), +2 PDR por sono (L202), +2 Iniciativa (L260)', () => {
    assert.deepEqual(treinoRecompensas({ cabacaPequena: true }), { pdvMaximo: 2, pdrPorSono: 0, iniciativa: 0 });
    assert.deepEqual(treinoRecompensas({ cabacaMedia: true }), { pdvMaximo: 0, pdrPorSono: 2, iniciativa: 0 });
    assert.deepEqual(treinoRecompensas({ cha: true }), { pdvMaximo: 0, pdrPorSono: 0, iniciativa: 2 });
    assert.deepEqual(treinoRecompensas({}), { pdvMaximo: 0, pdrPorSono: 0, iniciativa: 0 });
});

test('PDR extra de sono: +2 da Cabaça Média (L202) e +FDV do Estágio 3 (L290) em Sono Militar (campo) e Sono Completo', () => {
    const media = { cabacaMedia: true };
    assert.equal(sonoBonusPdr({ tipo: 'campo', treino: media }), 2);
    assert.equal(sonoBonusPdr({ tipo: 'completo', treino: media }), 2);
    assert.equal(sonoBonusPdr({ tipo: 'campo', treino: media, estagio3: true, fdv: 3 }), 5, '+2 e +FDV somam');
    assert.equal(sonoBonusPdr({ tipo: 'profunda', treino: media, estagio3: true, fdv: 3 }), 0, 'Recuperação Profunda não entra');
    assert.equal(sonoBonusPdr({ tipo: 'campo', treino: {} }), 0);
});

test('suspensão de Fadiga (L63): escolhe só as Fadigas que possui; remove só a escolhida do conjunto efetivo', () => {
    assert.deepEqual([...FADIGAS], ['fadiga_corporal', 'fadiga_espiritual', 'fadiga_mental']);
    assert.deepEqual(fadigasPossuidas(['fadiga_mental', 'desequilibrado']), ['fadiga_mental']);
    const efetivo = statusesEfetivos(['fadiga_corporal', 'fadiga_mental', 'sangramento'], 'fadiga_corporal');
    assert.equal(efetivo.has('fadiga_corporal'), false, 'penalidade ignorada (L63)');
    assert.equal(efetivo.has('fadiga_mental'), true);
    assert.equal(efetivo.has('sangramento'), true);
    const sem = statusesEfetivos(['fadiga_corporal'], '');
    assert.equal(sem.has('fadiga_corporal'), true, 'sem suspensão, o conjunto fica igual');
});

test('Recuperação: fórmula da linha 14 usa o atributo somado depois (VIT/FDV)', () => {
    assert.equal(recuperacaoDados(14).pdv.atributo, 'VIT');
    assert.equal(recuperacaoDados(14).pdr.atributo, 'FDV');
});
