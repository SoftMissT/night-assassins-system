import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    WEAPONS,
    attributeDamage,
    critThreshold,
    findWeapon,
    hitAttributes,
    isCritical,
    weaponDamageFormula,
    weaponHitBonus,
    weaponItemData,
    weaponRank,
} from '../module/core/weapons.mjs';
import { clampToMax } from '../module/core/combat.mjs';

const attrs = { vit: 2, dex: 5, for: 3, car: 1, fdv: 4, int: 1, sab: 1 };

test('weapon catalog: 26 basic + 23 special, every special has rank dice, every weapon has a profile', () => {
    assert.equal(WEAPONS.length, 49);
    assert.equal(new Set(WEAPONS.map((w) => w.id)).size, 49, 'ids únicos');
    assert.equal(WEAPONS.filter((w) => w.category === 'basica').length, 26);
    const specials = WEAPONS.filter((w) => w.category === 'especial');
    assert.equal(specials.length, 23);
    for (const w of specials) assert.ok(Object.values(w.rankDice).every(Boolean), w.name);
    for (const w of WEAPONS) assert.ok(w.profiles.length >= 1, w.name);
});

test('compiled and inventory weapons share native data and art, with Dupla Alma kept out', () => {
    const root = new URL('../', import.meta.url);
    const manifest = JSON.parse(readFileSync(new URL('system.json', root), 'utf8'));
    const pack = manifest.packs.find(({ name }) => name === 'armas-cacador');
    assert.equal(pack.type, 'Item');
    assert.equal(pack.system, manifest.id);
    assert.equal(pack.path, `packs/${pack.name}`);
    assert.equal(pack.ownership.PLAYER, 'OBSERVER');
    for (const w of WEAPONS) {
        const item = weaponItemData(w);
        assert.equal(item.type, 'weapon', w.name);
        assert.equal(item.name, w.name);
        assert.equal(item.img, w.img, w.name);
        assert.ok(item.img.startsWith(`systems/${manifest.id}/`), w.name);
        const icon = fileURLToPath(new URL(item.img.slice(`systems/${manifest.id}/`.length), root));
        assert.ok(readdirSync(dirname(icon)).includes(basename(icon)), item.img);
        assert.equal(item.system.catalogId, w.id);
        assert.deepEqual(item.system.profiles, w.profiles, w.name);
        assert.deepEqual(item.system.rankDice, w.rankDice, w.name);
        assert.equal(item.system.crit, w.crit, w.name);
        assert.equal(item.system.special, undefined, w.name);
        assert.equal(item.system.rule, undefined, w.name);
        if (w.special) {
            assert.doesNotMatch(item.system.requirement, /Estágio de Unificação/);
            assert.doesNotMatch(item.system.description, /responde com|A dominância define/);
            assert.doesNotMatch(
                item.system.properties,
                /Pacto das Almas|Pacto de Kegare|Vínculo Gêmeo|Vínculo de Herança/
            );
        } else {
            assert.equal(item.system.requirement, w.requirement, w.name);
            assert.equal(item.system.properties, w.properties, w.name);
        }
    }
});

test('rank by level: D 2, C 4, B 6, A 8, S 11, SS 12', () => {
    assert.deepEqual([1, 2, 4, 6, 8, 11, 12, 14].map(weaponRank), [
        '',
        'D',
        'C',
        'B',
        'A',
        'S',
        'SS',
        'SS',
    ]);
});

test('damage: FOR ou DEX picks the higher half, rounding down; other attributes add', () => {
    const bastao = findWeapon('bastao_retratil');
    assert.equal(attributeDamage(bastao.profiles[0].attrs, attrs), 2); // max(floor(5/2), floor(3/2))
    assert.equal(weaponDamageFormula(bastao, bastao.profiles[0], attrs), '5');
    const gae = WEAPONS.find((w) => w.name.startsWith('Gáe Bolg'));
    assert.equal(attributeDamage(gae.profiles[0].attrs, attrs), 2 + 4); // half of best FOR/DEX + full FDV
});

test('special weapons add the rank die; non-proficient bearer drops attributes', () => {
    const yamato = WEAPONS.find((w) => w.name.startsWith('Yamato'));
    assert.equal(weaponDamageFormula(yamato, yamato.profiles[0], attrs, { level: 6 }), '1d10 + 11'); // 7 + FDV 4
    assert.equal(
        weaponDamageFormula(yamato, yamato.profiles[0], attrs, { level: 6, proficient: false }),
        '1d10 + 7'
    );
    assert.equal(weaponDamageFormula(yamato, yamato.profiles[0], attrs, { level: 1 }), '11');
});

test('reforja: only a reforged weapon at Rank SS changes the die; without the extra die it keeps SS', async () => {
    const { profileLabel } = await import('../module/core/weapons.mjs');
    const yamato = findWeapon('yamato_the_rift_walker_s_legacy');
    const roll = (reforja, level) =>
        weaponDamageFormula({ ...yamato, reforja }, yamato.profiles[0], attrs, { level });
    assert.equal(roll(undefined, 20), '2d8 + 11');
    assert.equal(roll(0, 20), '2d8 + 11');
    assert.equal(roll(16, 20), '3d8 + 11');
    assert.equal(roll(20, 20), '4d8 + 11');
    assert.equal(roll(20, 11), '2d6 + 11');
    assert.equal(
        profileLabel({ ...yamato, reforja: 16 }, yamato.profiles[0], 16),
        '7 + FDV + 3d8 (Rank SS)'
    );
    const woldo = { ...findWeapon('woldo_lua_do_exilio'), reforja: 16 };
    assert.equal(weaponDamageFormula(woldo, woldo.profiles[0], attrs, { level: 16 }), '2d8 + 11');
});

test('special weapons follow the fichas: attributes, Ryōtō, forms and the 6 new weapons', () => {
    const dmg = (id, i = 0, opts = {}) =>
        weaponDamageFormula(findWeapon(id), findWeapon(id).profiles[i], attrs, { level: 6, ...opts });
    const twin = 'boosted_gear_manoplas_do_imperador_dragao_vermelho';
    const playful = 'playful_cloud_sansetsukon_da_nuvem_ironica';
    const correntes = 'correntes_de_jade_ceifadoras_de_chi';
    assert.equal(dmg(twin), '1d10 + 7'); // 4 + FOR 3
    assert.equal(dmg(playful), '1d10 + 8'); // 5 + FOR 3
    assert.equal(dmg(correntes), '1d10 + 6'); // 4 + floor(DEX 5 / 2)
    assert.equal(dmg('imperator_s_edge_estandarte_das_cem_legioes'), '1d10 + 11'); // 6 + best of FOR 3 / DEX 5
    for (const id of [twin, playful]) assert.deepEqual(hitAttributes(findWeapon(id)), ['for']);

    for (const id of [
        twin,
        correntes,
        'gilgamesh_yoroi_do_sol',
        'impurity_arms_punhos_gemeos_de_kegare',
        'weal_and_woe_lancas_gemeas_de_obsidiana_umbral',
    ]) {
        for (const p of findWeapon(id).profiles.filter((p) => p.name !== 'Balance Breaker')) {
            assert.deepEqual(
                [p.mode, p.attacks, p.secondPenalty, p.secondNoAttr, p.secondDamage],
                ['ryoto', 2, 0, true, 'normal'],
                `${id}: ${p.name}`
            );
        }
    }
    const orochimaru = findWeapon('orochimaru_jakkojin');
    assert.deepEqual(
        orochimaru.profiles.map((p) => [p.name, p.attacks]),
        [
            ['Forma Retraída', 1],
            ['Forma Estendida', 1],
            ['Forma Serpenteante', 1],
        ]
    );

    assert.equal(findWeapon('fusion_sword').profiles.length, 7);
    assert.equal(dmg('fusion_sword', 6), '1d10 + 9'); // 6 + FOR 3
    assert.equal(dmg('ultima_weapon'), '1d10 + 8');
    assert.equal(dmg('demon_slayer_sword'), '2d6 + 3');
    assert.equal(dmg('rhitta'), '2d10 + 3');
    assert.equal(dmg('dragon_slayer'), '3d10 + 3');
    assert.equal(dmg('machados_de_olaf'), '1d10 + 3');
    assert.equal(dmg('machados_de_olaf', 0, { secondary: true }), '1d10');
    const [axes] = findWeapon('machados_de_olaf').profiles;
    assert.equal(weaponHitBonus(axes, 3, { secondary: true }), -2);
});

test('Katana Nitoryu: 2 strikes, 2nd at -2 without attribute and fixed damage', () => {
    const katana = findWeapon('katana');
    const nito = katana.profiles.find((p) => p.mode === 'nitoryu');
    assert.equal(nito.attacks, 2);
    assert.equal(weaponHitBonus(nito, 5), 5);
    assert.equal(weaponHitBonus(nito, 5, { secondary: true }), -2);
    assert.equal(weaponHitBonus(nito, 5, { proficient: false }), 0);
    assert.deepEqual(hitAttributes(katana), ['for', 'dex']);
    assert.deepEqual(hitAttributes(findWeapon('rifle')), ['dex']);
});

test('critical: weapon threshold capped at 20, Fadiga Corporal blocks it', () => {
    const rev = findWeapon('revolver');
    assert.equal(critThreshold(rev, rev.profiles[0]), 20);
    const foice = findWeapon('foice');
    assert.equal(critThreshold(foice, foice.profiles[0]), 18);
    assert.equal(isCritical(18, 18), true);
    assert.equal(isCritical(17, 18), false);
    assert.equal(isCritical(20, 18, { blocked: true }), false);
});

test('resources never exceed their maximum (PDR 39/35 bug)', () => {
    assert.equal(clampToMax(39, 35), 35);
    assert.equal(clampToMax(-3, 35), 0);
    assert.equal(clampToMax(12, null), 12);
    assert.equal(clampToMax(20, 35), 20);
});

test('Pedra Quebra: -1 crit threshold per stack, capped by FOR, floor 1; only Concussão triggers', async () => {
    const { stoneCritThreshold, nextStoneBreak, isConcussion } =
        await import('../module/core/weapons.mjs');
    assert.equal(stoneCritThreshold(20, 0, 3), 20);
    assert.equal(stoneCritThreshold(20, 2, 3), 18);
    assert.equal(stoneCritThreshold(20, 5, 3), 17); // FOR 3 caps the stacks
    assert.equal(stoneCritThreshold(2, 9, 9), 1);
    assert.equal(nextStoneBreak(2, 3), 3);
    assert.equal(nextStoneBreak(3, 3), 3);
    assert.equal(isConcussion(['cortante', 'concussivo']), true);
    assert.equal(isConcussion(['cortante']), false);
});

test("profile label shows the rank die instead of 'dado evolutivo'", async () => {
    const { profileLabel } = await import('../module/core/weapons.mjs');
    const yamato = WEAPONS.find((w) => w.name.startsWith('Yamato'));
    assert.equal(profileLabel(yamato, yamato.profiles[0], 7), '7 + FDV + 1d10 (Rank B)');
    assert.equal(profileLabel(findWeapon('katana'), findWeapon('katana').profiles[0], 7), '5');
});

test('proficiency: empty = all; otherwise the weapon name must match', async () => {
    const { isProficient } = await import('../module/core/weapons.mjs');
    assert.equal(isProficient('', 'Katana'), true);
    assert.equal(isProficient('Katana', 'Katana'), true);
    assert.equal(isProficient('katana, Rifle', 'Rifle'), true);
    assert.equal(isProficient('Katana', 'Naginata'), false);
    assert.equal(isProficient('Yamato', "Yamato The Rift-Walker's Legacy"), true);
});

const weaponItem = (name, proficient) => ({
    name,
    system: proficient === undefined ? {} : { proficient },
});

test('weaponProficient: legacy text names the weapon, or the item flag turns it on', async () => {
    const { weaponProficient } = await import('../module/core/weapons.mjs');
    const legacy = { proficientWeapon: 'Katana' };
    assert.equal(weaponProficient(legacy, weaponItem('Katana', null)), true, 'nome, flag ausente');
    assert.equal(weaponProficient(legacy, weaponItem('Katana', false)), true, 'nome vence flag desligado');
    assert.equal(weaponProficient(legacy, weaponItem('Naginata', null)), false, 'texto não cita, sem flag');
    assert.equal(weaponProficient(legacy, weaponItem('Naginata', false)), false, 'texto não cita, flag desligado');
    assert.equal(weaponProficient(legacy, weaponItem('Naginata', true)), true, 'flag ligado');
});

test('weaponProficient: empty text follows the item flag; an absent flag keeps the old "proficient"', async () => {
    const { weaponProficient } = await import('../module/core/weapons.mjs');
    for (const text of ['', '   ', ' , ; ']) {
        const actor = { proficientWeapon: text };
        assert.equal(weaponProficient(actor, weaponItem('Katana', undefined)), true, `ausente, texto ${JSON.stringify(text)}`);
        assert.equal(weaponProficient(actor, weaponItem('Katana', null)), true, `null, texto ${JSON.stringify(text)}`);
        assert.equal(weaponProficient(actor, weaponItem('Katana', true)), true, `true, texto ${JSON.stringify(text)}`);
        assert.equal(weaponProficient(actor, weaponItem('Katana', false)), false, `false, texto ${JSON.stringify(text)}`);
    }
    assert.equal(weaponProficient({}, weaponItem('Katana', false)), false, 'ator sem campo legado');
    assert.equal(weaponProficient({}, weaponItem('Katana', null)), true, 'ator sem campo legado, flag ausente');
});

test('proficientByLegacyName: only a name written in the sheet text counts', async () => {
    const { proficientByLegacyName } = await import('../module/core/weapons.mjs');
    assert.equal(proficientByLegacyName({ proficientWeapon: 'Katana' }, weaponItem('Katana')), true);
    assert.equal(proficientByLegacyName({ proficientWeapon: 'Katana' }, weaponItem('Naginata')), false);
    assert.equal(proficientByLegacyName({ proficientWeapon: '' }, weaponItem('Katana')), false);
    assert.equal(proficientByLegacyName({ proficientWeapon: ' , ' }, weaponItem('Katana')), false);
    assert.equal(proficientByLegacyName({}, weaponItem('Katana')), false);
});

test('weaponCreateSource: a weapon created on a Slayer without a flag starts not proficient', async () => {
    const { weaponCreateSource } = await import('../module/core/weapons.mjs');
    assert.deepEqual(weaponCreateSource('weapon', 'slayer', { proficient: null }), { 'system.proficient': false });
    assert.deepEqual(weaponCreateSource('weapon', 'slayer', {}), { 'system.proficient': false });
    assert.equal(weaponCreateSource('weapon', 'slayer', { proficient: true }), null, 'flag explícito preservado');
    assert.equal(weaponCreateSource('weapon', 'slayer', { proficient: false }), null, 'flag explícito preservado');
    assert.equal(weaponCreateSource('weapon', 'oni', { proficient: null }), null, 'Oni não tem proficiência de ficha');
    assert.equal(weaponCreateSource('weapon', undefined, { proficient: null }), null, 'item do mundo');
    assert.equal(weaponCreateSource('gear', 'slayer', { proficient: null }), null, 'gear');
});

test('weaponCreateSource: a Slayer with no proficient weapon yet gets the proficient one; the next weapons are not', async () => {
    const { weaponCreateSource, weaponProficient } = await import('../module/core/weapons.mjs');
    assert.deepEqual(
        weaponCreateSource('weapon', 'slayer', { proficient: null }, { hasProficient: false }),
        { 'system.proficient': true },
        'primeira arma do Slayer sem arma proficiente'
    );
    assert.deepEqual(
        weaponCreateSource('weapon', 'slayer', { proficient: null }, { hasProficient: true }),
        { 'system.proficient': false },
        'as seguintes nascem não proficientes'
    );
    // Sem arma proficiente e sem nome na ficha: a própria arma recém-criada é a proficiente.
    const first = { system: { proficient: true } };
    assert.equal(weaponProficient({ proficientWeapon: '' }, first), true);
    assert.equal(weaponProficient({ proficientWeapon: '' }, { system: { proficient: false } }), false);
});
