/**
 * Eclipse Escaldante (4ª Forma do Eclipse, Respiração do Eclipse.md:235-255, 269-271): o botão "Golpes acertados" do cartão
 * aplica a Supressão ao alvo marcado se o mínimo de golpes foi atingido; no nível 4, falha no FDV dá 2 turnos.
 * Stubs de Foundry: prova a regra e a flag gravada; o acerto de cada golpe continua com o rolamento de Acerto do cartão.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, reset, setTargets } from './helpers/foundry-stubs.mjs';
import {
    duracaoEclipseEscaldante,
    minimoGolpesEclipse,
    SUPRESSAO_KEKKIJUTSU,
} from '../module/core/status-rules.mjs';

const actions = await import('../module/apps/combat-actions.mjs');

function atorComCriacao({ statuses = [], name = 'Alvo' } = {}) {
    const criados = [];
    const ator = makeActor({ statuses, name });
    ator.createEmbeddedDocuments = async (tipo, dados, opcoes) => {
        criados.push({ tipo, dados, opcoes });
        return dados;
    };
    return { ator, criados };
}

test('mínimo de golpes: N1 e N2 = 2; N3 e N4 = 3 (L249-255)', () => {
    assert.equal(minimoGolpesEclipse(1), 2);
    assert.equal(minimoGolpesEclipse(2), 2);
    assert.equal(minimoGolpesEclipse(3), 3);
    assert.equal(minimoGolpesEclipse(4), 3);
});

test('duração: até o fim do próximo turno do alvo; no N4 com falha em FDV, 2 turnos (L269-271)', () => {
    assert.equal(duracaoEclipseEscaldante(1, false), 'alvo-1');
    assert.equal(duracaoEclipseEscaldante(2, true), 'alvo-1', 'a falha em FDV só vale no N4');
    assert.equal(duracaoEclipseEscaldante(4, false), 'alvo-1', 'N4 que passou no FDV: 1 turno');
    assert.equal(duracaoEclipseEscaldante(4, true), 'alvo-2', 'N4 que falhou no FDV: 2 turnos');
});

test('golpes abaixo do mínimo: nenhuma Supressão é criada', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const { ator: alvo, criados } = atorComCriacao();
    setTargets(alvo);
    answerDialogs({ golpes: 1, fdvFalhou: false });
    const r = await actions.aplicarSupressaoEclipse(atacante, 2);
    assert.equal(r, null);
    assert.equal(criados.length, 0);
    assert.ok(log.infos.some((m) => m.includes('exige 2')));
});

test('no mínimo de golpes (N2): aplica a Supressão ao alvo com a flag alvo-1', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const { ator: alvo, criados } = atorComCriacao();
    setTargets(alvo);
    answerDialogs({ golpes: 2, fdvFalhou: false });
    const r = await actions.aplicarSupressaoEclipse(atacante, 2);
    assert.equal(r, 'alvo-1');
    assert.equal(criados.length, 1);
    assert.deepEqual(criados[0].dados[0].statuses, [SUPRESSAO_KEKKIJUTSU]);
    assert.equal(criados[0].dados[0].flags['night-assassins'].supressaoDuracao, 'alvo-1');
});

test('N4 com falha em FDV: a flag é alvo-2', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const { ator: alvo, criados } = atorComCriacao();
    setTargets(alvo);
    answerDialogs({ golpes: 3, fdvFalhou: true });
    const r = await actions.aplicarSupressaoEclipse(atacante, 4);
    assert.equal(r, 'alvo-2');
    assert.equal(criados[0].dados[0].flags['night-assassins'].supressaoDuracao, 'alvo-2');
});

test('alvo já sob Supressão: não acumula nem cria outra (L285)', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const { ator: alvo, criados } = atorComCriacao({ statuses: [SUPRESSAO_KEKKIJUTSU] });
    setTargets(alvo);
    answerDialogs({ golpes: 3, fdvFalhou: false });
    const r = await actions.aplicarSupressaoEclipse(atacante, 3);
    assert.equal(r, null);
    assert.equal(criados.length, 0);
    assert.ok(log.infos.some((m) => m.includes('não acumulam')));
});

test('sem alvo marcado: avisa e não pergunta', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const r = await actions.aplicarSupressaoEclipse(atacante, 2);
    assert.equal(r, undefined);
    assert.equal(log.dialogs, 0);
    assert.ok(log.warns.some((m) => m.includes('Marque o alvo')));
});

test('cancelar a janela não aplica nada', async () => {
    reset();
    const { ator: atacante } = atorComCriacao({ name: 'Praticante' });
    const { ator: alvo, criados } = atorComCriacao();
    setTargets(alvo);
    answerDialogs(false);
    const r = await actions.aplicarSupressaoEclipse(atacante, 2);
    assert.equal(r, null);
    assert.equal(criados.length, 0);
});
