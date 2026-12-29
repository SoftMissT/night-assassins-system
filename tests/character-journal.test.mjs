import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    oniPersonagemView,
    personagemView,
    pickPersonagemId,
} from '../module/core/character-journal.mjs';
test('aba Personagem: jogador vê só o próprio Caçador; o selectedId dele é ignorado', () => {
    const slayers = ['a', 'b'];
    assert.equal(
        pickPersonagemId({
            isGM: false,
            ownId: 'a',
            selectedId: 'b',
            slayerIds: slayers,
        }),
        'a'
    );
    assert.equal(
        pickPersonagemId({
            isGM: false,
            ownId: '',
            selectedId: 'b',
            slayerIds: slayers,
        }),
        null
    );
    assert.equal(
        pickPersonagemId({
            isGM: false,
            ownId: 'x',
            selectedId: 'a',
            slayerIds: slayers,
        }),
        null
    );
});
test('aba Personagem: GM escolhe qualquer Caçador; sem escolha cai no próprio e depois no primeiro', () => {
    const slayers = ['a', 'b'];
    assert.equal(
        pickPersonagemId({
            isGM: true,
            ownId: 'a',
            selectedId: 'b',
            slayerIds: slayers,
        }),
        'b'
    );
    assert.equal(
        pickPersonagemId({
            isGM: true,
            ownId: 'a',
            selectedId: 'zz',
            slayerIds: slayers,
        }),
        'a'
    );
    assert.equal(
        pickPersonagemId({
            isGM: true,
            slayerIds: slayers,
        }),
        'a'
    );
    assert.equal(
        pickPersonagemId({
            isGM: true,
            slayerIds: [],
        }),
        null
    );
});
test('visão do personagem: sem Caçador ou nível 0 não monta nada', () => {
    assert.deepEqual(personagemView(null), {
        created: false,
    });
    assert.deepEqual(
        personagemView({
            level: 0,
        }),
        {
            created: false,
        }
    );
});
test('visão do personagem: marcos atuais e próximos, Origem liberada até o nível 1 e bloqueada no 6', () => {
    const v = personagemView({
        name: 'Teste',
        level: 4,
        patente: 'Caçador',
        originId: 'origem_samurai',
        giftId: 'tato_sensitivo',
        classId: 'classe_kakushi',
        classRank: 'C',
        breathing: {
            name: 'Chamas',
            description: 'Respiração do fogo',
        },
        breathingLevel: 1,
        formRows: [],
        attributes: {
            int: 2,
            sab: 1,
            fdv: 3,
            pdr: 6,
        },
    });
    assert.equal(v.created, true);
    assert.equal(v.origem, 'Samurai');
    assert.equal(v.origemHabilidades[0].unlocked, true);
    assert.equal(v.origemHabilidades[1].unlocked, false);
    assert.ok(v.origemHabilidades[0].html.length > 0);
    assert.ok(v.marcos.current.length > 0);
    assert.equal(v.respiracao.name, 'Chamas');
    assert.ok(v.respiracao.html.includes('Respiração do fogo'));
    assert.ok(v.domHabilidades.some((m) => m.unlocked));
    assert.equal(v.classe, 'Kakushi');
});
test('visão do personagem: texto de Forma passa por effectHtml, sem HTML cru', () => {
    const v = personagemView({
        name: 'X',
        level: 1,
        formRows: [
            {
                name: 'F',
                detail: '<script>alert(1)</script>**forte**',
                unlocked: true,
            },
        ],
        attributes: {},
    });
    assert.equal(v.formas[0].html.includes('<script>'), false);
    assert.ok(v.formas[0].html.includes('<strong>forte</strong>'));
});
test('visão do Oni: sem nível não monta; com nível repassa marcos, origem e Kekkijutsu já renderizados', () => {
    assert.deepEqual(
        oniPersonagemView({
            level: 0,
        }),
        {
            created: false,
            isOni: true,
        }
    );
    const v = oniPersonagemView({
        name: 'Oni Teste',
        level: 4,
        origin: {
            name: 'Monge',
            passiveHtml: '<p>x</p>',
            abilityHtml: '<p>y</p>',
        },
        milestones: [
            {
                level: 1,
                title: 'Nível 1',
            },
        ],
        kekkijutsu: [
            {
                name: 'Kekkijutsu A',
                html: '<p>k</p>',
            },
        ],
        metamorphosisSections: [
            {
                number: 1,
                title: 'Seção',
                html: '<p>s</p>',
            },
        ],
    });
    assert.equal(v.isOni, true);
    assert.equal(v.origem, 'Monge');
    assert.equal(v.milestones.length, 1);
    assert.equal(v.kekkijutsu[0].name, 'Kekkijutsu A');
    assert.equal(v.metamorphosis.sections.length, 1);
});
