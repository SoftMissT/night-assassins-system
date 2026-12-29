/**
 * Texto da criação do Caçador não promete arma. Decisão do operador (2026-12-27): armas são Itens depois da criação
 * (Inventário); o assistente não tem passo de arma. O banner da ficha e o assistente não podem prometer "escolha a arma".
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const lerRaiz = (rel) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
const PROMESSA_DE_ARMA =
    /escolh\w*\s+(a|uma|sua)?\s*(arma|armas)\b|escolh\w*[^<\n]{0,40}\se\s+a\s+arma\b/i;
test('banner de criação da ficha não promete escolher arma', () => {
    const banner = lerRaiz('templates/actor/slayer-sheet.hbs')
        .split('\n')
        .find((l) => l.includes('Caçador ainda não criado'));
    assert.ok(banner, 'banner encontrado');
    assert.doesNotMatch(banner, PROMESSA_DE_ARMA, banner);
    assert.match(banner, /Armas entram depois, no Inventário/);
});
test('assistente de criação não promete arma em nenhum texto', () => {
    for (const rel of ['templates/apps/slayer-creation.hbs', 'module/apps/slayer-creation.mjs']) {
        const texto = lerRaiz(rel);
        assert.doesNotMatch(texto, PROMESSA_DE_ARMA, rel);
    }
});
test('a criação não tem passo de arma (o Inventário recebe as armas)', () => {
    const texto = lerRaiz('module/apps/slayer-creation.mjs');
    assert.doesNotMatch(texto, /\bstep\w*\s*[:=]\s*['"]arma/i);
});
