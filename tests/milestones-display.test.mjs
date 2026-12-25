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

test('sheet milestone subtitles do not depend on the list having items', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    // Current level: subtitle gated by creation, list gated by its length.
    assert.match(
        hbs,
        /\{\{#unless notCreated\}\}\s*<p class="nas-subhead">Nível \{\{system\.level\}\}/
    );
    assert.match(hbs, /\{\{#if milestones\.current\.length\}\}<ul class="nas-events">/);
    // Next level: subtitle gated by nextPatente (null before creation and at level 20).
    assert.match(hbs, /\{\{#if milestones\.nextPatente\}\}\s*<p class="nas-subhead">Próximo nível/);
    assert.match(
        hbs,
        /\{\{#if milestones\.next\.length\}\}<ul class="nas-events nas-events-next">/
    );
    assert.doesNotMatch(
        hbs,
        /\{\{#if milestones\.(current|next)\.length\}\}\s*<p class="nas-subhead">/
    );
    assert.match(
        hbs,
        /\{\{#if notCreated\}\}<p class="nas-muted nas-note">Os marcos aparecem depois da criação\.<\/p>\{\{\/if\}\}/
    );
});

test('level-up dialog and chat card skip empty milestone markup', () => {
    const js = file('module/apps/level-up.mjs');
    assert.match(js, /\$\{events\.length \? `<ul class="nas-events">/);
    // O card de chat resume os marcos pelo levelUpChatLine; marcos vazios são omitidos lá dentro.
    assert.match(js, /levelUpChatLine\(\{[\s\S]*?marks,\s*\}\)/);
    // Ligação dos marcos ao card: os eventos do nível entram em `marks` com o nome curto.
    assert.match(js, /const marks = \[[\s\S]*?\.\.\.events\.map\(\(e\) => shortMilestoneLabel\(e\.label\)\),/);
    assert.doesNotMatch(js, /^\s*<ul class="nas-events">/m);
    assert.doesNotMatch(js, /<p>\$\{levelEvents/);
});

test('origin ability subtitle is styled outside .nas-events (creation wizard)', () => {
    const css = file('styles/night-assassins.css');
    assert.match(css, /^\.nas-sheet \.nas-ability-sub \{/m);
    assert.doesNotMatch(css, /^\.nas-sheet \.nas-events \.nas-ability-sub \{/m);
    assert.match(file('module/apps/slayer-creation.mjs'), /classes: \[["']nas-sheet["']/);
});
