import test from 'node:test';
import assert from 'node:assert/strict';
import {
    FACTION_SEED,
    buildContext,
    buildPayout,
    closingCardHtml,
    closingFormHtml,
    closingPlan,
    deleteFactionPlan,
    factionGroups,
    formHtml,
    formRecord,
    isSafeUrl,
    moveFaction,
    newRecord,
    normalizeLinks,
    normalizeList,
    normalizeReward,
    referenceData,
    safeColor,
    safeImage,
    safeUuid,
    seedFactions,
} from '../module/core/journal-data.mjs';
import { computeReward } from '../module/core/mission-rewards.mjs';
const mission = (extra = {}) =>
    normalizeList('missions', [
        {
            id: 'm1',
            title: 'Ponte <b>Sul</b>',
            status: 'active',
            visible: true,
            officialClass: 'B',
            ...extra,
        },
    ])[0];
// --- links e validação ---
test('link: só http e https; javascript:, data: e texto solto saem', () => {
    assert.equal(isSafeUrl('https://exemplo.com/a'), true);
    assert.equal(isSafeUrl('http://exemplo.com'), true);
    assert.equal(isSafeUrl('javascript:alert(1)'), false);
    assert.equal(isSafeUrl('data:text/html,<b>x</b>'), false);
    assert.equal(isSafeUrl('ftp://arquivo'), false);
    assert.equal(isSafeUrl('não é url'), false);
    const links = normalizeLinks([
        {
            label: 'ok',
            url: ' https://a.test/x ',
        },
        {
            label: 'mau',
            url: 'javascript:alert(1)',
        },
        {
            url: 'http://b.test',
        },
    ]);
    assert.deepEqual(links, [
        {
            label: 'ok',
            url: 'https://a.test/x',
        },
        {
            label: 'b.test',
            url: 'http://b.test',
        },
    ]);
});
test('link: máximo de 20 e entradas inválidas descartadas', () => {
    const many = Array.from(
        {
            length: 30,
        },
        (_, i) => ({
            label: `l${i}`,
            url: `https://x.test/${i}`,
        })
    );
    assert.equal(normalizeLinks(many).length, 20);
    assert.deepEqual(normalizeLinks('lixo'), []);
    assert.deepEqual(normalizeLinks([null, 3]), []);
});
test('imagem, cor e UUID: só valores seguros', () => {
    assert.equal(safeImage('modules/x/a.webp'), 'modules/x/a.webp');
    assert.equal(safeImage('https://x.test/a.png'), 'https://x.test/a.png');
    assert.equal(safeImage('javascript:alert(1)'), '');
    assert.equal(safeImage('data:image/png;base64,AA'), '');
    assert.equal(safeImage('a"onerror=x'), '');
    assert.equal(safeColor('#D9A25A'), '#d9a25a');
    assert.equal(safeColor('#abc'), '#aabbcc');
    assert.equal(safeColor('red'), '');
    assert.equal(safeColor('#12345g'), '');
    assert.equal(safeUuid('Actor.abc123'), 'Actor.abc123');
    assert.equal(safeUuid('Compendium.x.y.Actor.q'), 'Compendium.x.y.Actor.q');
    assert.equal(safeUuid('Item.abc'), '');
    assert.equal(safeUuid('Actor.<img>'), '');
});
// --- recompensa normalizada ---
test('recompensa: limites, enums e entradas inválidas', () => {
    const r = normalizeReward({
        realClass: 'XX',
        proof: 'magica',
        civilians: 'muitos',
        exception: 'nada',
        secondary: [
            {
                size: 'minor',
            },
            {
                size: 'major',
            },
            {
                size: 'major',
            },
            {
                size: 'x',
            },
        ],
        kills: [
            {
                kind: 'oni',
                proof: 1,
            },
            {
                kind: 'dragao',
            },
        ],
        penalties: [
            {
                kind: 'relatorio',
                value: '5',
            },
            {
                kind: 'roubo',
                value: 3,
            },
            {
                kind: 'custom',
                label: 'Livre',
                value: 9999,
            },
        ],
        items: [
            {
                uuid: '',
                name: 'sem uuid',
            },
            {
                uuid: 'Item.a',
                name: 'Pedra',
                qty: 0,
            },
        ],
    });
    assert.equal(r.realClass, null);
    assert.equal(r.proof, 'none');
    assert.equal(r.civilians, 'none');
    assert.equal(r.exception, 'none');
    assert.equal(r.secondary.length, 2);
    assert.deepEqual(r.kills, [
        {
            kind: 'oni',
            proof: false,
        },
    ]);
    assert.deepEqual(r.penalties, [
        {
            kind: 'relatorio',
            label: '',
            value: 5,
        },
        {
            kind: 'custom',
            label: 'Livre',
            value: 999,
        },
    ]);
    assert.deepEqual(
        r.items.map((i) => [i.uuid, i.qty]),
        [['Item.a', 1]]
    );
});
test('migração: o texto antigo de recompensa (string) vira reward.text', () => {
    assert.equal(normalizeReward('50 Moedas de Honra').text, '50 Moedas de Honra');
    const [m] = normalizeList('missions', [
        {
            id: 'a',
            reward: 'Pacote antigo',
            status: 'done',
        },
    ]);
    assert.equal(m.reward.text, 'Pacote antigo');
    assert.equal(m.status, 'done');
});
test('missão: rewardText do formulário grava em reward.text e formRecord o devolve', () => {
    const [m] = normalizeList('missions', [
        {
            id: 'a',
            reward: {
                text: 'velho',
            },
        },
    ]);
    const edited = newRecord('missions', 'a', {
        ...m,
        rewardText: 'novo',
    });
    assert.equal(edited.reward.text, 'novo');
    assert.equal(formRecord('missions', m).rewardText, 'velho');
});
// --- formulários ---
test('formulário: selects com rótulo escapado e escolhas dinâmicas (facções)', () => {
    const html = formHtml('missions', {
        title: '"><img src=x>',
        officialClass: 'B',
        visible: true,
    });
    assert.ok(!html.includes('<img'));
    assert.match(html, /value="B" selected/);
    const bestiary = formHtml(
        'bestiary',
        {
            factionId: 'onis',
        },
        {
            factionId: {
                '': 'Sem facção',
                onis: 'Onis <x>',
                __new__: '+ Nova facção…',
            },
        }
    );
    assert.match(bestiary, /<option value="onis" selected>Onis &lt;x&gt;<\/option>/);
    assert.match(bestiary, /value="__new__"/);
    assert.ok(!formHtml('bestiary', {}).includes('<select name="factionId"'));
});
// --- Fechamento ---
test('Fechamento: formulário escapa nomes e marca jogador como vem marcado', () => {
    const m = mission({
        reward: {
            text: '',
        },
    });
    const html = closingFormHtml({
        mission: m,
        candidates: [
            {
                id: 'a1',
                name: 'Ana <script>',
                owned: true,
            },
            {
                id: 'b2',
                name: 'NPC',
                owned: false,
            },
        ],
        status: 'done',
    });
    assert.ok(!html.includes('<script>'));
    assert.match(html, /name="survivor_a1" value="1" checked/);
    assert.doesNotMatch(html, /name="survivor_b2" value="1" checked/);
    assert.match(html, /<div class="naj-close-preview"/);
    assert.match(html, /Total por Exterminador/);
});
test('plano do pagamento: desmarcado de jogador é morto; entregar a um só vale só para o escolhido', () => {
    const candidates = [
        {
            id: 'a',
            name: 'Ana',
            owned: true,
        },
        {
            id: 'b',
            name: 'Bruno',
            owned: true,
        },
        {
            id: 'n',
            name: 'NPC',
            owned: false,
        },
    ];
    const values = {
        survivor_a: '1',
        survivor_n: '1',
        oneOnly: '1',
        oneActor: 'a',
        officialClass: 'B',
        kill_oni_proof: '2',
        kill_oni_plain: '1',
        pen_relatorio: '5',
        penLabel0: 'Livre',
        penValue0: '2',
        nm_favor: '1',
        nmNote_favor: 'Carro do Q.G.',
        rewardText: 'Texto',
    };
    const plan = closingPlan(
        values,
        {
            id: 'm',
            officialClass: 'C',
            reward: {
                items: [
                    {
                        uuid: 'Item.x',
                        name: 'Faca',
                        img: '',
                        qty: 1,
                    },
                ],
            },
        },
        candidates,
        'done'
    );
    assert.deepEqual(
        plan.survivors.map((s) => s.actorId),
        ['a', 'n']
    );
    assert.deepEqual(
        plan.dead.map((d) => d.actorId),
        ['b']
    );
    assert.equal(plan.recipient, 'a');
    assert.equal(plan.officialClass, 'B');
    assert.equal(plan.reward.kills.length, 3);
    assert.deepEqual(plan.reward.nonMonetary, [
        {
            kind: 'favor',
            note: 'Carro do Q.G.',
        },
    ]);
    assert.equal(plan.reward.text, 'Texto');
    assert.equal(plan.reward.items.length, 1);
    // B = 50; abates: 2 com prova (20) + 1 sem prova (5) = 25; penalidades: relatório 5 + livre 2 = 7 → 68
    const result = computeReward(plan.reward, plan.officialClass);
    assert.equal(result.perSurvivor, 68);
    assert.equal(
        result.breakdown.reduce((acc, l) => acc + l.value, 0),
        68
    );
});
test('pagamento: moedas por sobrevivente; itens para todos, ou só para o escolhido', () => {
    const candidates = [
        {
            id: 'a',
            name: 'Ana',
            owned: true,
        },
        {
            id: 'b',
            name: 'Bruno',
            owned: true,
        },
    ];
    const items = [
        {
            uuid: 'Item.x',
            name: 'Faca',
            img: '',
            qty: 2,
        },
    ];
    const base = {
        officialClass: 'C',
        reward: {
            items,
        },
    };
    const all = closingPlan(
        {
            survivor_a: '1',
            survivor_b: '1',
        },
        base,
        candidates,
        'done'
    );
    const payout = buildPayout({
        plan: all,
        result: computeReward(all.reward, all.officialClass),
        paidAt: '2026-12-24T10:00:00.000Z',
    });
    assert.deepEqual(
        payout.survivors.map((s) => [s.actorId, s.coins, s.items]),
        [
            ['a', 30, ['Faca ×2']],
            ['b', 30, ['Faca ×2']],
        ]
    );
    assert.equal(payout.perSurvivor, 30);
    assert.equal(payout.status, 'done');
    const one = closingPlan(
        {
            survivor_a: '1',
            survivor_b: '1',
            oneOnly: '1',
            oneActor: 'b',
        },
        base,
        candidates,
        'failed'
    );
    const only = buildPayout({
        plan: one,
        result: computeReward(one.reward, one.officialClass),
        paidAt: 'x',
    });
    assert.deepEqual(
        only.survivors.map((s) => s.items),
        [[], ['Faca ×2']]
    );
    assert.equal(only.status, 'failed');
});
test('pagamento: morto aparece pelo id e pelo nome, não recebe moedas', () => {
    const candidates = [
        {
            id: 'a',
            name: 'Ana',
            owned: true,
        },
        {
            id: 'b',
            name: 'Bruno',
            owned: true,
        },
    ];
    const plan = closingPlan(
        {
            survivor_a: '1',
        },
        {
            officialClass: 'C',
        },
        candidates,
        'done'
    );
    const payout = buildPayout({
        plan,
        result: computeReward(plan.reward, plan.officialClass),
        paidAt: 'x',
    });
    assert.deepEqual(payout.dead, ['b']);
    assert.deepEqual(payout.deadNames, ['Bruno']);
    assert.deepEqual(
        payout.survivors.map((s) => s.actorId),
        ['a']
    );
});
test('cartão do chat: escapa tudo e links usam rel seguro', () => {
    const m = mission({
        links: [
            {
                label: 'Ver <i>',
                url: 'https://a.test/?q=1&r="2"',
            },
        ],
        reward: {
            text: '',
            items: [],
            nonMonetary: [
                {
                    kind: 'lua',
                    note: '',
                },
            ],
        },
    });
    const payout = buildPayout({
        plan: closingPlan(
            {
                survivor_a: '1',
            },
            m,
            [
                {
                    id: 'a',
                    name: 'Ana <x>',
                    owned: true,
                },
            ],
            'done'
        ),
        result: computeReward(m.reward, m.officialClass),
        paidAt: 'x',
    });
    const html = closingCardHtml({
        mission: m,
        payout,
    });
    assert.ok(!html.includes('<i>'));
    assert.ok(!html.includes('<x>'));
    assert.match(html, /target="_blank" rel="noopener noreferrer"/);
    assert.match(html, /Informação de Lua/);
});
// --- facções ---
test('seed: cria as cinco facções só quando não existe nenhuma, e de novo não muda nada', () => {
    const once = seedFactions([]);
    assert.deepEqual(
        once.map((f) => f.name),
        ['Corpo de Exterminadores', 'Onis', 'Luas Inferiores', 'Luas Superiores', 'Civis']
    );
    assert.deepEqual(seedFactions(once), once);
    const mine = [
        {
            id: 'x',
            name: 'Minha',
            order: 0,
            visible: true,
        },
    ];
    assert.deepEqual(seedFactions(mine), mine);
    assert.equal(FACTION_SEED.length, 5);
});
test('seed: facção semeada passa pela normalização sem perder cor nem ordem', () => {
    const [first] = normalizeList('factions', seedFactions([]));
    assert.equal(first.color, '#d9a25a');
    assert.equal(first.order, 0);
    assert.equal(first.visible, true);
});
test('grupos: ordem da facção, órfão em Sem facção por último, contagem certa', () => {
    const factions = normalizeList('factions', seedFactions([]));
    const entries = [
        {
            id: 'd1',
            factionId: 'onis',
            visible: true,
        },
        {
            id: 'd2',
            factionId: 'fantasma',
            visible: true,
        },
        {
            id: 'd3',
            factionId: '',
            visible: true,
        },
        {
            id: 'd4',
            factionId: 'onis',
            visible: true,
        },
    ];
    const groups = factionGroups(entries, factions, true);
    assert.deepEqual(
        groups.map((g) => g.name),
        [
            'Corpo de Exterminadores',
            'Onis',
            'Luas Inferiores',
            'Luas Superiores',
            'Civis',
            'Sem facção',
        ]
    );
    assert.equal(groups.find((g) => g.id === 'onis').count, 2);
    assert.equal(groups.at(-1).count, 2);
    assert.equal(groups.at(-1).virtual, true);
});
test('renomear facção preserva o vínculo (o dossiê guarda o id)', () => {
    const factions = normalizeList('factions', seedFactions([]));
    const renamed = factions.map((f) =>
        f.id === 'onis'
            ? {
                  ...f,
                  name: 'Demônios',
              }
            : f
    );
    const groups = factionGroups(
        [
            {
                id: 'd',
                factionId: 'onis',
                visible: true,
            },
        ],
        renamed,
        true
    );
    const group = groups.find((g) => g.id === 'onis');
    assert.equal(group.name, 'Demônios');
    assert.equal(group.count, 1);
});
test('facção oculta: jogador não vê o grupo, nem os dossiês, nem entram na contagem', () => {
    const factions = normalizeList('factions', [
        ...seedFactions([]),
        {
            id: 'sec',
            name: 'Segredo',
            visible: false,
            order: 9,
        },
    ]);
    const data = {
        factions,
        bestiary: [
            {
                id: 'pub',
                title: 'Público',
                factionId: 'onis',
                visible: true,
            },
            {
                id: 'sec1',
                title: 'Secreto',
                factionId: 'sec',
                visible: true,
            },
            {
                id: 'orfao',
                title: 'Órfão',
                factionId: 'nada',
                visible: true,
            },
        ],
    };
    const player = buildContext(
        data,
        {},
        {
            isGM: false,
        }
    );
    const names = player.bestiary.entries.map((e) => e.title);
    assert.deepEqual(names, ['Público', 'Órfão']);
    assert.ok(!player.bestiary.groups.some((g) => g.name === 'Segredo'));
    assert.equal(player.bestiary.groups.find((g) => g.name === 'Onis').count, 1);
    assert.equal(player.bestiary.groups.find((g) => g.name === 'Sem facção').count, 1);
    const gm = buildContext(
        data,
        {},
        {
            isGM: true,
        }
    );
    assert.ok(gm.bestiary.groups.some((g) => g.name === 'Segredo' && g.count === 1));
    assert.equal(gm.bestiary.entries.length, 3);
});
test('apagar facção: dossiês voltam para Sem facção, nada é apagado, e a contagem é informada', () => {
    const factions = normalizeList('factions', seedFactions([]));
    const bestiary = normalizeList('bestiary', [
        {
            id: 'a',
            title: 'A',
            factionId: 'onis',
        },
        {
            id: 'b',
            title: 'B',
            factionId: 'onis',
        },
        {
            id: 'c',
            title: 'C',
            factionId: 'civis',
        },
    ]);
    const plan = deleteFactionPlan(factions, bestiary, 'onis');
    assert.equal(plan.moved, 2);
    assert.equal(plan.bestiary.length, 3);
    assert.deepEqual(
        plan.bestiary.map((b) => b.factionId),
        ['', '', 'civis']
    );
    assert.ok(!plan.factions.some((f) => f.id === 'onis'));
    assert.deepEqual(
        plan.factions.map((f) => f.order),
        [0, 1, 2, 3]
    );
});
test('reordenar: sobe e desce trocando a ordem; limites não mudam nada', () => {
    const factions = normalizeList('factions', seedFactions([]));
    const up = moveFaction(factions, 'onis', 'up');
    assert.deepEqual(up.map((f) => f.id).slice(0, 2), ['onis', 'corpo-exterminadores']);
    assert.deepEqual(
        up.map((f) => f.order),
        [0, 1, 2, 3, 4]
    );
    const first = moveFaction(factions, 'corpo-exterminadores', 'up');
    assert.equal(first[0].id, 'corpo-exterminadores');
    const down = moveFaction(factions, 'civis', 'down');
    assert.equal(down.at(-1).id, 'civis');
});
test('facção: cor inválida vira vazia e nome vazio some da lista', () => {
    const list = normalizeList('factions', [
        {
            id: 'a',
            name: 'Boa',
            color: '#112233',
        },
        {
            id: 'b',
            name: '   ',
            color: 'red',
        },
        {
            id: 'c',
            name: 'Ruim',
            color: 'javascript:1',
            image: 'javascript:x',
        },
    ]);
    assert.deepEqual(
        list.map((f) => f.id),
        ['a', 'c']
    );
    assert.equal(list[1].color, '');
    assert.equal(list[1].image, '');
});
test('dossiê: traços em linha, ficha de Actor válida e carimbo por situação', () => {
    const [entry] = normalizeList('bestiary', [
        {
            id: 'o',
            title: 'Oni',
            status: 'morto',
            traits: ['Rápido', '', 'Frio'],
            actorUuid: 'Actor.zz',
        },
    ]);
    assert.deepEqual(entry.traits, ['Rápido', 'Frio']);
    assert.equal(entry.actorUuid, 'Actor.zz');
    const [unknown] = normalizeList('bestiary', [
        {
            id: 'u',
            status: 'nada',
        },
    ]);
    assert.equal(unknown.status, 'desconhecido');
    const view = buildContext(
        {
            bestiary: [
                {
                    id: 'o',
                    title: 'Oni',
                    status: 'morto',
                    visible: true,
                },
            ],
        },
        {},
        {
            isGM: true,
        }
    ).bestiary.selected;
    assert.equal(view.stamp, '死');
    assert.equal(view.statusLabel, 'Morto');
    assert.equal(view.hasActor, false);
});
// --- Sistema e contexto ---
test('Sistema: classes do Guia, patentes e ranks de Oni em faixas contínuas', () => {
    const ref = referenceData({
        version: '0.0.4',
        honor: {
            total: 12,
            byActor: [
                {
                    name: 'Ana',
                    coins: 12,
                },
            ],
        },
    });
    assert.deepEqual(
        ref.classes.map((c) => [c.id, c.base]),
        [
            ['C', 30],
            ['B', 50],
            ['A', 80],
            ['S', 100],
            ['SS', 130],
        ]
    );
    assert.equal(ref.version, '0.0.4');
    assert.equal(ref.honor.total, 12);
    const oni = ref.oniRanks;
    assert.deepEqual(oni.map((r) => [r.label, r.from, r.to]).slice(0, 2), [
        ['D', 1, 4],
        ['C', 5, 8],
    ]);
    assert.equal(oni.at(-1).label, 'SS');
    assert.equal(oni.at(-1).to, 20);
    assert.ok(ref.patentes.length > 0 && ref.patentes[0].from === 1);
});
test('contexto do jogador: sem recompensa privada antes do pagamento; com payout, mostra o fechamento', () => {
    const data = {
        missions: [
            {
                id: 'm',
                title: 'M',
                status: 'done',
                visible: true,
                officialClass: 'A',
                reward: {
                    realClass: 'S',
                    proof: 'clear',
                    penalties: [
                        {
                            kind: 'civis',
                            value: 10,
                        },
                    ],
                    items: [
                        {
                            uuid: 'Item.a',
                            name: 'Pedra',
                            qty: 1,
                        },
                    ],
                },
            },
        ],
    };
    const player = buildContext(
        data,
        {},
        {
            isGM: false,
        }
    );
    assert.equal(player.missions.selected.reward, null);
    assert.equal(player.missions.selected.rewardPreview, null);
    assert.deepEqual(player.missions.selected.items, []);
    assert.equal(player.missions.selected.salaryBase, 80);
    // A = 80; reclassificação para S com prova clara = +20; penalidade de civis = -10 → 90
    const gm = buildContext(
        data,
        {},
        {
            isGM: true,
        }
    );
    assert.equal(gm.missions.selected.rewardPreview.perSurvivor, 90);
    assert.equal(gm.missions.selected.items.length, 1);
    data.missions[0].payout = {
        paidAt: 'x',
        status: 'done',
        perSurvivor: 90,
        breakdown: [],
        survivors: [],
        dead: [],
        deadNames: [],
    };
    const paid = buildContext(
        data,
        {},
        {
            isGM: false,
        }
    );
    assert.equal(paid.missions.selected.payout.perSurvivor, 90);
    assert.equal(paid.missions.selected.items.length, 1);
});
test('contexto: carimbo da missão só quando a seleção acabou de mudar', () => {
    const data = {
        missions: [
            {
                id: 'm',
                title: 'M',
                status: 'done',
                visible: true,
            },
        ],
    };
    assert.equal(
        buildContext(
            data,
            {
                stampId: 'm',
            },
            {
                isGM: true,
            }
        ).missions.selected.stamp,
        true
    );
    assert.equal(
        buildContext(
            data,
            {},
            {
                isGM: true,
            }
        ).missions.selected.stamp,
        false
    );
});
test('contexto: a edição da missão mantém pagamento e links ao regravar', () => {
    const [m] = normalizeList('missions', [
        {
            id: 'a',
            title: 'A',
            payout: {
                perSurvivor: 30,
                status: 'done',
                breakdown: [],
                survivors: [],
                dead: [],
                deadNames: [],
            },
            links: [
                {
                    url: 'https://a.test',
                },
            ],
        },
    ]);
    const again = newRecord('missions', 'a', {
        ...m,
        title: 'B',
    });
    assert.equal(again.payout.perSurvivor, 30);
    assert.equal(again.links.length, 1);
    assert.equal(again.title, 'B');
});
test('§17: a parte de quem morreu aparece com os destinos do Guia no Fechamento e no cartão', () => {
    const m = mission({
        reward: {
            text: '',
        },
    });
    const form = closingFormHtml({
        mission: m,
        candidates: [
            {
                id: 'a1',
                name: 'Ana',
                owned: true,
            },
            {
                id: 'a2',
                name: 'Bia',
                owned: true,
            },
        ],
        status: 'done',
    });
    for (const destino of [
        'família',
        'Casa de Glicínias',
        'vontade registrada',
        'decidido pelo personagem ou pelo Mestre',
    ]) {
        assert.ok(form.includes(destino), `o Fechamento deveria citar: ${destino}`);
    }
    const payout = buildPayout({
        plan: {
            status: 'done',
            officialClass: 'B',
            reward: m.reward,
            survivors: [
                {
                    actorId: 'a1',
                    name: 'Ana',
                },
            ],
            dead: [
                {
                    actorId: 'a2',
                    name: 'Bia',
                },
            ],
            recipient: null,
        },
        result: {
            perSurvivor: 50,
            breakdown: [],
        },
        paidAt: '2026-12-24T10:00:00.000Z',
    });
    const card = closingCardHtml({
        mission: m,
        payout,
    });
    assert.ok(card.includes('Bia') && card.includes('Casa de Glicínias'));
});
