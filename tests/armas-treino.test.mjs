/**
 * A3: Armas de treino / madeira e placar do Rito da Batalha de Patente (sem Fôlego).
 * Fonte: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md (L12, L19, L21).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { WEAPONS, weaponProficient } from '../module/core/weapons.mjs';
import {
    RITO_FLAG_SCOPE,
    RITO_MARCAS_KEY,
    RITO_META_MARCAS,
    lerMarcasRito,
    marcarTecnica,
    zerarRito,
} from '../module/core/rito-patente.mjs';
import { buildWeaponDocuments, weaponDocumentId } from '../tools/build-weapon-pack-sources.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { item43 } from './helpers/formas-43.mjs';
import { clickCard, lastChatButtonDataset, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
const { useFormItem } = await import('../module/apps/form-item-use.mjs');
actions.registerCombatAutomation();

const root = new URL('../', import.meta.url);

test('DataModel WeaponData define o campo booleano training com initial false', () => {
    const src = readFileSync(new URL('module/data/items.mjs', root), 'utf8');
    assert.ok(
        hasNorm(src, 'training: new f.BooleanField({ initial: false })'),
        'WeaponData deve declarar training: BooleanField({ initial: false })'
    );
});

test('pack de origem gerado tem o dobro de armas (98: 49 originais + 49 de treino)', () => {
    const documents = buildWeaponDocuments();
    assert.equal(WEAPONS.length, 49, 'catálogo base tem 49 armas');
    assert.equal(documents.size, WEAPONS.length * 2, 'build gera 98 armas (49 + 49)');

    const dir = new URL('build/compendium/armas-cacador/', root);
    if (existsSync(dir)) {
        const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
        const parsed = files.map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
        const items = parsed.filter((d) => String(d._key ?? '').startsWith('!items!'));
        const folders = parsed.filter((d) => String(d._key ?? '').startsWith('!folders!'));
        assert.equal(items.length, 98, 'diretório build/compendium/armas-cacador tem 98 armas');
        assert.equal(folders.length, 5, 'diretório build/compendium/armas-cacador tem 5 pastas');

        const originais = items.filter((d) => !d.system.training);
        const treino = items.filter((d) => d.system.training === true);
        assert.equal(originais.length, 49);
        assert.equal(treino.length, 49);
    } else {
        const vals = [...documents.values()];
        assert.equal(vals.filter((d) => !d.system.training).length, 49);
        assert.equal(vals.filter((d) => d.system.training === true).length, 49);
    }
});

test('cada arma -treino mantém hitAttrs, range, category, requirement, img e proficiência, sem dano', () => {
    const documents = buildWeaponDocuments();
    for (const orig of WEAPONS) {
        const origDoc = documents.get(weaponDocumentId(orig.id));
        const trainCatalogId = `${orig.id}-treino`;
        const trainDoc = documents.get(weaponDocumentId(trainCatalogId));

        assert.ok(origDoc, `original ausente: ${orig.id}`);
        assert.ok(trainDoc, `treino ausente: ${trainCatalogId}`);

        assert.equal(trainDoc.name, `${origDoc.name} (Treino)`);
        assert.equal(trainDoc.system.catalogId, trainCatalogId);
        assert.equal(trainDoc.system.training, true);
        assert.deepEqual(trainDoc.system.hitAttrs, origDoc.system.hitAttrs, orig.id);
        assert.equal(trainDoc.system.range, origDoc.system.range, orig.id);
        assert.equal(trainDoc.system.category, origDoc.system.category, orig.id);
        assert.equal(trainDoc.system.requirement, origDoc.system.requirement, orig.id);
        assert.equal(trainDoc.img, origDoc.img, orig.id);

        // Regra de proficiência da original preservada pelo nome base
        const sysComProf = { proficientWeapon: origDoc.name };
        assert.equal(
            weaponProficient(sysComProf, trainDoc),
            weaponProficient(sysComProf, origDoc),
            `proficiência mantida para ${orig.id}`
        );

        // Sem dano: damageTypes vazio, sem rankDice, perfis sem fórmula de dano
        assert.deepEqual(trainDoc.system.damageTypes, [], orig.id);
        assert.equal(trainDoc.system.rankDice, null, orig.id);
        assert.equal(trainDoc.system.profiles.length, origDoc.system.profiles.length, orig.id);
        for (const p of trainDoc.system.profiles) {
            assert.equal(p.dice, '', `${orig.id}/${p.name} sem dado de dano`);
            assert.equal(p.fixed, 0, `${orig.id}/${p.name} sem dano fixo`);
            assert.deepEqual(p.attrs, [], `${orig.id}/${p.name} sem atributos de dano`);
            assert.deepEqual(p.types, [], `${orig.id}/${p.name} sem tipos de dano`);
        }

        // Descrição cita o Rito L19 e não vaza markdown
        assert.match(trainDoc.system.description, /Rito da Batalha de Patente/i);
        assert.match(trainDoc.system.description, /L19/);
        assert.ok(!trainDoc.system.description.includes('*'), 'sem markdown *');
    }
});

test('ataque com arma de treino rola só acerto, exibe "Arma de treino: sem dano", sem botão de dano e com botão "Marca Técnica"', async () => {
    reset();
    const actor = makeActor({
        name: 'Tanjiro',
        system: {
            proficientWeapon: 'Katana',
            derived: { attributes: { for: 3, dex: 4 } },
        },
    });
    const perfil = {
        name: 'Corte de treino',
        text: 'Sem dano (arma de treino)',
        fixed: 0,
        dice: '',
        attrs: [],
        types: [],
        crit: 20,
        attacks: 1,
        secondPenalty: 0,
        secondNoAttr: false,
        secondDamage: 'normal',
        hitAttrs: [],
    };
    const katanaTreino = {
        id: 'w-treino',
        type: 'weapon',
        name: 'Katana (Treino)',
        system: {
            equipped: true,
            training: true,
            hitAttrs: ['for', 'dex'],
            damageTypes: [],
            profile: perfil,
            profiles: [perfil],
            profileIndex: 0,
        },
    };
    nextRolls({ total: 17, natural: 13 });

    const res = await actions.attackWithWeapon(actor, katanaTreino, { attrId: 'dex' });
    assert.ok(res, 'ataque de treino rolou');
    assert.equal(log.rolls.length, 1, 'rola apenas o acerto');
    assert.match(log.rolls[0], /\+ 4/, 'mantém atributo de acerto com proficiência');

    const card = log.cards.at(-1);
    assert.ok(hasNorm(card, 'Arma de treino: sem dano'), `card deve avisar sem dano: ${card}`);
    assert.ok(!card.includes('data-nas-weapon="damage"'), 'não pode ter botão de dano');
    assert.ok(card.includes('data-nas-rito="marcar"'), 'deve ter botão Marca Técnica');
    assert.ok(hasNorm(card, 'Marca Técnica'), 'rótulo do botão Marca Técnica');
    assert.ok(card.includes('data-nas-rito="zerar"'), 'deve ter botão Zerar Rito para o Mestre');
});

test('marcarTecnica conta até 3 (venceu: true), limita em 0..3, zerarRito volta a 0 e nunca altera PDV/PDR', () => {
    const flags = {};
    assert.equal(lerMarcasRito(flags), 0);

    const r1 = marcarTecnica(flags);
    assert.deepEqual(r1, { marcas: 1, venceu: false });
    assert.equal(flags[RITO_FLAG_SCOPE][RITO_MARCAS_KEY], 1);

    const r2 = marcarTecnica(flags);
    assert.deepEqual(r2, { marcas: 2, venceu: false });

    const r3 = marcarTecnica(flags);
    assert.deepEqual(r3, { marcas: RITO_META_MARCAS, venceu: true });

    // Acima de 3 continua limitado em 3
    const r4 = marcarTecnica(flags);
    assert.deepEqual(r4, { marcas: 3, venceu: true });

    // Zerar volta a 0
    const z = zerarRito(flags);
    assert.deepEqual(z, { marcas: 0, venceu: false });
    assert.equal(flags[RITO_FLAG_SCOPE][RITO_MARCAS_KEY], 0);

    // Compatível com objeto flags direto ({ ritoMarcas })
    const direto = { ritoMarcas: 2 };
    assert.deepEqual(marcarTecnica(direto), { marcas: 3, venceu: true });
    assert.equal(direto.ritoMarcas, 3);
    assert.deepEqual(zerarRito(direto), { marcas: 0, venceu: false });
    assert.equal(direto.ritoMarcas, 0);
});

test('botões do chat: Marca Técnica soma até vitória (3/3), só Mestre zera, e PDV/PDR permanecem intactos', async () => {
    reset();
    const actor = makeActor({
        name: 'Zenitsu',
        system: {
            resources: {
                pdv: { value: 42, max: 50 },
                pdr: { value: 15, max: 20 },
            },
        },
    });
    const pdvAntes = structuredClone(actor.system.resources.pdv);
    const pdrAntes = structuredClone(actor.system.resources.pdr);

    const perfilTreino = {
        name: 'Golpe',
        fixed: 0,
        dice: '',
        attrs: [],
        types: [],
        crit: 20,
        attacks: 1,
    };
    const treinoItem = {
        id: 'w-t2',
        type: 'weapon',
        name: 'Espada de Madeira (Treino)',
        system: {
            equipped: true,
            training: true,
            hitAttrs: ['dex'],
            damageTypes: [],
            profile: perfilTreino,
            profiles: [perfilTreino],
            profileIndex: 0,
        },
    };
    nextRolls({ total: 15, natural: 13 });
    await actions.attackWithWeapon(actor, treinoItem, { attrId: 'dex' });

    const dsMarcar = lastChatButtonDataset('data-nas-rito');
    assert.equal(dsMarcar.nasRito, 'marcar');
    assert.equal(dsMarcar.actor, actor.uuid);

    // 1ª, 2ª e 3ª Marcas Técnicas
    await clickCard('[data-nas-rito]', { nasRito: 'marcar', actor: actor.uuid });
    assert.equal(actor.getFlag(RITO_FLAG_SCOPE, RITO_MARCAS_KEY), 1);
    await clickCard('[data-nas-rito]', { nasRito: 'marcar', actor: actor.uuid });
    assert.equal(actor.getFlag(RITO_FLAG_SCOPE, RITO_MARCAS_KEY), 2);
    await clickCard('[data-nas-rito]', { nasRito: 'marcar', actor: actor.uuid });
    assert.equal(actor.getFlag(RITO_FLAG_SCOPE, RITO_MARCAS_KEY), 3);
    assert.match(log.cards.at(-1), /Vitória no Rito da Batalha de Patente/);

    // Jogador comum não pode zerar o placar
    game.user.isGM = false;
    await clickCard('[data-nas-rito]', { nasRito: 'zerar', actor: actor.uuid });
    assert.equal(actor.getFlag(RITO_FLAG_SCOPE, RITO_MARCAS_KEY), 3, 'não-Mestre não zera');
    assert.ok(log.warns.some((w) => /Só o Mestre pode zerar/.test(w)));

    // Mestre zera o placar
    game.user.isGM = true;
    await clickCard('[data-nas-rito]', { nasRito: 'zerar', actor: actor.uuid });
    assert.equal(actor.getFlag(RITO_FLAG_SCOPE, RITO_MARCAS_KEY), 0, 'Mestre zera o placar');

    // Rito L21: PDV e PDR nunca foram alterados
    assert.deepEqual(actor.system.resources.pdv, pdvAntes, 'PDV intacto');
    assert.deepEqual(actor.system.resources.pdr, pdrAntes, 'PDR intacto');
    const updatesDeFicha = actor.updates.filter((u) =>
        Object.keys(u).some((k) => k.startsWith('system.resources'))
    );
    assert.equal(updatesDeFicha.length, 0, 'nenhum update em system.resources');
});

/* ------------------------------------- Rito L64-65: Forma ofensiva com arma de treino vale Marca, sem dano ------- */

const armaEquipada = (training) => ({
    id: training ? 'w-treino' : 'w-comum',
    type: 'weapon',
    name: 'Katana',
    system: { equipped: true, training, hitAttrs: ['for', 'dex'], damageTypes: [], profiles: [], profileIndex: 0 },
});
const espadachim = (training) =>
    makeActor({
        items: [armaEquipada(training)],
        system: {
            level: 20,
            derived: {
                breathingLevel: 4,
                breathing: { key: 'neve' },
                attributes: { vit: 2, dex: 2, for: 3, car: 1, fdv: 4, int: 1, sab: 1 },
            },
            resources: { pdr: { value: 50, max: 50 }, pdv: { value: 50, max: 50 } },
        },
    });
const formaDaNeve = (id) => {
    const j = item43(id);
    return { id: j._id, name: j.name, type: j.type, system: j.system };
};
const cartaoForma = () => log.cards.findLast((c) => c.includes('nas-chat-card--form'));

test('Forma (Item) com acerto e arma de treino: não rola dano e o cartão troca o dano pela Marca Técnica (Rito L64-65)', async () => {
    const forma = formaDaNeve('0996e9644f89e95a'); // 1ª Forma: acerto e 2d4
    // Controle: com arma comum o botão de dano continua
    reset();
    nextRolls({ total: 15, natural: 14 });
    assert.ok(await useFormItem(espadachim(false), forma, { level: 1 }));
    assert.ok(cartaoForma().includes('data-nas-form-damage'));
    assert.ok(!cartaoForma().includes('data-nas-rito'));

    reset();
    const actor = espadachim(true);
    nextRolls({ total: 15, natural: 14 });
    assert.ok(await useFormItem(actor, forma, { level: 1 }));
    assert.equal(log.rolls.length, 1, 'só o acerto');
    assert.match(log.rolls[0], /^1d20/);
    const card = cartaoForma();
    assert.ok(!card.includes('data-nas-form-damage'), card);
    assert.ok(hasNorm(card, 'Arma de treino: sem dano'));
    assert.ok(hasNorm(card, 'Marca Técnica'));

    const btn = await clickCard('[data-nas-rito]', lastChatButtonDataset('data-nas-rito'));
    assert.equal(lerMarcasRito(actor.flags), 1);
    assert.equal(btn.disabled, true, 'uma Marca por uso da Forma');
    assert.equal(actor.system.resources.pdv.value, 50, 'a Marca não altera PDV');
});

test('Forma do catálogo com arma de treino: cartão de dano e botão antigo de dano não rolam nada', async () => {
    const { FORMS } = await import('../module/core/breathing.mjs');
    const forma = { ...FORMS.neve.find((f) => f.id === 'neve_01'), unlocked: true };
    // Cartão emitido com arma comum; depois o duelista equipa a arma de treino.
    reset();
    const actor = espadachim(false);
    nextRolls({ total: 15, natural: 14 });
    await actions.useForm(actor, forma, 1);
    const antigo = lastChatButtonDataset('data-nas-form-damage');
    [...actor.items][0].system.training = true;
    const rolagens = log.rolls.length;
    await clickCard('[data-nas-form-damage]', antigo);
    assert.equal(log.rolls.length, rolagens, 'clique antigo não rola dano');
    assert.ok(log.warns.some((w) => w.includes('Arma de treino')));

    reset();
    const treino = espadachim(true);
    nextRolls({ total: 15, natural: 14 });
    await actions.useForm(treino, forma, 1);
    assert.equal(log.rolls.length, 1, 'só o acerto');
    const card = log.cards.findLast((c) => c.includes('(Respiração 4)'));
    assert.ok(!card.includes('data-nas-form-damage'));
    assert.ok(card.includes('data-nas-rito="marcar"'));
});

test('Forma sem acerto e arma de treino não equipada não ganham Marca Técnica', () => {
    assert.ok(!actions.formaTreinoHtml(espadachim(true), { acerto: false }).includes('data-nas-rito'));
    assert.equal(actions.treinoEquipado(espadachim(false)), false);
    assert.equal(actions.treinoEquipado(espadachim(true)), true);
    const guardada = espadachim(true);
    [...guardada.items][0].system.equipped = false;
    assert.equal(actions.treinoEquipado(guardada), false);
});
