/**
 * Acerto de Formas tipadas sem dano (D), decidido pela seção-fonte de cada nível (plans/docs-sistema/03 - Respirações).
 *
 * A regra de texto do catálogo (formHitRule) não decide o acerto do Item: erra em defesa por Esquiva, que é rolagem
 * própria. Quatro níveis com rolagem própria ficam com `attack.roll: "acerto"`. Três níveis sem rolagem própria
 * (Infecção, Fim de Temporada, Fio do Destino) ficam com attack.roll "nenhum" na tipada.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PACK = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const itens = readdirSync(PACK)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${PACK}${f}`, 'utf8')))
    .filter((d) => ['form', 'form-combo'].includes(d.type));

const nivel = (nome, n) => {
    const item = itens.find((d) => d.name === nome);
    assert.ok(item, `Item ausente no pacote: ${nome}`);
    const l = item.system.levels.find((x) => x.level === n);
    assert.ok(l, `${nome} sem nível ${n}`);
    return l;
};

test('Inverno Sombrio (rolagem de Acerto do usuário contra Esquiva) mantém o acerto', () => {
    assert.equal(nivel('2ª Forma - Inverno Sombrio', 1).attack?.roll, 'acerto');
});

test('Corta-Luz (rolagem de Acerto contra a Esquiva do inimigo) mantém o acerto', () => {
    assert.equal(nivel('1ª Forma - Corta-Luz', 1).attack?.roll, 'acerto');
});

test('Tempestade Crescente, 1º Uso (Ataque Padrão adicional) mantém o acerto', () => {
    assert.equal(nivel('4º Estilo - Tempestade Crescente de Poeira - 1º Uso - Ofensiva Crescente', 1).attack?.roll, 'acerto');
});

test('Presas Brutais, nível 3 (o ataque deve atingir o inimigo) mantém o acerto', () => {
    assert.equal(nivel('6ª Presa - Presas Brutais', 3).attack?.roll, 'acerto');
});

test('Infecção não tem rolagem própria: a fonte aplica no próximo ataque direto bem-sucedido', () => {
    assert.equal(nivel('4ª Forma - Infecção', 1).attack?.roll, 'nenhum');
});

test('Fim de Temporada não tem rolagem própria: amplifica o próximo Ataque Padrão', () => {
    assert.equal(nivel('6ª Hora - Fim de Temporada', 1).attack?.roll, 'nenhum');
});

test('Fio do Destino não tem rolagem própria: o dano é automático e a Requisito já é o acerto anterior', () => {
    assert.equal(nivel('6º Estilo - A Imparável Linha do Destino - 1ª Variação - Fio do Destino', 1).attack?.roll, 'nenhum');
});
