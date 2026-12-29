/**
 * Supressão de Kekkijutsu (Tipos de Status.md:445-447; Respiração do Eclipse.md:269-271): ao criar o status sem a variante
 * (Token HUD, ficha ou macro), o hook preCreateActiveEffect pergunta a duração. Este cliente cancela a criação e recria o
 * efeito com a flag supressaoDuracao. Stubs de Foundry: prova a escolha e a flag; não prova o Token HUD do Foundry.
 * NÃO cobre a aplicação automática pelos acertos do Eclipse (Respiração do Eclipse.md:249-255): ver o relatório.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import {
    duracaoDaOpcaoSupressao,
    duracaoSupressaoKekkijutsu,
    OPCOES_SUPRESSAO,
    SUPRESSAO_KEKKIJUTSU,
} from '../module/core/status-rules.mjs';

// Captura os ouvintes de Hooks.on para chamar o preCreate diretamente (o stub de fireHook não devolve o retorno).
const ouvintes = {};
Hooks.on = (nome, fn) => {
    ouvintes[nome] = fn;
};
const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const esperar = () => new Promise((resolve) => setTimeout(resolve, 10));

/** Ator com `createEmbeddedDocuments` registrando o que o sistema criou (o Foundry criaria o ActiveEffect). */
function atorComCriacao(statuses = []) {
    const criados = [];
    const ator = makeActor({ statuses });
    ator.createEmbeddedDocuments = async (tipo, dados, opcoes) => {
        criados.push({ tipo, dados, opcoes });
        return dados;
    };
    return { ator, criados };
}

test('três variantes, com a mesma duração que o hook createActiveEffect lê', () => {
    assert.deepEqual(
        OPCOES_SUPRESSAO.map((o) => o.id),
        ['padrao', 'eclipse', 'nr4']
    );
    assert.equal(duracaoDaOpcaoSupressao('padrao'), '', 'padrão: flag vazia (contador 0)');
    assert.equal(duracaoDaOpcaoSupressao('eclipse'), 'alvo-1');
    assert.equal(duracaoDaOpcaoSupressao('nr4'), 'alvo-2');
    assert.equal(duracaoSupressaoKekkijutsu(duracaoDaOpcaoSupressao('eclipse')), 1, 'Eclipse: 1 = fim do próximo turno do alvo');
    assert.equal(duracaoSupressaoKekkijutsu(duracaoDaOpcaoSupressao('nr4')), 2, 'NR4: 2 turnos');
    assert.equal(duracaoSupressaoKekkijutsu(duracaoDaOpcaoSupressao('padrao')), 0, 'padrão: contador 0');
});

test('escolha que não é variante (cancelar, fechar a janela) não vira duração', () => {
    assert.equal(duracaoDaOpcaoSupressao(null), null);
    assert.equal(duracaoDaOpcaoSupressao(false), null);
    assert.equal(duracaoDaOpcaoSupressao('cancel'), null);
    assert.equal(duracaoDaOpcaoSupressao(undefined), null);
});

test('preCreate sem a variante, do cliente que criou: cancela a criação e recria com a flag escolhida', async () => {
    reset();
    game.user.id = 'gm1';
    const { ator, criados } = atorComCriacao();
    answerDialogs('eclipse');
    const retorno = ouvintes.preCreateActiveEffect(
        { parent: ator },
        { statuses: [SUPRESSAO_KEKKIJUTSU], flags: {} },
        {},
        'gm1'
    );
    assert.equal(retorno, false, 'esta criação é cancelada');
    await esperar();
    assert.equal(log.dialogs, 1, 'perguntou a variante');
    assert.equal(criados.length, 1, 'recriou uma vez');
    assert.deepEqual(criados[0].dados[0].statuses, [SUPRESSAO_KEKKIJUTSU]);
    assert.equal(criados[0].dados[0].flags['night-assassins'].supressaoDuracao, 'alvo-1');
});

test('preCreate com a flag já gravada (inclusive padrão = "") não pergunta de novo: a recriação entra', () => {
    reset();
    game.user.id = 'gm1';
    const { ator } = atorComCriacao();
    for (const duracao of ['', 'alvo-2']) {
        const retorno = ouvintes.preCreateActiveEffect(
            { parent: ator },
            { statuses: [SUPRESSAO_KEKKIJUTSU], flags: { 'night-assassins': { supressaoDuracao: duracao } } },
            {},
            'gm1'
        );
        assert.equal(retorno, undefined, `flag "${duracao}" deixa a criação seguir`);
    }
    assert.equal(log.dialogs, 0);
});

test('preCreate de outro usuário, ou de outro status: não pergunta e não mexe na criação', () => {
    reset();
    game.user.id = 'gm1';
    const { ator } = atorComCriacao();
    assert.equal(
        ouvintes.preCreateActiveEffect({ parent: ator }, { statuses: [SUPRESSAO_KEKKIJUTSU], flags: {} }, {}, 'outro'),
        undefined,
        'o cliente de outro usuário não pergunta'
    );
    assert.equal(
        ouvintes.preCreateActiveEffect({ parent: ator }, { statuses: ['regeneracao_suprimida'], flags: {} }, {}, 'gm1'),
        undefined
    );
    assert.equal(log.dialogs, 0);
});

test('cancelar a pergunta: nenhum efeito é criado', async () => {
    reset();
    game.user.id = 'gm1';
    const { ator, criados } = atorComCriacao();
    answerDialogs(null);
    ouvintes.preCreateActiveEffect({ parent: ator }, { statuses: [SUPRESSAO_KEKKIJUTSU], flags: {} }, {}, 'gm1');
    await esperar();
    assert.equal(criados.length, 0);
});

test('status já aplicado: aplicarSupressaoComDuracao não pergunta de novo', async () => {
    reset();
    const { ator, criados } = atorComCriacao([SUPRESSAO_KEKKIJUTSU]);
    const r = await actions.aplicarSupressaoComDuracao(ator);
    assert.equal(r, null);
    assert.equal(log.dialogs, 0);
    assert.equal(criados.length, 0);
});

test('padrão: cria o efeito com a flag vazia (contador 0) e sem keepId sem id estático', async () => {
    reset();
    const { ator, criados } = atorComCriacao();
    answerDialogs('padrao');
    const r = await actions.aplicarSupressaoComDuracao(ator);
    assert.equal(r, '');
    assert.equal(criados[0].dados[0].flags['night-assassins'].supressaoDuracao, '');
    assert.equal(criados[0].opcoes.keepId, false, 'sem id estático no CONFIG de teste');
});
