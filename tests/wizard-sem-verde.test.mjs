/**
 * Assistente de criação sem o verde-azulado (--ne-ok = #2bb8a3). A escolha marcada e os contadores usam o dourado da
 * ficha; o escopo das janelas de criação não aponta --na-calm para o verde. Regressão do QA ao vivo de 2026-12-27.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { norm } from './helpers/norm.mjs';

const CSS = readFileSync(fileURLToPath(new URL('../styles/night-assassins.css', import.meta.url)), 'utf8');

/** Corpo do primeiro bloco cujo seletor (sem comentários) bate exatamente com `seletor`. */
function bloco(seletor) {
    const limpo = norm(CSS.replace(/\/\*[\s\S]*?\*\//g, ''));
    const alvo = `${norm(seletor)}{`;
    const i = limpo.indexOf(alvo);
    assert.ok(i >= 0, `bloco ${seletor} existe`);
    return limpo.slice(i + alvo.length, limpo.indexOf('}', i));
}

test('escolha marcada do assistente usa dourado, não verde (.nas-attempt.is-chosen)', () => {
    const corpo = bloco('.nas-sheet .nas-attempt.is-chosen');
    assert.doesNotMatch(corpo, /ne-ok/);
    assert.match(corpo, /border-color:\s*#d7954b/i);
});

test('contador de Discord OK do assistente não fica verde', () => {
    const corpo = bloco(".nas-sheet .nas-discord-counter[data-ok='true']");
    assert.doesNotMatch(corpo, /ne-ok/);
});

test('janelas de criação: --na-calm não aponta para --ne-ok (verde-azulado)', () => {
    const escopo = norm(CSS.replace(/\/\*[\s\S]*?\*\//g, ''));
    const i = escopo.indexOf(norm('.nas-sheet:is(.nas-wizard, .nas-levelup, .nas-breathing-creator, .nas-kekkijutsu-creator, .oni-creation) {'));
    assert.ok(i >= 0, 'escopo das janelas de criação existe');
    const corpo = escopo.slice(i, escopo.indexOf('}', i));
    assert.doesNotMatch(corpo, /--na-calm:\s*var\(--ne-ok\)/);
});

test('passos do assistente: margem zerada, alturas iguais (o 5º passo não desce)', () => {
    const corpo = bloco('.nas-sheet .nas-steps li');
    assert.match(corpo, /margin:\s*0/);
    assert.match(corpo, /height:\s*auto/);
});
