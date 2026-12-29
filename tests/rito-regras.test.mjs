import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    MOTIVOS_ENCERRAMENTO_JUIZ,
    RITO_CATEGORIAS_FORMA,
    RITO_MAX_MARCAS_RODADA,
    RITO_MAX_RODADAS,
    RITO_PENALIDADE_BRECHA,
    aplicarBrecha,
    avaliarEstadoDuelo,
    classificarFormaRito,
    consumirBrecha,
    criarBrecha,
    pontuarFormaOfensiva,
    resolverConfrontoAtaque,
    resolverDerrubar,
    resolverDesarmar,
    resolverDisputaTecnica,
    resolverFintar,
    resolverGuardaTecnica,
    tickBrechaFimTurno,
} from '../module/core/rito-regras.mjs';

test('§5.1–§5.8 (L60–L71): classificação das 8 categorias de Forma no duelo', () => {
    // §5.1 L64: Forma ofensiva com 1 acerto
    const c1 = classificarFormaRito(
        { name: 'Corte de Água', rollsHit: true },
        { level: 1, damage: '2d8', rollsHit: true }
    );
    assert.equal(c1.categoria, RITO_CATEGORIAS_FORMA.OFENSIVA_UM_ACERTO, 'L64: 1 acerto');
    assert.equal(c1.rolaDano, false, 'L64: sem rolar dano');
    assert.equal(c1.maxMarcasNormaisPorUso, 1, 'L64: +1 Marca se acertar');

    // §5.2 L65: Múltiplos acertos
    const c2 = classificarFormaRito(
        { name: 'Roda d’Água Contínua', acertos: 3 },
        { level: 2, damage: '1d8', acertos: 3 }
    );
    assert.equal(c2.categoria, RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS, 'L65: múltiplos acertos');
    assert.equal(c2.maxMarcasNormaisPorUso, 1, 'L65: máx 1 Marca normal por uso');
    assert.equal(c2.permiteCriticoExtra, true, 'L65: permite crítico extra');

    // §5.3 L66: Defensiva, movimentação ou fortalecimento
    const c3 = classificarFormaRito(
        { name: 'Postura da Correnteza' },
        { level: 1, effect: 'Recebe +2 na Defesa e deslocamento +3m.' }
    );
    assert.equal(
        c3.categoria,
        RITO_CATEGORIAS_FORMA.DEFENSIVA_MOVIMENTO_FORTALECIMENTO,
        'L66: defensiva/movimento/fortalecimento'
    );
    assert.equal(c3.pontuaPorUso, false, 'L66: não pontua automaticamente');

    // §5.4 L67: Controle extremo -> vira Brecha
    const c4 = classificarFormaRito(
        { name: 'Impacto Paralisante', rollsHit: true },
        { level: 3, status: 'Atordoamento', effect: 'Alvo fica atordoado por 1 turno.' }
    );
    assert.equal(c4.categoria, RITO_CATEGORIAS_FORMA.CONTROLE_EXTREMO, 'L67: controle extremo');
    assert.equal(c4.geraBrecha, true, 'L67: vira Brecha');
    assert.equal(c4.pontuaPorUso, true, 'L67: se representa ataque, pode marcar ponto normal');

    // §5.5 L68: Sangramento / Envenenamento / Ferida / dano periódico / necrótico
    const c5 = classificarFormaRito(
        { name: 'Névoa Tóxica' },
        { level: 2, effect: 'Aplica Envenenamento automático no alvo.' }
    );
    assert.equal(
        c5.categoria,
        RITO_CATEGORIAS_FORMA.DANO_PERSISTENTE_NECROTICO,
        'L68: dano persistente/necrótico'
    );
    assert.equal(c5.exigeDisputaTecnica, true, 'L68: dano automático exige disputa técnica');

    const c5ComCd = classificarFormaRito(
        { name: 'Ferrão Venenoso' },
        { level: 2, effect: 'Aplica Veneno, teste VIT CD 14.' }
    );
    assert.equal(c5ComCd.usaTesteDaForma, true, 'L68: usa o teste já previsto pela Forma');
    assert.equal(c5ComCd.exigeDisputaTecnica, false, 'L68: não cria outro teste se já há CD');

    // §5.6 L69: Invisibilidade / inalvejabilidade / imunidade prolongada
    const c6 = classificarFormaRito(
        { name: 'Passo na Neblina' },
        { level: 4, effect: 'Concede invisibilidade ao usuário.' }
    );
    assert.equal(
        c6.categoria,
        RITO_CATEGORIAS_FORMA.INVISIBILIDADE_INALVEJABILIDADE,
        'L69: invisibilidade/inalvejabilidade'
    );
    assert.equal(c6.geraDesvantagemPrimeiroAtaque, true, 'L69: primeiro ataque tem Desvantagem');
    assert.equal(c6.pontuaPorUso, false, 'L69: não pontua automaticamente');

    // §5.7 L70: Suporte ou recuperação
    const c7 = classificarFormaRito(
        { name: 'Respiração Restauradora' },
        { level: 1, kind: 'cura', effect: 'Recupera PDR.' }
    );
    assert.equal(c7.categoria, RITO_CATEGORIAS_FORMA.SUPORTE_RECUPERACAO, 'L70: suporte/recuperação');
    assert.equal(c7.pontuaPorUso, false, 'L70: não concede Marcas');

    // §5.8 L71: Amputação / dano real em PDV / lesão permanente / morte / golpe impossível de conter
    const c8 = classificarFormaRito(
        { name: 'Sacrifício Final' },
        { level: 5, sacrificial: true, effect: 'Causa amputação e morte.' }
    );
    assert.equal(c8.categoria, RITO_CATEGORIAS_FORMA.LETAL_PROIBIDA, 'L71: letal/proibida');
    assert.equal(c8.permiteExecucao, false, 'L71: não se executa no duelo');
});

test('L32–L45: confronto de ataque, empate da defesa, críticos e tetos', () => {
    // L32: Empate é da Defesa
    const empate = resolverConfrontoAtaque({ ataqueTotal: 15, defesaTotal: 15 });
    assert.equal(empate.acertou, false, 'L32: empate é da Defesa');
    assert.equal(empate.marcasConcedidas, 0, 'L34: falha não dá Marca');

    // L33: Golpe limpo que supera a defesa
    const limpo = resolverConfrontoAtaque({
        ataqueTotal: 17,
        defesaTotal: 13,
        naturalAtaque: 13,
        naturalDefesa: 10,
    });
    assert.equal(limpo.acertou, true, 'L33: ataque supera defesa');
    assert.equal(limpo.marcasConcedidas, 1, 'L33: +1 Marca');

    // L36: Crítico ofensivo (20 natural) não neutralizado -> +1 Marca extra
    const critAtk = resolverConfrontoAtaque({
        ataqueTotal: 25,
        defesaTotal: 14,
        naturalAtaque: 20,
        naturalDefesa: 11,
    });
    assert.equal(critAtk.criticoOfensivo, true, 'L36: 20 natural ofensivo');
    assert.equal(critAtk.marcasConcedidas, 2, 'L36: +1 normal + 1 extra');

    // L37: Crítico defensivo (20 natural) anula o golpe e dá +2 no próximo acerto
    const critDef = resolverConfrontoAtaque({
        ataqueTotal: 26,
        defesaTotal: 22,
        naturalAtaque: 20,
        naturalDefesa: 20,
    });
    assert.equal(critDef.acertou, false, 'L37: crítico defensivo anula golpe');
    assert.equal(critDef.neutralizado, true, 'L37: golpe neutralizado');
    assert.equal(critDef.bonusProximoAcertoDefensor, 2, 'L37: +2 no próximo acerto do defensor');
    assert.equal(critDef.marcasConcedidas, 0, 'L37: sem Marca para atacante');

    // L38: Falha crítica ofensiva (1 natural)
    const falhaAtk = resolverConfrontoAtaque({
        ataqueTotal: 6,
        defesaTotal: 5,
        naturalAtaque: 1,
        naturalDefesa: 4,
    });
    assert.equal(falhaAtk.acertou, false, 'L38: 1 natural falha');
    assert.equal(falhaAtk.oportunidadeDefensor, true, 'L38: permite oportunidade ao defensor');

    // L39: Falha crítica defensiva (1 natural) quando golpe acerta -> +1 Marca adicional
    const falhaDef = resolverConfrontoAtaque({
        ataqueTotal: 16,
        defesaTotal: 5,
        naturalAtaque: 12,
        naturalDefesa: 1,
    });
    assert.equal(falhaDef.acertou, true, 'L39: golpe acerta');
    assert.equal(falhaDef.marcasConcedidas, 2, 'L39: +1 normal + 1 pela falha crítica defensiva');

    // L45: Teto de 2 Marcas por duelista na mesma rodada e teto total 3
    const tetoRodada = resolverConfrontoAtaque({
        ataqueTotal: 25,
        defesaTotal: 10,
        naturalAtaque: 20,
        naturalDefesa: 5,
        marcasAtuais: 0,
        marcasNaRodada: 1,
    });
    assert.equal(tetoRodada.marcasConcedidas, 1, 'L45: limitado a 2 Marcas na mesma rodada');
    assert.equal(tetoRodada.marcasNaRodadaFinais, RITO_MAX_MARCAS_RODADA, 'L45: teto 2/rodada');

    const tetoTotal = resolverConfrontoAtaque({
        ataqueTotal: 25,
        defesaTotal: 10,
        naturalAtaque: 20,
        naturalDefesa: 5,
        marcasAtuais: 2,
        marcasNaRodada: 0,
    });
    assert.equal(tetoTotal.marcasConcedidas, 1, 'L45: soma nunca passa de 3');
    assert.equal(tetoTotal.marcasFinais, 3, 'L45/L77: atinge 3 Marcas');
    assert.equal(tetoTotal.venceu, true, 'L77: 3 Marcas = vitória imediata');
});

test('§5.1–§5.2 (L64–L65): pontuação de Forma com múltiplos acertos e ações separadas', () => {
    const multi = pontuarFormaOfensiva({
        categoria: RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS,
        acertos: [
            { acertou: true, criticoOfensivo: false, neutralizado: false },
            { acertou: true, criticoOfensivo: false, neutralizado: false },
            { acertou: true, criticoOfensivo: false, neutralizado: false },
        ],
        marcasAtuais: 0,
        marcasNaRodada: 0,
    });
    assert.equal(multi.marcasConcedidas, 1, 'L65: uso inteiro vale no máx 1 Marca normal');

    const multiCrit = pontuarFormaOfensiva({
        categoria: RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS,
        acertos: [
            { acertou: true, criticoOfensivo: true, neutralizado: false },
            { acertou: true, criticoOfensivo: false, neutralizado: false },
        ],
        marcasAtuais: 0,
        marcasNaRodada: 0,
    });
    assert.equal(
        multiCrit.marcasConcedidas,
        2,
        'L65: 1 Marca normal + 1 crítico extra não neutralizado'
    );

    const separada = pontuarFormaOfensiva({
        categoria: RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS,
        acertos: [
            { acertou: true, criticoOfensivo: false, neutralizado: false },
            { acertou: true, criticoOfensivo: false, neutralizado: false },
        ],
        acaoSeparada: true,
        marcasAtuais: 0,
        marcasNaRodada: 0,
    });
    assert.equal(separada.marcasConcedidas, 2, 'L65: ações separadas pontuam separadamente');

    const proibida = pontuarFormaOfensiva({
        categoria: RITO_CATEGORIAS_FORMA.LETAL_PROIBIDA,
        acertos: [{ acertou: true, criticoOfensivo: true, neutralizado: false }],
    });
    assert.equal(proibida.permitida, false, 'L71: forma letal não se executa');
    assert.equal(proibida.marcasConcedidas, 0, 'L71: demonstração sem pontuação');
});

test('§4 (L53–L56): Manobras técnicas — Desarmar, Derrubar, Fintar e Guarda técnica', () => {
    // L53: Desarmar
    const desarmarFalha = resolverDesarmar({ ataqueTotal: 14, defesaTotal: 14 });
    assert.equal(desarmarFalha.sucesso, false, 'L32/L53: empate é da defesa');
    const desarmarOk = resolverDesarmar({ ataqueTotal: 18, defesaTotal: 14 });
    assert.equal(desarmarOk.sucesso, true, 'L53: superou defesa');
    assert.equal(desarmarOk.marcasConcedidas, 1, 'L53: +1 Marca');
    assert.equal(desarmarOk.armaCaiuAdjacente, true, 'L53: arma de treino cai adjacente');
    assert.equal(
        desarmarOk.recuperarExige,
        'movimento',
        'L53: recuperar exige próxima Ação de Movimento'
    );

    // L54: Derrubar
    const derrubarOk = resolverDerrubar({ ataqueTotal: 16, defesaTotal: 12 });
    assert.equal(derrubarOk.sucesso, true, 'L54: Derrubar superou');
    assert.equal(derrubarOk.marcasConcedidas, 1, 'L54: +1 Marca');
    assert.equal(derrubarOk.alvoCaido, true, 'L54: alvo fica no chão');
    assert.equal(derrubarOk.penalidadePrimeiraDefesa, -2, 'L54: -2 na primeira Defesa');

    // L55: Fintar
    const fintarOk = resolverFintar({ testeAtacanteTotal: 17, testeDefensorTotal: 12 });
    assert.equal(fintarOk.sucesso, true, 'L55: Finta superou');
    assert.equal(fintarOk.vantagemProximoAtaque, true, 'L55: Vantagem no próximo ataque');
    assert.equal(fintarOk.marcasConcedidas, 0, 'L55: não pontua por si só');

    // L56: Guarda técnica
    const guardaInsuficiente = resolverGuardaTecnica({ ataqueTotal: 14, defesaTotal: 18 });
    assert.equal(guardaInsuficiente.sucesso, false, 'L56: margem 4 não basta (exige 5+)');
    const guardaOk = resolverGuardaTecnica({ ataqueTotal: 14, defesaTotal: 20 });
    assert.equal(guardaOk.sucesso, true, 'L56: margem 6 >= 5');
    assert.equal(guardaOk.marcasConcedidas, 1, 'L56: +1 Marca');
    const guardaRepetida = resolverGuardaTecnica({
        ataqueTotal: 10,
        defesaTotal: 20,
        jaPontuouNaRodada: true,
    });
    assert.equal(guardaRepetida.sucesso, false, 'L56: máximo 1 vez por rodada');
});

test('§5.4 (L67): Brecha aplica -2 na próxima Defesa, não acumula e expira no fim do próximo turno', () => {
    const b1 = criarBrecha({ usuarioId: 'cacador-a' });
    assert.equal(b1.penalidadeDefesa, RITO_PENALIDADE_BRECHA, 'L67: -2 na próxima Defesa');

    // Não acumula ao aplicar segunda Brecha
    const b2 = aplicarBrecha(b1, criarBrecha({ usuarioId: 'cacador-a' }));
    assert.equal(b2.penalidadeDefesa, -2, 'L67: Brechas não se acumulam');

    // Impacto no confronto: defesa 15 vira 13 efetiva, então ataque 14 acerta
    const comBrecha = resolverConfrontoAtaque({
        ataqueTotal: 14,
        defesaTotal: 15,
        brechaAtiva: true,
    });
    assert.equal(comBrecha.acertou, true, 'L67: Brecha reduz defesa em -2 (15 -> 13)');
    assert.equal(comBrecha.consumiuBrecha, true, 'L67: consome a Brecha na próxima Defesa');

    const consumida = consumirBrecha(b2);
    assert.equal(consumida.penalidade, -2, 'L67: aplica -2 ao consumir');
    assert.equal(consumida.brecha, null, 'L67: limpa após próxima Defesa');

    // Expiração ao fim do próximo turno do usuário
    const aposTurnoCriacao = tickBrechaFimTurno(b1, 'cacador-a');
    assert.ok(aposTurnoCriacao?.ativa, 'L67: permanece após o turno em que foi criada');
    const aposTurnoRival = tickBrechaFimTurno(aposTurnoCriacao, 'cacador-b');
    assert.ok(aposTurnoRival?.ativa, 'L67: não expira no turno do oponente');
    const aposProximoTurnoUsuario = tickBrechaFimTurno(aposTurnoRival, 'cacador-a');
    assert.equal(aposProximoTurnoUsuario, null, 'L67: expira ao final do próximo turno do usuário');
});

test('§5.5 (L68): Disputa técnica sem dano persistente nem redução de PDV máximo', () => {
    const porTesteForma = resolverDisputaTecnica({
        usaTesteDaForma: true,
        passouTesteForma: true,
    });
    assert.equal(porTesteForma.sucesso, true, 'L68: usa teste já previsto pela Forma');
    assert.equal(porTesteForma.danoPersistenteAplicado, false, 'L68: sem dano persistente');
    assert.equal(porTesteForma.reducaoPdvMax, 0, 'L68: sem redução de PDV máximo');
    assert.equal(porTesteForma.marcasConcedidas, 1, 'L68: marca 1 ponto');

    const porDisputa = resolverDisputaTecnica({ ataqueTotal: 16, defesaTotal: 15 });
    assert.equal(porDisputa.sucesso, true, 'L68: disputa 1d20 + FOR/DEX superada');
    assert.equal(porDisputa.marcasConcedidas, 1, 'L68: marca 1 ponto');
});

test('§6 (L75–L81): limites de rodada, vitória imediata, desempate e encerramento pelo juiz', () => {
    const vitoria3 = avaliarEstadoDuelo({ marcasA: 3, marcasB: 1, rodada: 2 });
    assert.equal(vitoria3.encerrado, true, 'L77: 3 Marcas encerra imediatamente');
    assert.equal(vitoria3.vencedor, 'A', 'L77: vence quem fez 3 Marcas');
    assert.equal(vitoria3.promocaoAutomatica, false, 'L81: sem promoção automática');
    assert.equal(vitoria3.xpAutomatico, false, 'L81: sem XP automático');

    const fim5 = avaliarEstadoDuelo({ marcasA: 2, marcasB: 1, rodada: RITO_MAX_RODADAS });
    assert.equal(fim5.encerrado, true, 'L78: após 5 rodadas vence quem tem mais');
    assert.equal(fim5.vencedor, 'A', 'L78: A venceu por pontos');

    const empate5 = avaliarEstadoDuelo({ marcasA: 2, marcasB: 2, rodada: RITO_MAX_RODADAS });
    assert.equal(empate5.encerrado, false, 'L79: empate na 5ª gera rodada extra');
    assert.equal(empate5.rodadaExtraDesempate, true, 'L79: 1 rodada extra decisiva');

    const empateTecnico = avaliarEstadoDuelo({
        marcasA: 2,
        marcasB: 2,
        rodada: 6,
        emDesempate: true,
    });
    assert.equal(empateTecnico.encerrado, true, 'L79: empate persistente encerra');
    assert.equal(empateTecnico.empateTecnico, true, 'L79: resultado oficial é empate técnico');
    assert.equal(empateTecnico.vencedor, null, 'L79: não força vencedor');

    for (const motivoJuiz of MOTIVOS_ENCERRAMENTO_JUIZ) {
        const juiz = avaliarEstadoDuelo({
            marcasA: 1,
            marcasB: 1,
            rodada: 2,
            encerramentoJuiz: motivoJuiz,
        });
        assert.equal(juiz.encerrado, true, `L80: juiz encerra por ${motivoJuiz}`);
        assert.equal(juiz.motivo, 'encerramento_juiz', 'L80: motivo juiz');
    }
});
