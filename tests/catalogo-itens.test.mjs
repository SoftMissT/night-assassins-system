/**
 * Gate do catálogo de Respirações contra os Itens tipados (src-packs/formas) e o markdown (plans/docs-sistema).
 * Regra: toda divergência entre o catálogo e o Item tem pendência nominal (tools/lib/catalogo-itens.mjs), e o catálogo
 * gravado não tem mais nenhuma mudança a fazer. Os controles negativos provam que o planejador enxerga um dado trocado.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARQUIVO_CATALOGO } from '../tools/lib/form-sources.mjs';
import {
    acaoDoManeuver,
    aplicarPlano,
    atributosAlternativos,
    dadosDasParcelas,
    dadosDoTexto,
    paresCatalogoItem,
    planejarCatalogo,
    textoDoDano,
    tipoSemDano,
} from '../tools/lib/catalogo-itens.mjs';
import { carregarSistemasDeForma, fontesDeManobra } from '../tools/sync-catalogo-itens.mjs';
import { catalogExecIdOf, catalogIdSubstituido, rotuloSemDano } from '../module/core/breathing.mjs';

const temFontes = existsSync(new URL('../plans/docs-sistema/03 - Respirações', import.meta.url));
const skipSemFontes = { skip: !temFontes && 'plans/docs-sistema ausente' };

const lerCatalogo = () => JSON.parse(readFileSync(ARQUIVO_CATALOGO, 'utf8'));
const sistemas = carregarSistemasDeForma();
const parDe = (catalogo, id) =>
    paresCatalogoItem(catalogo, sistemas).find((p) => p.forma.id === id);

test('catálogo: 43 Respirações e nenhuma Forma com ação vazia que o Item ou o markdown define', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    // 37 listas no catálogo: as 6 Respirações restantes das 43 da ficha não têm Formas nele (ver o relatório).
    assert.equal(Object.keys(catalogo.forms).length, 37, 'uma lista de Formas por Respiração com Formas');
    const fontes = fontesDeManobra(catalogo);
    const vazias = [];
    for (const lista of Object.values(catalogo.forms))
        for (const forma of lista) {
            if (forma.action?.keys?.length) continue;
            const par = parDe(catalogo, forma.id);
            const manobraItem = par?.item ? acaoDoManeuver(par.item.maneuver) : null;
            const manobraMarkdown = fontes.get(forma.id)?.keys ?? null;
            if (manobraItem || manobraMarkdown) vazias.push(forma.id);
        }
    assert.deepEqual(vazias, [], 'ação vazia que a fonte define');
});

// Oráculo independente do planejador: o markdown (check-form-actions) decide. Toda divergência tem exceção escrita à mão.
test('gate --todas: toda divergência catálogo x markdown das 37 listas tem exceção, e nenhuma exceção sobra', skipSemFontes, () => {
    const raiz = fileURLToPath(new URL('..', import.meta.url));
    const r = spawnSync(process.execPath, [join(raiz, 'tools', 'check-form-actions.mjs'), '--todas'], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout);
});

test('catálogo gravado: o planejador não tem mais mudança a fazer (sincronizado com os Itens)', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    const { mudancas } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    assert.deepEqual(mudancas, [], 'rode node tools/sync-catalogo-itens.mjs --write');
});

test('toda divergência de dado entre catálogo e Item tem pendência nominal (sem divergência silenciosa)', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    const { pendencias } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    const nominal = new Set(
        pendencias.filter((p) => p.nivel !== null).map((p) => `${p.id}#${p.nivel}`)
    );
    const silenciosas = [];
    for (const { forma, item } of paresCatalogoItem(catalogo, sistemas)) {
        if (!item) continue;
        for (const lv of forma.levels ?? []) {
            const il = item.levels.find((x) => x.level === Number(lv.level));
            if (!il || il.gap === 'intencional' || il.mechanic === 'texto') continue;
            // Cura, teste ou utilidade sem dano tipado: o `kind` rotula; o dano do catálogo fica (decisão do operador).
            if (!il.damage.length && lv.kind) continue;
            const diverge = dadosDoTexto(lv.damage) !== dadosDasParcelas(il.damage);
            if (diverge && !nominal.has(`${forma.id}#${lv.level}`))
                silenciosas.push(`${forma.id} N${lv.level}: "${lv.damage}" x Item [${dadosDasParcelas(il.damage)}]`);
        }
    }
    assert.deepEqual(silenciosas, []);
});

test('pendências de dano são só as classes conhecidas (gatilho, arma, custo variável, ferida, catálogo vazio)', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    const { pendencias } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    const conhecidas =
        /dano não convertível|custo variável|ferida separada|catálogo tem dano|ausente no catálogo|apagar muda o acerto/;
    const fora = pendencias
        .filter((p) => ['dano', 'acerto'].includes(p.tipo))
        .filter((p) => !conhecidas.test(p.motivo))
        .map((p) => `${p.id} N${p.nivel}: ${p.motivo}`);
    assert.deepEqual(fora, []);
});

test('controle negativo: um dado trocado no catálogo gera a correção', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    const areia = catalogo.forms.areia.find((f) => f.id === 'areia_02');
    areia.levels.find((l) => l.level === 2).damage = '2d6 + @fdv';
    const { mudancas } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    const achada = mudancas.find((m) => m.id === 'areia_02' && m.nivel === 2 && m.campo === 'damage');
    assert.equal(achada?.depois, '3d6 + @fdv');
});

test('controle negativo: uma ação apagada de Forma com Item gera a correção', skipSemFontes, () => {
    const catalogo = lerCatalogo();
    const forma = catalogo.forms.aranha.find((f) => f.id === 'aranha_02');
    forma.action = { label: 'Não informada', mode: 'one', keys: [] };
    const { mudancas } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    assert.ok(mudancas.some((m) => m.id === 'aranha_02' && m.campo === 'action'));
});

test('aplicarPlano não altera o que o plano não lista (nome, custo, desbloqueio, efeito)', skipSemFontes, () => {
    const original = lerCatalogo();
    const { mudancas } = planejarCatalogo(original, sistemas, fontesDeManobra(original));
    const aplicado = aplicarPlano(lerCatalogo(), mudancas);
    const limpar = (cat) =>
        JSON.stringify(
            Object.fromEntries(
                Object.entries(cat.forms).map(([k, lista]) => [
                    k,
                    lista.map(({ action, ...f }) => ({
                        ...f,
                        levels: f.levels.map(({ damage, kind, action: a, ...lv }) => lv),
                    })),
                ])
            )
        );
    assert.equal(limpar(aplicado), limpar(original));
});

test('texto de dano: dados e atributos do Item viram a fórmula do catálogo', () => {
    const parcela = (over) => ({
        dice: '',
        flat: 0,
        attrs: [],
        weapon: null,
        perUnit: null,
        when: 'acerto',
        scope: 'alvo',
        perTarget: false,
        trigger: null,
        afterMultiplier: false,
        maxOnCrit: false,
        breathingLevel: null,
        ...over,
    });
    assert.equal(textoDoDano([parcela({ dice: '2d6', attrs: ['FDV'], when: 'sempre' })]), '2d6 + @fdv');
    assert.equal(textoDoDano([parcela({ dice: '2d10', attrs: ['DEX', 'DEX'] })]), '2d10 + 2 * @dex');
    assert.equal(textoDoDano([parcela({ dice: '1d6' }), parcela({ dice: '1d4', when: 'sempre' })]), '1d6 + 1d4');
    assert.equal(textoDoDano([parcela({ dice: '2d6', weapon: { mode: 'soma' } })]), null, 'arma');
    assert.equal(textoDoDano([parcela({ dice: '2d6', trigger: 'proximo-ataque' })]), null, 'gatilho');
    assert.equal(textoDoDano([parcela({ dice: '2d6', scope: 'aliado' })]), null, 'aliado');
    assert.equal(textoDoDano([parcela({ dice: '2d6' })], { custoVariavel: true }), null, 'custo variável');
    assert.equal(textoDoDano([parcela({ dice: '2d6' })], { mecanica: 'utilidade' }), null, 'utilidade');
    assert.equal(textoDoDano([parcela({ dice: '2d6' })], { ataques: 2 }), null, 'dois ataques');
    assert.equal(
        textoDoDano([parcela({ dice: '2d8' })], { nota: 'um alvo recebe ataque adicional de 1d8' }),
        null,
        'ataque adicional em outro alvo'
    );
});

test('texto de dano: "+ CAR ou SAB" sem atributo no Item vira duas opções', () => {
    assert.deepEqual(atributosAlternativos('Causa 3d10 + CAR ou SAB de Dano Cortante.'), ['car', 'sab']);
    assert.equal(
        textoDoDano([{ dice: '3d10', flat: 0, attrs: [], when: 'acerto', scope: 'area', weapon: null, perUnit: null, trigger: null, afterMultiplier: false, perTarget: false, maxOnCrit: false, breathingLevel: null }], {
            nota: 'Causa 3d10 + CAR ou SAB de Dano Cortante.',
        }),
        '3d10 + @car | 3d10 + @sab'
    );
});

test('tipo do nível sem dano: teste, cura ou utilidade, pela mecânica e pelo texto', () => {
    assert.equal(tipoSemDano({ mechanic: 'ataque-teste-alvo', note: '' }), 'teste');
    assert.equal(tipoSemDano({ mechanic: 'ataque', note: 'Recupera 1d4 PDV ao final de cada turno.' }), 'cura');
    assert.equal(tipoSemDano({ mechanic: 'utilidade', note: 'Acrescenta +2 ao dano.' }), 'utilidade');
});

test('nível com kind: o cartão rotula cura, teste ou efeito, sem "Dano da Forma"', () => {
    assert.equal(rotuloSemDano('cura'), 'Cura');
    assert.equal(rotuloSemDano('teste'), 'Teste');
    assert.equal(rotuloSemDano('reducao'), 'Redução');
    assert.equal(rotuloSemDano('utilidade'), 'Efeito');
    assert.equal(rotuloSemDano(undefined), '', 'nível de dano não tem rótulo');
});

test('Redemoinho Escalável (vento.1.1): custo variável executa pelo Item e substitui vento_02 na lista', () => {
    const item = { itemKey: 'vento.1.1', catalogId: 'vento_02' };
    assert.equal(catalogExecIdOf(item), '', 'o Item executa a Forma');
    assert.equal(catalogIdSubstituido(item), 'vento_02', 'o Item toma o lugar de vento_02');
});

test('ação do Item: rótulos com acento viram chaves do catálogo; "ou" vira modo or', () => {
    assert.deepEqual(acaoDoManeuver({ label: 'Única', mode: 'one', keys: ['Única'] }), {
        label: 'Única',
        mode: 'one',
        keys: ['unica'],
    });
    assert.deepEqual(acaoDoManeuver({ label: 'Ataque ou Reação', mode: 'or', keys: ['Ataque', 'Reação'] }).keys, ['ataque', 'reacao']);
    assert.equal(acaoDoManeuver({ label: 'x', mode: 'one', keys: ['inexistente'] }), null);
});
