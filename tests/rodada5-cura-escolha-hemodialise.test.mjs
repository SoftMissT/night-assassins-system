/**
 * Rodada 5 (itens 2, 5 e 6), sem Foundry: validação do pedido de cura (kind 'cura') no Mestre, registro do card de cura e
 * do atacante, resposta da escolha de Impacto/Mental, alcance da Hemodiálise e níveis de cura no catálogo.
 * Valores calculados à mão a partir das fontes: Respiração do Sangue.md L171-L173 (Hemodiálise) e L354-L372 (Transfusão).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
    RELAY_CURA_KIND,
    buildCuraCard,
    readCuraCard,
    relayLedgerKey,
    validateCuraRequest,
} from '../module/core/damage-relay.mjs';
import { entradaDaMensagem } from '../module/core/damage-registry.mjs';
import { respostaDeEscolhaValida } from '../module/core/combat.mjs';
import { HEMODIALISE_ALCANCE_M, erroAlcanceHemodialise } from '../module/core/breathing-resources.mjs';
import { damageFormula } from '../module/core/breathing.mjs';

const CATALOGO = fileURLToPath(new URL('../module/catalogs/breathings.json', import.meta.url));
const catalogo = JSON.parse(readFileSync(CATALOGO, 'utf8'));
const acharForma = (id, no = catalogo) => {
    if (no && typeof no === 'object') {
        if (no.id === id && Array.isArray(no.levels)) return no;
        for (const v of Object.values(no)) {
            const achada = acharForma(id, v);
            if (achada) return achada;
        }
    }
    return null;
};

const TOKEN = 'Scene.cena1.Token.tok1';
const ALVO = { type: 'slayer', onScene: true, key: 'Actor.alvo1' };
const pedidoCura = (over = {}) => ({
    type: 'damage-request',
    id: 'abcdefgh1',
    kind: RELAY_CURA_KIND,
    messageId: 'cura1',
    targetUuid: TOKEN,
    ...over,
});
const cardDeCura = (over = {}) => ({
    id: 'cura1',
    authorId: 'jog1',
    card: buildCuraCard({ amount: 9, targetUuid: TOKEN }),
    ...over,
});
const validar = (over = {}) =>
    validateCuraRequest({
        request: pedidoCura(),
        senderId: 'jog1',
        relayEnabled: true,
        message: cardDeCura(),
        target: ALVO,
        ledger: {},
        ...over,
    });

/* ----------------------------------------------- cura de aliado: validação do pedido no Mestre ----------------------------------------------- */

test('cura: pedido válido do autor do card aplica o valor fixo do card, como cura (sem partes de dano)', () => {
    const r = validar();
    assert.equal(r.ok, true);
    assert.deepEqual(r.plan, {
        kind: 'heal',
        healing: true,
        amount: 9,
        components: [{ amount: 9, types: [] }],
        crit: false,
        cd: null,
        sonoroCd: null,
    });
});

test('cura: o pedido precisa apontar para o token que o card guarda (alvo fixo por destinatário)', () => {
    const r = validar({ request: pedidoCura({ targetUuid: 'Scene.cena1.Token.outro' }) });
    assert.equal(r.ok, false);
    assert.equal(r.error, 'alvo-do-card');
});

test('cura: card de outro autor é recusado; o remetente do socket manda, não o payload', () => {
    assert.equal(validar({ senderId: 'jog2' }).error, 'card-de-outro');
});

test('cura: valor forjado no pedido é recusado (o valor vem só do card)', () => {
    assert.equal(validar({ request: pedidoCura({ amount: 999 }) }).error, 'valor-nao-confere');
});

test('cura: o mesmo card não cura o mesmo alvo duas vezes (livro de uso, grupo heal)', () => {
    const ledger = { [relayLedgerKey('cura1', 'heal', 'Actor.alvo1')]: true };
    assert.equal(validar({ ledger }).error, 'ja-aplicado');
});

test('cura: alvo fora da cena, ou de tipo sem cura automática, é recusado', () => {
    assert.equal(validar({ target: { ...ALVO, onScene: false } }).error, 'alvo-fora-da-cena');
    assert.equal(validar({ target: { ...ALVO, type: 'npc' } }).error, 'alvo-tipo');
});

test('cura: flag de cura inválida (valor não inteiro) não aplica', () => {
    assert.equal(readCuraCard({ amount: 'nove', targetUuid: TOKEN }), null);
    assert.equal(validar({ message: cardDeCura({ card: { amount: 'nove', targetUuid: TOKEN } }) }).error, 'cura-invalida');
});

test('cura: relay desligado recusa tudo', () => {
    assert.equal(validar({ relayEnabled: false }).error, 'desligado');
});

test('registro: o card de cura entra como tipo cura, com o valor e o alvo copiados na criação', () => {
    const e = entradaDaMensagem({
        flags: { curaCard: buildCuraCard({ amount: 9, targetUuid: TOKEN }) },
        autorId: 'jog1',
    });
    assert.equal(e.tipo, 'cura');
    assert.equal(e.autorId, 'jog1');
    assert.deepEqual(e.card, { amount: 9, targetUuid: TOKEN });
});

test('registro: o card de dano guarda o atacante (speaker) para a escolha de Impacto e Mental', () => {
    const e = entradaDaMensagem({
        flags: { damageCard: { damage: { amount: 4, components: [], crit: false }, half: {}, heal: {} } },
        autorId: 'jog1',
        atacanteUuid: 'Actor.atq1',
    });
    assert.equal(e.tipo, 'dano');
    assert.equal(e.atacanteUuid, 'Actor.atq1');
});

/* ----------------------------------------------- escolha de Impacto e Mental: resposta do atacante ----------------------------------------------- */

const OPCOES = ['atordoado', 'derrubado'];
const resposta = (over = {}) =>
    respostaDeEscolhaValida({
        pendente: 'p1',
        senderId: 'jog1',
        dono: 'jog1',
        id: 'p1',
        pick: 'atordoado',
        opcoes: OPCOES,
        ...over,
    });

test('escolha: resposta do dono do atacante, para o pedido pendente, com um efeito oferecido, vale', () => {
    assert.equal(resposta(), true);
});

test('escolha: "Nenhum" (pick null) vale; efeito fora da lista não vale', () => {
    assert.equal(resposta({ pick: null }), true);
    assert.equal(resposta({ pick: 'confuso' }), false);
});

test('escolha: remetente que não é o dono do atacante, ou pedido que não é o pendente, não vale', () => {
    assert.equal(resposta({ senderId: 'jog2' }), false);
    assert.equal(resposta({ id: 'outro' }), false);
    assert.equal(resposta({ pendente: null }), false);
});

/* ----------------------------------------------- Hemodiálise: alcance e níveis do catálogo ----------------------------------------------- */

test('Hemodiálise: alcance é toque, 1,5 m', () => {
    assert.equal(HEMODIALISE_ALCANCE_M, 1.5);
});

test('Hemodiálise: sem alvo marcado (só o usuário) não há o que medir', () => {
    assert.equal(erroAlcanceHemodialise({ outros: 0 }), null);
});

test('Hemodiálise: mais de um alvo é recusado antes do gasto', () => {
    assert.equal(erroAlcanceHemodialise({ outros: 2, distancia: 1 }), 'um-alvo');
});

test('Hemodiálise: alcance que não se mede é recusado (sem cena, sem token)', () => {
    assert.equal(erroAlcanceHemodialise({ outros: 1, distancia: null }), 'nao-medido');
});

test('Hemodiálise: aliado a 1,5 m vale; a 3 m fica fora do alcance', () => {
    assert.equal(erroAlcanceHemodialise({ outros: 1, distancia: 1.5 }), null);
    assert.equal(erroAlcanceHemodialise({ outros: 1, distancia: 3 }), 'fora-do-alcance');
});

test('Hemodiálise: cura numérica por nível (Respiração do Sangue.md L171-L173: 1d6, 1d8, 2d6, 2d8 + VIT)', () => {
    const forma = acharForma('sangue_02');
    assert.ok(forma, 'Hemodiálise no catálogo');
    const porNivel = Object.fromEntries(forma.levels.map((l) => [l.level, l.heal]));
    assert.deepEqual(porNivel, { 1: '1d6 + VIT', 2: '1d8 + VIT', 3: '2d6 + VIT', 4: '2d8 + VIT' });
    // VIT 3: a fórmula vira dados mais o número (o mesmo caminho que a cura da ficha usa).
    assert.equal(damageFormula(porNivel[3], { vit: 3 }), '2d6 + 3');
});

test('Hemodiálise: nível 3 em diante aceita Reação; nível 1 e 2 não (formActionAt)', () => {
    const forma = acharForma('sangue_02');
    const acao = (nivel) => {
        const l = forma.levels.find((x) => x.level === nivel);
        return (l.action ?? forma.action).label;
    };
    assert.equal(acao(1), 'Ataque ou Única');
    assert.equal(acao(2), 'Ataque ou Única');
    assert.equal(acao(3), 'Ataque, Única ou Reação');
    assert.equal(acao(4), 'Ataque, Única ou Reação');
});

test('Transfusão (Modo I): a cura do nível vem do catálogo (3d8, 4d8, 5d8 + VIT), sem texto manual', () => {
    const forma = acharForma('sangue_10');
    assert.ok(forma, 'Modo I no catálogo');
    const porNivel = Object.fromEntries(forma.levels.filter((l) => l.heal).map((l) => [l.level, l.heal]));
    assert.deepEqual(porNivel, { 2: '3d8 + VIT', 3: '4d8 + VIT', 4: '5d8 + VIT' });
});

/* ----------------------------------------------- texto manual do card: a cura automática sai, o resto continua manual ----------------------------------------------- */

test('texto manual: a cura automática da Hemodiálise sai do card; remoções e Exaustão continuam manuais', async () => {
    const { formBuffPlan, semCuraAutomatica } = await import('../module/core/form-buffs.mjs');
    assert.equal(semCuraAutomatica('Cura 1d6 + VIT; remove Envenenamento'), 'remove Envenenamento');
    const forma = acharForma('sangue_02');
    const nivel4 = forma.levels.find((l) => l.level === 4);
    const plano = formBuffPlan('sangue_02', nivel4, { name: 'Hemodiálise', attributes: { vit: 4 } });
    assert.equal(
        plano.manual,
        'remove Envenenamento, Sangramento, 1 efeito negativo removível e 1 nível de Exaustão'
    );
});

test('texto manual: Transfusão (Modo I) não tem buff manual de cura; a amplificação fica no card como texto', async () => {
    const { formBuffPlan } = await import('../module/core/form-buffs.mjs');
    const forma = acharForma('sangue_10');
    const nivel2 = forma.levels.find((l) => l.level === 2);
    assert.equal(formBuffPlan('sangue_10', nivel2, { name: 'Transfusão' }).manual, '');
});
