/**
 * Aba Combate sem selos repetidos. Acerto, Bloqueio, Esquiva e Iniciativa já estão no trilho esquerdo (nas-seals); a
 * aba Combate não os repete. O trilho continua com as ações que o chat e as rolagens usam (data-action).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ler = (rel) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

/** Trecho de uma aba: do `data-tab="<nome>"` até a próxima aba. */
function aba(texto, nome) {
    const inicio = texto.indexOf(`data-tab="${nome}"`);
    assert.ok(inicio >= 0, `aba ${nome} existe`);
    const fim = texto.indexOf('data-tab="', inicio + 10);
    return texto.slice(inicio, fim < 0 ? undefined : fim);
}
/** Trilho esquerdo e demais abas: o template sem o trecho da aba Combate (onde os selos não podem se repetir). */
const foraDaCombate = (texto) => texto.replace(aba(texto, 'combate'), '');
const trilho = foraDaCombate;

test('Caçador: a aba Combate não repete a faixa de selos (combatStats e Iniciativa)', () => {
    const texto = ler('templates/actor/slayer-sheet.hbs');
    const combate = aba(texto, 'combate');
    assert.doesNotMatch(combate, /\{\{#each combatStats\}\}/, 'sem a faixa repetida de combatStats');
    assert.doesNotMatch(combate, /data-action="initiative"/, 'sem Iniciativa repetida');
});

test('Caçador: o trilho esquerdo mantém combat e initiative (o clique não some)', () => {
    const selos = trilho(ler('templates/actor/slayer-sheet.hbs'));
    assert.match(selos, /data-action="combat"/);
    assert.match(selos, /data-action="initiative"/);
});

test('Caçador: a aba Combate segue com Origem e Classe, Ações do turno, Arma equipada e Técnicas', () => {
    const combate = aba(ler('templates/actor/slayer-sheet.hbs'), 'combate');
    assert.match(combate, /Habilidades de Origem e Classe/);
    assert.match(combate, /Ações do turno/);
    assert.match(combate, /Arma equipada/);
    assert.match(combate, /Técnicas/);
});

test('Oni: a aba Combate não repete o Resumo de combate (faixa de combatBand)', () => {
    const combate = aba(ler('templates/actor/oni-sheet.hbs'), 'combate');
    assert.doesNotMatch(combate, /Resumo de combate/);
    assert.doesNotMatch(combate, /\{\{#each combatBand\}\}/);
});

test('Oni: o trilho esquerdo continua com os selos de combate (combatBand)', () => {
    const selos = trilho(ler('templates/actor/oni-sheet.hbs'));
    assert.match(selos, /\{\{#each combatBand\}\}/);
    assert.match(selos, /data-action="combatRoll"/);
});
