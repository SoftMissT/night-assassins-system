import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levelEvents } from '../module/core/levels.mjs';
const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');
test('levels 5 and 9 have no milestones of their own; level 4 does', () => {
    assert.deepEqual(levelEvents(5), []);
    assert.deepEqual(levelEvents(9), []);
    assert.ok(levelEvents(4).length > 0);
});
test('ficha Slayer: sem Marcos do nível; a lista e os textos ficam na aba Personagem do Diário J', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    const journal = file('templates/apps/journal-hud/journal-hud.hbs');
    assert.doesNotMatch(hbs, /Marcos do nível/);
    assert.doesNotMatch(hbs, /milestones\./);
    assert.doesNotMatch(hbs, /nas-ms-line/);
    assert.match(journal, /\{\{#if \(eq activeTab "personagem"\)\}\}/);
    assert.match(journal, /\{\{#if marcos\.current\.length\}\}/);
    assert.match(journal, /\{\{#if marcos\.next\}\}/);
});
test('level-up dialog and chat card skip empty milestone markup', () => {
    const js = file('module/apps/level-up.mjs');
    assert.match(js, /\$\{events\.length \? `<ul class="nas-events">/);
    // O card de chat resume os marcos pelo levelUpChatLines; marcos vazios são omitidos lá dentro.
    assert.match(js, /levelUpChatLines\(\{[\s\S]*?marks,\s*\}\)/);
    // Ligação dos marcos ao card: os eventos do nível entram em `marks` com o nome curto.
    assert.match(
        js,
        /const marks = \[[\s\S]*?\.\.\.events\.map\(\(e\) => shortMilestoneLabel\(e\.label\)\),/
    );
    assert.doesNotMatch(js, /^\s*<ul class="nas-events">/m);
    assert.doesNotMatch(js, /<p>\$\{levelEvents/);
});
test('origin ability subtitle is styled outside .nas-events (creation wizard)', () => {
    const css = file('styles/night-assassins.css');
    assert.match(css, /^\.nas-sheet \.nas-ability-sub \{/m);
    assert.doesNotMatch(css, /^\.nas-sheet \.nas-events \.nas-ability-sub \{/m);
    assert.match(file('module/apps/slayer-creation.mjs'), /classes: \[["']nas-sheet["']/);
});
