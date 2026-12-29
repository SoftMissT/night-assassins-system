import test from 'node:test';
import assert from 'node:assert/strict';
import {
    RELAY_LEDGER_MAX,
    RELAY_MAX_AMOUNT,
    applyOnceWithLedger,
    buildDamageCard,
    createPendingGate,
    readDamageCard,
    relayApplyKey,
    relayErrorMessage,
    relayLedgerKey,
    relayTargetKey,
    validateDamageRequest,
    withLedgerEntry,
    withoutLedgerEntry,
} from '../module/core/damage-relay.mjs';
// Relay de dano (core puro): o que o Mestre aceita, o que recusa e de onde sai o valor.
const ID = 'AbCdEf1234567890';
const TOKEN = 'Scene.s1.Token.t1';
const card = (crit = false) =>
    buildDamageCard({
        total: 7,
        crit,
        parts: [
            {
                amount: 4,
                types: ['cortante'],
            },
            {
                amount: 3,
                types: ['ferida'],
            },
        ],
    });
/** Mensagem do servidor com o card gravado na flag. */
const message = (overrides = {}) => ({
    id: 'msg1',
    authorId: 'p4',
    card: card(),
    ...overrides,
});
const request = (overrides = {}) => ({
    type: 'damage-request',
    id: ID,
    kind: 'damage',
    messageId: 'msg1',
    targetUuid: TOKEN,
    ...overrides,
});
const base = (overrides = {}) => ({
    request: request(),
    senderId: 'p4',
    relayEnabled: true,
    message: message(),
    target: {
        type: 'oni',
        onScene: true,
        key: TOKEN,
    },
    ledger: {},
    ...overrides,
});
test('buildDamageCard: Aplicar, Metade e Curar usam o mesmo total do card', () => {
    const c = card();
    assert.equal(c.damage.amount, 7);
    assert.deepEqual(c.damage.components, [
        {
            amount: 4,
            types: ['cortante'],
        },
        {
            amount: 3,
            types: ['ferida'],
        },
    ]);
    assert.equal(c.half.amount, 3);
    assert.equal(
        c.half.components.reduce((s, x) => s + x.amount, 0),
        3
    );
    assert.equal(c.heal.amount, 7);
    assert.equal(c.heal.components, null);
});
test('buildDamageCard: crit vai só para o Aplicar (o botão Metade e Curar não têm crítico)', () => {
    const c = card(true);
    assert.equal(c.damage.crit, true);
    assert.equal(c.half.crit, false);
    assert.equal(c.heal.crit, false);
    assert.equal(card().damage.crit, false);
});
test('buildDamageCard: tipo fora da lista (da-arma, indefinido) sai do card e o valor continua', () => {
    const c = buildDamageCard({
        total: 4,
        parts: [
            {
                amount: 4,
                types: ['da-arma', 'cortante'],
            },
        ],
    });
    assert.deepEqual(c.damage.components, [
        {
            amount: 4,
            types: ['cortante'],
        },
    ]);
    assert.ok(readDamageCard(c));
    const solo = buildDamageCard({
        total: 2,
        parts: [
            {
                amount: 2,
                types: ['indefinido'],
            },
        ],
    });
    assert.deepEqual(solo.damage.components, [
        {
            amount: 2,
            types: [],
        },
    ]);
    assert.ok(readDamageCard(solo));
});
test('readDamageCard: aceita o card válido e recusa ação faltando, valor negativo ou acima do teto', () => {
    assert.ok(readDamageCard(card()));
    assert.equal(readDamageCard(null), null);
    assert.equal(
        readDamageCard({
            damage: card().damage,
        }),
        null
    );
    const bad = card();
    bad.damage.components[0].types = ['indefinido-tipo'];
    assert.equal(readDamageCard(bad), null);
    const negative = card();
    negative.heal.amount = -1;
    assert.equal(readDamageCard(negative), null);
    const huge = card();
    huge.damage.amount = RELAY_MAX_AMOUNT + 1;
    assert.equal(readDamageCard(huge), null);
});
test('readDamageCard: marca de Regeneração Oni (Glicínia, Nichirin) é tipo permitido no card', () => {
    assert.ok(
        readDamageCard(
            buildDamageCard({
                total: 3,
                parts: [
                    {
                        amount: 3,
                        types: ['glicinia'],
                    },
                ],
            })
        )
    );
});
test('validateDamageRequest: aplica o valor do card e devolve o crit do Aplicar', () => {
    const result = validateDamageRequest(
        base({
            message: message({
                card: card(true),
            }),
        })
    );
    assert.equal(result.ok, true);
    assert.equal(result.plan.kind, 'damage');
    assert.equal(result.plan.healing, false);
    assert.equal(result.plan.amount, 7);
    assert.equal(result.plan.crit, true);
    assert.equal(result.plan.components.length, 2);
});
test('validateDamageRequest: Metade usa o valor halved; Curar marca healing sem componentes', () => {
    const half = validateDamageRequest(
        base({
            request: request({
                kind: 'half',
            }),
        })
    );
    assert.equal(half.ok, true);
    assert.equal(half.plan.amount, 3);
    const heal = validateDamageRequest(
        base({
            request: request({
                kind: 'heal',
            }),
        })
    );
    assert.equal(heal.ok, true);
    assert.equal(heal.plan.healing, true);
    assert.equal(heal.plan.amount, 7);
    assert.equal(heal.plan.components, null);
});
test('validateDamageRequest: recusa valor forjado no pedido (amount, components, types, healing, total, crit)', () => {
    for (const field of ['amount', 'components', 'types', 'healing', 'total', 'crit']) {
        const r = validateDamageRequest(
            base({
                request: request({
                    [field]: 999,
                }),
            })
        );
        assert.deepEqual(
            r,
            {
                ok: false,
                error: 'valor-nao-confere',
            },
            field
        );
    }
});
test('validateDamageRequest: recusa campo desconhecido, id, ação e identificador de card fora do formato', () => {
    assert.equal(
        validateDamageRequest(
            base({
                request: request({
                    extra: 1,
                }),
            })
        ).error,
        'payload'
    );
    assert.equal(
        validateDamageRequest(
            base({
                request: request({
                    id: 'x',
                }),
            })
        ).error,
        'id-invalido'
    );
    assert.equal(
        validateDamageRequest(
            base({
                request: request({
                    kind: 'cura-tudo',
                }),
            })
        ).error,
        'acao-invalida'
    );
    assert.equal(
        validateDamageRequest(
            base({
                request: request({
                    messageId: 'msg.1',
                }),
            })
        ).error,
        'payload'
    );
    assert.equal(
        validateDamageRequest(
            base({
                request: null,
            })
        ).error,
        'payload'
    );
});
test('validateDamageRequest: recusa remetente ausente e card de outro jogador', () => {
    assert.equal(
        validateDamageRequest(
            base({
                senderId: '',
            })
        ).error,
        'remetente'
    );
    assert.equal(
        validateDamageRequest(
            base({
                senderId: 'p5',
            })
        ).error,
        'card-de-outro'
    );
});
test('validateDamageRequest: mensagem inexistente, card sem flag e card com dados inválidos têm erros diferentes', () => {
    assert.equal(
        validateDamageRequest(
            base({
                message: null,
            })
        ).error,
        'card-nao-encontrado'
    );
    assert.equal(
        validateDamageRequest(
            base({
                message: message({
                    card: undefined,
                }),
            })
        ).error,
        'card-sem-dados'
    );
    const noHalf = card();
    delete noHalf.half;
    assert.equal(
        validateDamageRequest(
            base({
                message: message({
                    card: noHalf,
                }),
                request: request({
                    kind: 'half',
                }),
            })
        ).error,
        'card-invalido'
    );
    const huge = card();
    huge.damage.amount = RELAY_MAX_AMOUNT + 1;
    assert.equal(
        validateDamageRequest(
            base({
                message: message({
                    card: huge,
                }),
            })
        ).error,
        'card-invalido'
    );
});
test('validateDamageRequest: a mesma ação no mesmo token já no livro é recusada; Metade do mesmo card também (H1); Cura não', () => {
    const ledger = {
        [relayLedgerKey('msg1', 'dano', TOKEN)]: true,
    };
    assert.equal(
        validateDamageRequest(
            base({
                ledger,
            })
        ).error,
        'ja-aplicado'
    );
    // H1 (2026-12-28): Aplicar e Metade são a mesma aplicação; não somam.
    assert.equal(
        validateDamageRequest(
            base({
                ledger,
                request: request({
                    kind: 'half',
                }),
            })
        ).error,
        'ja-aplicado'
    );
    assert.equal(
        validateDamageRequest(
            base({
                ledger,
                request: request({
                    kind: 'heal',
                }),
            })
        ).ok,
        true
    );
});
test('validateDamageRequest: o livro usa a chave canônica do alvo; outra chave (ex.: uuid de ficha) não é o mesmo alvo', () => {
    const ledger = {
        [relayLedgerKey('msg1', 'dano', TOKEN)]: true,
    };
    assert.equal(
        validateDamageRequest(
            base({
                ledger,
                target: {
                    type: 'oni',
                    onScene: true,
                    key: 'Actor.A',
                },
            })
        ).ok,
        true
    );
});
test('validateDamageRequest: recusa alvo ausente, sem chave, fora da cena e tipo de ficha sem aplicador', () => {
    assert.equal(
        validateDamageRequest(
            base({
                target: null,
            })
        ).error,
        'alvo-nao-encontrado'
    );
    assert.equal(
        validateDamageRequest(
            base({
                target: {
                    type: 'oni',
                    onScene: true,
                },
            })
        ).error,
        'alvo-nao-encontrado'
    );
    assert.equal(
        validateDamageRequest(
            base({
                target: {
                    type: 'oni',
                    onScene: false,
                    key: TOKEN,
                },
            })
        ).error,
        'alvo-fora-da-cena'
    );
    assert.equal(
        validateDamageRequest(
            base({
                target: {
                    type: 'npc',
                    onScene: true,
                    key: TOKEN,
                },
            })
        ).error,
        'alvo-tipo'
    );
});
test('validateDamageRequest: relay desligado recusa tudo', () => {
    assert.equal(
        validateDamageRequest(
            base({
                relayEnabled: false,
            })
        ).error,
        'desligado'
    );
});
test('relayApplyKey e relayLedgerKey trocam o ponto do uuid (chave de flag/setting sem ponto)', () => {
    assert.equal(relayApplyKey('damage', TOKEN), 'damage|Scene~s1~Token~t1');
    assert.equal(relayLedgerKey('msg1', 'half', TOKEN), 'msg1|half|Scene~s1~Token~t1');
});
test('withLedgerEntry: acrescenta sem mutar', () => {
    const base0 = {
        a: true,
    };
    const next = withLedgerEntry(base0, 'b');
    assert.deepEqual(base0, {
        a: true,
    });
    assert.deepEqual(next, {
        a: true,
        b: true,
    });
});
test('withLedgerEntry: passando do teto sai só entrada de card que já não existe; card vivo fica', () => {
    let ledger = {};
    for (let i = 0; i < RELAY_LEDGER_MAX + 5; i++)
        ledger = withLedgerEntry(ledger, `k${i}`, {
            isLive: () => false,
        });
    assert.equal(Object.keys(ledger).length, RELAY_LEDGER_MAX);
    assert.equal(ledger[`k${RELAY_LEDGER_MAX + 4}`], true);
    assert.equal(ledger.k0, undefined);
    // Todos os cards vivos: nada sai, mesmo passando do teto.
    let vivo = {};
    for (let i = 0; i < RELAY_LEDGER_MAX + 5; i++)
        vivo = withLedgerEntry(vivo, `m${i}|damage|x`, {
            isLive: () => true,
        });
    assert.equal(Object.keys(vivo).length, RELAY_LEDGER_MAX + 5);
});
test('applyOnceWithLedger: aplicou → a marca fica e o resultado volta', async () => {
    const saves = [];
    const out = await applyOnceWithLedger({
        read: () => ({}),
        key: 'm1|damage|t',
        save: async (l) => saves.push(l),
        apply: async () => ({
            applied: true,
        }),
    });
    assert.deepEqual(out, {
        applied: true,
    });
    assert.equal(saves.length, 1);
    assert.equal(saves[0]['m1|damage|t'], true);
});
test('applyOnceWithLedger: recusa (applied false) → a marca é desfeita', async () => {
    const saves = [];
    const out = await applyOnceWithLedger({
        read: () => ({}),
        key: 'm1|damage|t',
        save: async (l) => saves.push(l),
        apply: async () => ({
            applied: false,
            reason: 'morto',
        }),
    });
    assert.equal(out.applied, false);
    assert.deepEqual(saves[1], {});
});
test('applyOnceWithLedger: a recusa tira só a chave própria e mantém a marca gravada durante a aplicação', async () => {
    let livro = {
        'm0|dano|t': true,
    };
    await applyOnceWithLedger({
        read: () => livro,
        key: 'm1|dano|t',
        save: async (l) => {
            livro = l;
        },
        apply: async () => {
            livro = {
                ...livro,
                'm2|heal|t': true,
            };
            return {
                applied: false,
                reason: 'morto',
            };
        },
    });
    assert.deepEqual(livro, {
        'm0|dano|t': true,
        'm2|heal|t': true,
    });
});
test('applyOnceWithLedger: exceção depois de aplicar → a marca FICA e o erro sobe (não repete o card)', async () => {
    const saves = [];
    await assert.rejects(
        applyOnceWithLedger({
            read: () => ({}),
            key: 'm1|damage|t',
            save: async (l) => saves.push(l),
            apply: async () => {
                throw new Error('ChatMessage falhou depois da queda');
            },
        }),
        /ChatMessage falhou/
    );
    assert.equal(saves.length, 1, 'nenhuma desmarcação depois da exceção');
    assert.equal(saves[0]['m1|damage|t'], true);
});
test('applyOnceWithLedger: falha ao gravar a marca → nada é aplicado', async () => {
    let aplicou = false;
    await assert.rejects(
        applyOnceWithLedger({
            read: () => ({}),
            key: 'm1|damage|t',
            save: async () => {
                throw new Error('sem permissão de mundo');
            },
            apply: async () => {
                aplicou = true;
                return {
                    applied: true,
                };
            },
        }),
        /sem permissão/
    );
    assert.equal(aplicou, false);
});
test('relayTargetKey: ficha vinculada usa o uuid do ator (dois tokens, uma só chave); não vinculada, o do token', () => {
    assert.equal(
        relayTargetKey({
            actorLink: true,
            actorUuid: 'Actor.A',
            tokenUuid: 'Scene.s.Token.t1',
        }),
        'Actor.A'
    );
    assert.equal(
        relayTargetKey({
            actorLink: true,
            actorUuid: 'Actor.A',
            tokenUuid: 'Scene.s.Token.t2',
        }),
        'Actor.A'
    );
    assert.equal(
        relayTargetKey({
            actorLink: false,
            actorUuid: 'Actor.A',
            tokenUuid: 'Scene.s.Token.t1',
        }),
        'Scene.s.Token.t1'
    );
});
test('withoutLedgerEntry: tira a chave sem mutar o original', () => {
    const ledger = {
        a: true,
        b: true,
    };
    assert.deepEqual(withoutLedgerEntry(ledger, 'a'), {
        b: true,
    });
    assert.deepEqual(ledger, {
        a: true,
        b: true,
    });
});
test('relayErrorMessage: mensagem pt-BR para código conhecido e genérica para o resto', () => {
    assert.match(relayErrorMessage('ja-aplicado'), /já foi aplicado/);
    assert.equal(relayErrorMessage('codigo-inexistente'), 'Pedido de dano recusado.');
});
test('createPendingGate: a segunda ação pendente é recusada até a resposta chegar', () => {
    const gate = createPendingGate();
    const key = relayApplyKey('damage', TOKEN);
    assert.equal(gate.begin(key), true);
    assert.equal(gate.begin(key), false);
    assert.equal(gate.has(key), true);
    gate.end(key);
    assert.equal(gate.begin(key), true);
});
