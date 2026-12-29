/**
 * Guardas de interface (2026-12-27): popup dos selects, moedas lado a lado e os pontos de entrada da troca nas fichas.
 * Lê o CSS e os templates; a aparência real do popup nativo só se confere ao vivo (o navegador não o captura).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './helpers/foundry-stubs.mjs';
import { hasNorm } from './helpers/norm.mjs';

const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');

describe('popup dos selects', () => {
    const css = file('styles/night-assassins.css');
    const scope = '.application:is(.nas-sheet, .oni-sheet, .nas-dialog, .naj-dialog, .naj-window)';

    test('select opaco e escuro em todas as janelas do sistema, com color-scheme dark', () => {
        assert.ok(css.includes(`${scope} select {\n    background-color: #120c0d;\n    color: #f4efe8;\n    color-scheme: dark;\n}`));
    });

    test('opções com fundo escuro e destaque dourado; desabilitada em cinza', () => {
        assert.ok(hasNorm(css, `${scope} :is(option, optgroup) { background-color: #120c0d;`));
        assert.ok(hasNorm(css, `${scope} option:is(:checked, :hover) { background-color: #2a1416; color: #e9c08a;`));
        assert.ok(hasNorm(css, `${scope} option:disabled { color: #6d625a;`));
    });

    test('a regra nova vem depois da translúcida da ficha, no mesmo arquivo', () => {
        const translucentSheet = css.indexOf('.nas-sheet :where(.window-content) input,\n.nas-sheet :where(.window-content) select {');
        const fix = css.indexOf(`${scope} select {`);
        assert.ok(translucentSheet >= 0, 'regra translúcida da ficha existe');
        assert.ok(fix > translucentSheet, 'a regra nova vem depois dela');
    });

    test('o select translúcido do Oni (0,1,1) fica em oni-sheet.css; a regra nova é (0,2,1) e vence por especificidade', () => {
        const oniCss = file('styles/oni-sheet.css');
        assert.match(oniCss, /\.oni-sheet select \{|\.oni-sheet select,\n[\s\S]*?background: rgba\(0, 0, 0, 0\.32\);/);
        assert.match(scope, /^\.application:is\(/);
    });
});

describe('moedas lado a lado', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    const css = file('styles/night-assassins.css');

    test('Moedas de Honra e moeda do mundo ficam no mesmo bloco de duas colunas', () => {
        const row = hbs.match(/<div class="nas-coin-row">([\s\S]*?)<\/div>\s*<div class="nas-inv-layout">/);
        assert.ok(row, 'bloco nas-coin-row antes do layout do inventário');
        assert.equal((row[1].match(/class="nas-coin"/g) ?? []).length, 2);
        assert.match(row[1], /aria-label="Moedas de Honra"/);
        assert.match(row[1], /aria-label="\{\{currency\.name\}\}"/);
    });

    test('o CSS põe o bloco em duas colunas e não mexe no peso total', () => {
        assert.match(css, /\.nas-sheet \.nas-coin-row \{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
        assert.match(hbs, /class="nas-inv-weight"><i class="fa-solid fa-weight-hanging"/);
    });

    test('o Diário J põe os dois totais lado a lado', () => {
        const journal = file('templates/apps/journal-hud/journal-hud.hbs');
        assert.match(journal, /<div class="naj-coin-row">\s*<p class="naj-sys-text">Total do grupo/);
        assert.ok(hasNorm(file('styles/journal-hud.css'), '.naj-coin-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));'));
    });
});

describe('pontos de entrada da troca', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');

    test('linha do inventário arrastável e com botão Enviar; detalhe com Enviar', () => {
        assert.match(hbs, /<tr class="nas-inv-row draggable [^"]*" draggable="true" data-action="invSelect"/);
        assert.match(hbs, /data-action="sendItem" data-tooltip="Enviar a outra ficha"/);
        assert.match(hbs, /data-action="sendItem"><i class="fa-solid fa-paper-plane" aria-hidden="true"><\/i> Enviar/);
    });

    test('botão de dinheiro e interruptor de NPC só para quem pode', () => {
        assert.match(hbs, /\{\{#if canSend\}\}<button type="button" class="nas-icon-btn nas-coin-send" data-action="sendMoney"/);
        assert.match(hbs, /\{\{#if isGM\}\}\{\{#unless hasPlayerOwner\}\}[\s\S]*data-action="toggleTradeOpen"/);
    });

    test('as ações da ficha estão registradas e as classes de import funcionam sob os stubs', async () => {
        const { SlayerSheet } = await import('../module/sheets/slayer-sheet.mjs');
        const actions = SlayerSheet.DEFAULT_OPTIONS.actions;
        for (const name of ['sendItem', 'sendMoney', 'toggleTradeOpen']) assert.equal(typeof actions[name], 'function', name);
        assert.equal(typeof SlayerSheet.prototype._canDragDrop, 'function');
    });

    test('o adaptador da troca importa sem erro e expõe os pontos de entrada', async () => {
        const trade = await import('../module/apps/trade.mjs');
        assert.equal(typeof trade.startItemTrade, 'function');
        assert.equal(typeof trade.startMoneyTrade, 'function');
        assert.equal(typeof trade.sendTrade, 'function');
        assert.equal(typeof trade.setTradeOpen, 'function');
        assert.equal(typeof trade.registerTradeSocket, 'function');
        assert.equal(trade.TRADE_MSG.request, 'trade-request');
    });
});
