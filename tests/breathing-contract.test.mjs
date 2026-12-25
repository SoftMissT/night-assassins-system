import test from 'node:test';
import assert from 'node:assert/strict';
import {
    answerDialogs,
    clickCard,
    lastChatButtonDataset,
    log,
    makeActor,
    nextRolls,
    reset,
    setTargets,
} from './helpers/foundry-stubs.mjs';
import {
    SHEETS_DIR,
    compareForm,
    damageType,
    firstLevel,
    matchForms,
    parseSheet,
    pendingLine,
    readSheets,
    sheetsAvailable,
} from './helpers/breathing-sheet-parser.mjs';

const { BREATHINGS, FORMS, actionsToSpend, formDamage, formHitRule, formLevel, formsFor } =
    await import('../module/core/breathing.mjs');
const { useForm, registerCombatAutomation } = await import('../module/apps/combat-actions.mjs');
// O botão "Dano da Forma" do cartão só existe com os listeners registrados (usado no teste de execução simulada).
registerCombatAutomation();

const ALL_FORMS = Object.values(FORMS).flat();
const formById = new Map(ALL_FORMS.map((form) => [form.id, form]));

/* ------------------------------------------------------------------ */
/* Pendências conhecidas: ficha x catálogo                             */
/* ------------------------------------------------------------------ */
//
// A ficha da Respiração (plans/docs-sistema/03 - Respirações) vence o catálogo. O que ainda diverge fica
// listado aqui, por nome, e o teste cobra a lista nos DOIS sentidos: divergência nova fora da lista falha,
// e item corrigido no catálogo que continua na lista também falha. Corrigiu a Forma? Apague a linha dela.
//
// Motivo = campo + situação + níveis (nenhum número = a Forma toda):
//   !  o catálogo contradiz a ficha            ?  o catálogo está vazio e a ficha traz o valor
//   +  o catálogo só tem parte do que a ficha diz   ~  o leitor não conseguiu extrair o valor da ficha
// Os valores dos dois lados estão em plans/matriz-respiracoes-ficha-x-catalogo.md.
// Limite: o motivo diz ONDE diverge, não quanto. Trocar um valor já pendente por outro valor errado não muda a
// linha; ela só some quando o catálogo ficar igual à ficha.
const PENDING = {
    agua_02: 'status?',
    agua_03: 'dano!34',
    agua_08: 'status?',
    agua_10: 'acao! dano!234 status?',
    aranha_01: 'tipo! status?',
    aranha_02: 'acao?',
    aranha_03: 'acao?',
    aranha_04: 'acao? dano!234 tipo? status?',
    aranha_05: 'acao?',
    aranha_06: 'acao! custo+24 tipo!',
    areia_01: 'acao? status?',
    areia_02: 'acao? dano!234 tipo?',
    areia_03: 'acao? dano!234',
    areia_04: 'acao? status?',
    areia_05: 'acao?',
    areia_06: 'acao?',
    areia_08: 'acao?',
    areia_09: 'acao? status?',
    besta_01: 'acao?',
    besta_02: 'acao? status?',
    besta_03: 'acao?',
    besta_04: 'acao!',
    besta_05: 'acao? dano!234',
    besta_06: 'acao?',
    besta_07: 'acao?',
    besta_08: 'status?',
    besta_09: 'acao! custo+1234',
    besta_10: 'acao! dano!234',
    cerejeira_01: 'acao?',
    cerejeira_02: 'acao?',
    cerejeira_03: 'acao? dano+2 dano!34 tipo!',
    cerejeira_04: 'acao!',
    cerejeira_05: 'dano!234',
    cerejeira_06: 'acao? dano!1234',
    cerejeira_07: 'acao? dano!234',
    chamas_01: 'dano+1234 tipo?',
    chamas_02: 'dano!3',
    chamas_06: 'dano!4',
    chamas_09: 'dano+4 tipo?',
    grama_01: 'status?',
    grama_02: 'acao?',
    grama_04: 'acao? status?',
    grama_05: 'status?',
    grama_06: 'acao? dano!234',
    grama_07: 'acao! dano!34',
    grama_08: 'acao? custo+1234 tipo!',
    lua_01: 'dano!4',
    lua_02: 'acao!',
    lua_03: 'acao? dano!234 tipo?',
    lua_04: 'acao!',
    lua_05: 'acao? dano!1234 tipo?',
    lua_06: 'acao? dano!34 tipo! status?',
    lua_07: 'acao? dano?1234 tipo? status?',
    lua_08: 'acao?',
    lua_09: 'acao? dano!4',
    lua_10: 'acao? dano?34 tipo?',
    lua_12: 'status?',
    lua_13: 'dano+4 tipo?',
    lua_14: 'acao? dano!4 tipo? status?',
    lua_15: 'acao~ tipo?',
    lua_16: 'acao? dano+34',
    luz_01: 'acao? status?',
    luz_02: 'acao? status?',
    luz_05: 'acao?',
    luz_06: 'acao? dano!34',
    luz_07: 'acao?',
    luz_08: 'acao?',
    luz_09: 'acao?',
    madeira_01: 'acao? dano!1234',
    madeira_02: 'acao?',
    madeira_04: 'acao? dano!1234',
    madeira_05: 'acao? status?',
    madeira_06: 'acao! dano!34 status?',
    madeira_07: 'acao?',
    neve_04: 'dano?34 tipo?',
    nevoa_01: 'acao?',
    nevoa_02: 'acao? dano!124 tipo?',
    nevoa_03: 'dano!34',
    nevoa_04: 'acao? dano!124 tipo? status?',
    nevoa_05: 'acao! dano?1234 tipo?',
    nevoa_06: 'acao? dano?1234 tipo?',
    nevoa_07: 'acao? status?',
    nevoa_08: 'acao?',
    pedra_01: 'tipo?',
    pedra_03: 'dano?1 tipo?',
    pedra_05: 'dano?4 tipo?',
    raposa_02: 'acao? status?',
    raposa_03: 'acao? dano!1234 tipo?',
    raposa_04: 'status?',
    raposa_05: 'acao! status?',
    raposa_06: 'acao? status?',
    raposa_08: 'dano!34 status?',
    raposa_09: 'acao? custo+34 dano?34 tipo? status?',
    raposa_10: 'acao?',
    serpente_01: 'acao! dano!234 tipo?',
    serpente_02: 'acao? dano!234 tipo? status?',
    serpente_03: 'acao? dano?1234 tipo? status?',
    serpente_05: 'acao!',
    serpente_06: 'custo+1234 dano!1234 tipo? status?',
    flores_01: 'acao! dano+1234 status?',
    flores_03: 'acao! dano!234 tipo?',
    flores_04: 'acao! custo+1234 tipo? status?',
    flores_05: 'acao? status?',
    flores_08: 'acao! dano!1234 status?',
    sombras_01: 'acao?',
    sombras_02: 'acao? dano!1234 tipo?',
    sombras_03: 'acao? dano?1234 tipo?',
    sombras_04: 'acao? status?',
    sombras_05: 'acao? dano!1234 tipo?',
    sombras_06: 'acao?',
    sombras_07: 'acao? dano!234 tipo? status?',
    sombras_08: 'dano!1234 tipo?',
    corvo_01: 'dano!1234',
    corvo_02: 'status?',
    corvo_04: 'acao?',
    corvo_05: 'acao? dano!1234',
    corvo_06: 'acao? status?',
    corvo_07: 'dano!1234',
    corvo_08: 'acao!',
    corvo_09: 'acao? custo+234 dano!34 tipo?',
    cristal_01: 'acao? dano!1234',
    cristal_02: 'acao? dano!1234',
    cristal_03: 'acao?',
    cristal_04: 'acao? dano?34 tipo? status?',
    cristal_05: 'acao! dano!134 tipo! status?',
    cristal_06: 'acao? dano?34 tipo? status?',
    dragao_01: 'acao! dano!34',
    dragao_02: 'acao!',
    dragao_03: 'acao?',
    dragao_04: 'acao! dano!1234 tipo?',
    dragao_05: 'acao? status?',
    dragao_06: 'dano!234 tipo? status?',
    dragao_07: 'acao? tipo?',
    dragao_08: 'acao! dano!34 tipo! status?',
    eclipse_01: 'acao! dano!1234 status?',
    eclipse_02: 'acao? dano!1234 tipo!',
    eclipse_03: 'dano?234 tipo?',
    eclipse_04: 'acao? dano?1234 tipo?',
    eclipse_05: 'acao? dano?4 tipo?',
    lobo_04: 'acao? dano!234',
    magma_03: 'tipo?',
    magma_05: 'tipo?',
    magma_06: 'dano?34 tipo?',
    magma_07: 'tipo?',
    magma_08: 'dano?234',
    metal_02: 'tipo?',
    metal_04: 'status?',
    metal_05: 'custo+1234',
    metal_07: 'dano+34',
    metal_09: 'dano+34',
    sangue_02: 'tipo?',
    sangue_05: 'acao! dano?1234 status?',
    sangue_06: 'tipo?',
    sangue_07: 'tipo?',
    sangue_09: 'dano!4 tipo?',
    sol_01: 'acao? dano+234 status?',
    sol_02: 'acao?',
    sol_03: 'status?',
    sol_05: 'acao~ custo!34 dano+34 status?',
    sol_06: 'acao? status?',
    sol_07: 'acao! tipo?',
    sol_08: 'acao? status?',
    sol_09: 'acao? dano?4',
    sol_10: 'acao?',
    sol_11: 'acao?',
    sol_12: 'acao? status?',
    sol_13: 'acao~ dano?123 tipo! status?',
    som_01: 'acao? dano!1234 tipo! status?',
    som_02: 'acao? tipo?',
    som_03: 'acao? dano!1234',
    som_04: 'acao? dano!1234 tipo? status?',
    som_05: 'acao! dano+1 dano!234 tipo?',
    som_06: 'acao! dano!1234 tipo! status?',
    sonhos_01: 'acao?',
    sonhos_02: 'acao? dano!1234',
    sonhos_03: 'acao? dano?34 tipo? status?',
    sonhos_04: 'acao! custo+1234 dano!234 tipo?',
    sonhos_05: 'acao?',
    sonhos_06: 'acao?',
    sonhos_07: 'acao? dano!234 status?',
    sonhos_08: 'acao? dano!234',
    sonhos_09: 'acao? dano!123 tipo? status?',
    sonhos_10: 'dano!34',
    tempo_01: 'acao! dano!234',
    tempo_02: 'acao? dano!234 status?',
    tempo_03: 'acao?',
    tempo_04: 'acao? dano!1234',
    tempo_05: 'dano!1234',
    tempo_06: 'acao?',
    tempo_07: 'acao?',
    tempo_08: 'acao? custo!34',
    tempo_09: 'acao? dano!1234 status?',
    tempo_11: 'acao?',
    tempo_12: 'acao! status?',
    trovao_01: 'acao? custo+234 dano!1234 tipo! status?',
    trovao_02: 'acao! tipo? status?',
    trovao_03: 'acao? dano!34 tipo? status?',
    trovao_04: 'acao! tipo? status?',
    trovao_05: 'acao? status?',
    trovao_06: 'acao! dano+1234 tipo!',
    trovao_07: 'acao~ dano+34 tipo? status?',
    vagalume_01: 'tipo? status?',
    vagalume_02: 'acao? dano!12',
    vagalume_03: 'acao? dano!234',
    vagalume_04: 'acao? dano!1234',
    vagalume_06: 'acao? dano!4',
    vagalume_07: 'acao? status?',
    vagalume_08: 'acao? dano!4',
    vagalume_09: 'acao?',
    veneno_01: 'acao? dano?1234 tipo? status?',
    veneno_02: 'dano?1234 status?',
    veneno_03: 'dano?1234 tipo? status?',
    veneno_04: 'dano!1234 tipo? status?',
    veneno_05: 'dano?234 status?',
    veneno_06: 'dano?234 tipo? status?',
    veneno_07: 'acao? dano?234 tipo? status?',
    veneno_08: 'acao! dano!234 tipo? status?',
    vento_01: 'tipo! status?',
    vento_02: 'custo!4 dano!4 status?',
    vento_03: 'status?',
    vento_04: 'custo+1234 dano+1234 tipo? status?',
    vento_05: 'acao! custo+123',
    vento_06: 'dano!234 tipo? status?',
    vento_07: 'dano+34 tipo! status?',
    vento_08: 'dano!34 tipo? status?',
    vento_09: 'dano+3 dano!4 tipo?',
    vento_10: 'dano!4 tipo? status?',
    insetos_01: 'tipo?',
    insetos_02: 'acao? custo+3 tipo? status?',
    insetos_03: 'acao! dano!1234 status?',
    insetos_04: 'acao? custo+2 status?',
    insetos_05: 'acao? dano!4 tipo? status?',
};

/** Formas do catálogo que não existem na ficha (trocar ou remover). */
const ONLY_IN_CATALOG = [
    'lua_11',
    'serpente_04',
    'flores_07',
    'amor_01',
    'amor_02',
    'amor_04',
    'amor_05',
    'amor_06',
    'amor_07',
    'amor_08',
    'amor_09',
    'lobo_01',
    'lobo_02',
    'lobo_03',
    'lobo_05',
    'lobo_06',
    'tigre_01',
    'tigre_02',
    'tigre_03',
    'tigre_04',
    'tigre_05',
    'tigre_06',
    'tigre_07',
    'tigre_08',
];

/** Formas da ficha que faltam em Respirações já catalogadas. */
const ONLY_IN_SHEET = {
    lua: ['Clarão do Cerco Lunar'],
    serpente: ['Réptil de Duas Cabeças'],
    flores: ['Fluxo de Hibisco'],
    amor: [
        'Arrepios do Primeiro Amor',
        'Angústia que Envolve o Amor',
        'Chuva de Gatinhos Amorosos',
        'Na Próxima Vida...',
        'Amor Oscilante, Garras Desordenadas',
        'Pata de Gatinha do Amor',
        'Dança da Afeição',
        'Corte do Elo Carmesim',
    ],
    cristal: ['Câmara de Pressão', 'Cristalização Absoluta'],
    dragao: ['A Dança Final dos Dragões'],
    som: ['Sete Batidas Concêntricas', 'Rajada Final do Drop Sonoro'],
    tigre: [
        'Investida do Tigre Branco',
        'Presas Dente-de-Sabre',
        'Domínio Territorial: O Círculo',
        'Rugido do Rei: Onda de Choque',
        'Ocultação na Grama Alta: Espreita',
        'Garra do Tigre Celestial',
        'Mordida na Jugular',
        'Dança do Vento e Trovão',
        'O Grande Cataclismo Zero',
        'Encarnação do Tigre Branco: Deus da Montanha',
    ],
    veneno: ['Cortina da Serpente', 'Ruptura Hemotóxica', 'Domínio da Morte Venenosa'],
};

/** Respirações sem nenhuma Forma no catálogo → quantas Formas a ficha tem. */
const WITHOUT_FORMS = {
    ameixeira: 12,
    nevasca: 15,
    tartaruga: 9,
    tinta: 10,
    tormenta: 8,
    estrelas: 10,
    macaco: 9,
};

/**
 * Níveis oferecidos abaixo do `requiredBreathingLevel` da Forma. Vazio: o catálogo só guarda níveis usáveis, e o
 * requisito é o menor deles (a ficha marca os outros como "Não é possível utilizar").
 */
const OFFERED_BELOW_REQUIREMENT = {};

/* ------------------------------------------------------------------ */
/* Contagens                                                          */
/* ------------------------------------------------------------------ */

test('contrato: 43 Respirações, 36 com Formas, 301 Formas, 7 sem Forma', () => {
    assert.equal(BREATHINGS.length, 43);
    assert.equal(Object.keys(FORMS).length, 36);
    assert.equal(ALL_FORMS.length, 301);
    assert.equal(formById.size, 301, 'id de Forma repetido');
    const known = new Set(BREATHINGS.map((b) => b.key));
    assert.deepEqual(
        Object.keys(FORMS).filter((key) => !known.has(key)),
        [],
        'Formas de Respiração desconhecida'
    );
    assert.deepEqual(
        BREATHINGS.map((b) => b.key)
            .filter((key) => !FORMS[key]?.length)
            .sort(),
        Object.keys(WITHOUT_FORMS).sort()
    );
});

test('contrato: pendências citam Formas que existem e têm motivo legível', (t) => {
    const reason = /^(?:acao|custo|dano|tipo|nivel|status)(?:[!?+~][1-4]*)+$/;
    for (const [id, text] of Object.entries(PENDING)) {
        assert.ok(formById.has(id), `${id} não existe no catálogo: atualize PENDING`);
        for (const part of text.split(' ')) assert.match(part, reason, `${id}: motivo ilegível`);
    }
    for (const id of ONLY_IN_CATALOG) {
        assert.ok(formById.has(id), `${id} saiu do catálogo: remova de ONLY_IN_CATALOG`);
        assert.ok(!(id in PENDING), `${id} está nas duas listas`);
    }
    for (const key of Object.keys(ONLY_IN_SHEET))
        assert.ok(FORMS[key], `${key} não tem Formas no catálogo`);

    // As pendências aparecem em toda execução, com ou sem as fichas na máquina.
    const count = (list) => Object.values(list).flat().length;
    t.diagnostic(
        `PENDÊNCIAS ficha x catálogo: ${count(PENDING)} Formas divergentes, ${ONLY_IN_CATALOG.length} só no catálogo, ` +
            `${count(ONLY_IN_SHEET)} só na ficha, ${count(WITHOUT_FORMS)} Respirações sem Forma`
    );
    for (const [key, forms] of Object.entries(FORMS)) {
        const rows = forms.filter((f) => PENDING[f.id]).map((f) => `${f.id} [${PENDING[f.id]}]`);
        if (rows.length) t.diagnostic(`  ${key}: ${rows.join('; ')}`);
    }
    t.diagnostic(`  só no catálogo: ${ONLY_IN_CATALOG.join(', ')}`);
    for (const [key, names] of Object.entries(ONLY_IN_SHEET))
        t.diagnostic(`  só na ficha, ${key}: ${names.join(', ')}`);
    t.diagnostic(
        `  sem Forma no catálogo: ${Object.entries(WITHOUT_FORMS)
            .map(([key, n]) => `${key} (${n} na ficha)`)
            .join(', ')}`
    );
});

/* ------------------------------------------------------------------ */
/* Leitor das fichas                                                  */
/* ------------------------------------------------------------------ */

const plain = (section, field) =>
    [1, 2, 3, 4].map((n) => section.blocks[0]?.levels[n]?.[field] ?? null);
const diceOf = (section) =>
    plain(section, 'dice').map((dice) =>
        (dice ?? []).map((d) => d.die + (d.attribute ? `+${d.attribute}` : '')).join(' ')
    );

test('leitor: extrai ação, custo, dado e nível de uma Forma no formato das fichas', () => {
    const [section] = parseSheet(
        [
            '## 3ª Forma - Corte de Exemplo',
            '',
            '**Tipo de Manobra:** Ataque',
            '',
            '**Nível 1 -** Indisponível.',
            '',
            '**Nível 2 -** Causa 2d6 + DEX de Dano Cortante. **3 PDR.**',
            '',
            '**Nível 3 -** O dano aumenta para 3d6 + DEX. **4 PDR.**',
            '',
            '**Nível 4 -** Causa 4d6 + DEX e recupera 1d4 PDV. **5 PDR.**',
        ].join('\n')
    );
    assert.equal(section.kind, 'forma');
    assert.equal(section.order, 3);
    assert.deepEqual(section.action.keys, ['ataque']);
    assert.equal(firstLevel(section), 2);
    assert.deepEqual(plain(section, 'cost').slice(1), [3, 4, 5]);
    assert.deepEqual(diceOf(section).slice(1, 3), ['2d6+dex', '3d6+dex']);
    assert.deepEqual(
        section.blocks[0].levels[4].dice.map((d) => d.cls),
        ['dano', 'cura'],
        'cura não é dano'
    );
    assert.equal(damageType('Cortante'), 'cortante');
});

const missingSheets =
    !sheetsAvailable() &&
    `fichas ausentes em ${SHEETS_DIR} (plans/ é ignorada pelo git): comparação não executada`;

test('leitor: valores conferidos à mão nas fichas reais', { skip: missingSheets }, () => {
    const sheets = readSheets(BREATHINGS);
    // [Respiração, ordem, custos, dados], um caso por formato de escrita das fichas.
    const cases = [
        ['agua', 2, [2, 3, 3, 4], ['2d6+int', '3d6+int', '4d6+int', '4d6+int']],
        ['sol', 1, [3, 4, 5, 6], ['2d8+fdv', '3d8+fdv', '4d8+fdv', '5d8+fdv']],
        ['amor', 3, [3, 3, 4, 5], ['2d6+dex', '3d6+dex', '4d6+dex', '5d6+dex']],
        ['macaco', 1, [2, 3, 4, 5], ['2d6', '3d6', '3d8', '4d8']],
        ['vagalume', 2, [3, 4, 4, 5], null],
        ['serpente', 1, [1, 1, 2, 2], ['1d4', '1d6', '2d4', '2d6']],
        ['flores', 7, [2, 3, 4, 5], ['1d6', '1d8', '2d6', '2d8']],
        ['neve', 1, [1, 1, 2, 2], ['2d4', '2d6', '2d8', '2d10']],
        ['insetos', 2, [3, 5, 5, 6], null],
        ['tinta', 1, [3, 5, 7, 11], null],
        ['metal', 1, [2, 3, 3, 3], null],
    ];
    for (const [key, order, costs, dice] of cases) {
        const section = sheets
            .get(key)
            .sections.find((s) => s.kind === 'forma' && s.order === order);
        assert.deepEqual(plain(section, 'cost'), costs, `${key} ${order}ª: custo`);
        if (dice) assert.deepEqual(diceOf(section), dice, `${key} ${order}ª: dado`);
    }
    for (const [key, order, level] of [
        ['chamas', 8, 3],
        ['vento', 6, 2],
        ['grama', 7, 2],
        ['sombras', 7, 2],
    ]) {
        const section = sheets
            .get(key)
            .sections.find((s) => s.kind === 'forma' && s.order === order);
        assert.equal(firstLevel(section), level, `${key} ${order}ª: primeiro nível`);
    }
});

/* ------------------------------------------------------------------ */
/* Ficha x catálogo                                                   */
/* ------------------------------------------------------------------ */

test(
    'ficha x catálogo: toda divergência está em PENDING, e só as que existem',
    { skip: missingSheets },
    () => {
        const sheets = readSheets(BREATHINGS);
        assert.equal(sheets.size, 43, 'uma ficha por Respiração');
        const found = {};
        const onlyCatalog = [];
        const onlySheet = {};
        const withoutForms = {};
        for (const { key } of BREATHINGS) {
            const { sections } = sheets.get(key);
            if (!FORMS[key]) {
                withoutForms[key] = sections.filter((s) => s.kind === 'forma').length;
                continue;
            }
            const { pairs, extra, missing } = matchForms(FORMS[key], sections);
            for (const { form, section } of pairs) {
                const line = pendingLine(compareForm(form, section));
                if (line) found[form.id] = line;
            }
            onlyCatalog.push(...extra.map((f) => f.id));
            if (missing.length) onlySheet[key] = missing.map((s) => s.name);
        }

        const problems = [];
        for (const id of new Set([...Object.keys(found), ...Object.keys(PENDING)])) {
            if (found[id] === PENDING[id]) continue;
            if (!PENDING[id])
                problems.push(
                    `${id}: divergência nova [${found[id]}]; corrija o catálogo pela ficha`
                );
            else if (!found[id])
                problems.push(
                    `${id}: já corrigida; apague a linha de PENDING (era [${PENDING[id]}])`
                );
            else
                problems.push(
                    `${id}: mudou de [${PENDING[id]}] para [${found[id]}]; atualize PENDING`
                );
        }
        assert.deepEqual(problems, []);
        assert.deepEqual(
            onlyCatalog.sort(),
            [...ONLY_IN_CATALOG].sort(),
            'atualize ONLY_IN_CATALOG'
        );
        assert.deepEqual(onlySheet, ONLY_IN_SHEET, 'atualize ONLY_IN_SHEET');
        assert.deepEqual(withoutForms, WITHOUT_FORMS, 'atualize WITHOUT_FORMS');
    }
);

/* ------------------------------------------------------------------ */
/* Níveis e custos: o catálogo guarda só o que a ficha diz usável     */
/* ------------------------------------------------------------------ */

// Cada `levels[]` é um nível usável. Onde a Forma tinha tabela de níveis, o `effect` traz uma linha
// "Nível N: ... · Custo X PDR" no lugar dela. Os valores vêm da ficha; sem ficha casada, da tabela do próprio catálogo.
const levelLineOf = (level) =>
    level.effect.split('\n').find((line) => line.startsWith(`Nível ${level.level}:`)) ?? null;

test('níveis: nenhum effect guarda tabela bruta de níveis', () => {
    const raw = ALL_FORMS.flatMap((form) =>
        form.levels
            .filter((level) => level.effect.includes('| Nível'))
            .map((level) => `${form.id} nível ${level.level}`)
    );
    assert.deepEqual(raw, []);
});

test('níveis: nenhum nível listado diz que está indisponível', () => {
    const bad = ALL_FORMS.flatMap((form) =>
        form.levels
            .filter((level) => /não é possível|não disponível|indisponível/i.test(levelLineOf(level) ?? ''))
            .map((level) => `${form.id} nível ${level.level}`)
    );
    assert.deepEqual(bad, []);
});

test('níveis: a linha do nível traz o mesmo custo do campo cost', () => {
    const bad = [];
    for (const form of ALL_FORMS)
        for (const level of form.levels) {
            const line = levelLineOf(level);
            if (!line) continue;
            const cost = line.match(/· Custo (\d+) PDR$/);
            if (!cost || Number(cost[1]) !== level.cost)
                bad.push(`${form.id} nível ${level.level}: "${line.slice(-30)}"`);
        }
    assert.deepEqual(bad, []);
});

test('níveis: requiredBreathingLevel é o menor nível listado', () => {
    const bad = ALL_FORMS.filter(
        (form) =>
            form.levels.length &&
            form.requiredBreathingLevel !== Math.min(...form.levels.map((level) => level.level))
    ).map((form) => form.id);
    assert.deepEqual(bad, []);
});

test(
    'níveis: custo do catálogo bate com a ficha, ou a divergência está em PENDING',
    { skip: missingSheets },
    () => {
        const sheets = readSheets(BREATHINGS);
        const bad = [];
        let checked = 0;
        for (const { key } of BREATHINGS) {
            if (!FORMS[key]) continue;
            const { pairs } = matchForms(FORMS[key], sheets.get(key).sections);
            for (const { form, section } of pairs) {
                for (const [level, result] of Object.entries(compareForm(form, section).custo)) {
                    checked += 1;
                    if (result.state === 'contradiz' && !PENDING[form.id]?.includes('custo!'))
                        bad.push(`${form.id} nível ${level}: ficha ${result.sheet}`);
                }
            }
        }
        assert.ok(checked > 500, `só ${checked} custos comparados: o leitor não casou as fichas`);
        assert.deepEqual(bad, []);
    }
);

/* ------------------------------------------------------------------ */
/* Execução simulada                                                  */
/* ------------------------------------------------------------------ */

// Um valor diferente por atributo: trocar um pelo outro muda o resultado.
const ATTRIBUTES = { for: 1, dex: 2, vit: 3, int: 4, sab: 5, car: 6, fdv: 7 };

/** Máximo de uma fórmula, calculado sem o motor: `NdM` vale N×M; `@atr` e `ATR` valem o atributo. */
function maximum(formula) {
    const text = String(formula)
        .replace(/×/g, '*')
        .replace(/@?\b(for|dex|vit|int|sab|car|fdv)\b/gi, (_, key) => ATTRIBUTES[key.toLowerCase()])
        .replace(/(\d+)d(\d+)/g, '($1*$2)');
    assert.match(text, /^[\d\s()+*/-]+$/, `fórmula com termo desconhecido: ${formula}`);
    return Function(`return (${text})`)();
}

test('motor: toda Forma resolve em cada nível de Respiração de 1 a 4', () => {
    const reached = new Set();
    const below = {};
    for (const key of Object.keys(FORMS)) {
        for (let breathingLevel = 1; breathingLevel <= 4; breathingLevel++) {
            const forms = formsFor(key, breathingLevel);
            assert.equal(forms.length, FORMS[key].length, `${key}: Forma sumiu da lista`);
            for (const form of forms) {
                const label = `${form.id}, Respiração ${breathingLevel}`;
                const allowed = form.requiredBreathingLevel <= breathingLevel;
                assert.equal(
                    form.unlocked,
                    allowed && form.levels.some((l) => l.level <= breathingLevel),
                    label
                );
                if (!form.passive)
                    assert.ok(
                        actionsToSpend(form.action, {}) !== null,
                        `${label}: ação impossível com o turno livre`
                    );
                for (const level of form.available) {
                    const n = level.level ?? level;
                    const entry = formLevel(form, n, breathingLevel);
                    assert.ok(entry, `${label}: nível ${n} oferecido e não resolvido`);
                    assert.ok(n <= breathingLevel, `${label}: nível ${n} acima da Respiração`);
                    assert.ok(
                        Number.isFinite(entry.cost) && entry.cost >= 0,
                        `${label}: custo ${entry.cost}`
                    );
                    // Um componente de ferida com dado próprio sai da fórmula principal e é rolado à parte.
                    const first = entry.damage.split('|')[0].trim(); // alternativas: o jogador escolhe uma
                    const { formula, woundFormula } = formDamage(
                        { ...entry, damage: first },
                        ATTRIBUTES
                    );
                    const total = maximum(formula || '0') + maximum(woundFormula || '0');
                    if (entry.damage)
                        assert.equal(
                            total,
                            maximum(first),
                            `${label}: "${entry.damage}" virou "${formula}"`
                        );
                    else assert.equal(formula, '', `${label}: dano sem dado no catálogo`);
                    if (n < form.requiredBreathingLevel) (below[form.id] ??= new Set()).add(n);
                    reached.add(`${form.id}.${n}`);
                }
            }
        }
    }
    assert.equal(
        reached.size,
        ALL_FORMS.reduce((sum, f) => sum + f.levels.length, 0),
        'há nível do catálogo que ninguém alcança'
    );
    assert.deepEqual(
        Object.fromEntries(Object.entries(below).map(([id, levels]) => [id, [...levels].sort()])),
        OFFERED_BELOW_REQUIREMENT,
        'atualize OFFERED_BELOW_REQUIREMENT'
    );
});

test('execução simulada: usar cada Forma em cada nível gasta PDR e ação, posta o cartão e rola o dano', async () => {
    let used = 0;
    for (const key of Object.keys(FORMS)) {
        for (const form of formsFor(key, 4)) {
            for (const entry of form.levels) {
                const { level, cost } = entry;
                // Dano com alternativas ("... | ..."): o teste escolhe a primeira.
                const damage = entry.damage.split('|')[0].trim();
                const label = `${form.id} nível ${level}`;
                reset();
                if (entry.damage.includes('|')) answerDialogs(damage);
                // Forma que rola acerto: a 1ª rolagem é o acerto; o dano sai depois, pelo botão do cartão.
                const hitFirst = Boolean(damage) && form.id !== 'veneno_04' && formHitRule(form, entry).rollsHit;
                if (hitFirst) nextRolls({ total: 15 }, { total: 10 }, { total: 5 });
                else nextRolls({ total: 10 }, { total: 5 });
                setTargets(makeActor({ name: 'Alvo de treino' }));
                const actor = makeActor({
                    name: 'Slayer',
                    system: {
                        resources: { pdr: { value: 99, max: 99 } },
                        derived: { breathingLevel: 4, breathing: { key }, attributes: ATTRIBUTES },
                    },
                });
                await useForm(actor, form, level);
                assert.deepEqual(log.errors, [], label);
                if (hitFirst && !form.passive) {
                    assert.equal(log.rolls.length, 1, `${label}: antes do botão só rola o acerto`);
                    assert.match(log.rolls[0], /^1d20 \+ /, label);
                    log.rolls.length = 0;
                    await clickCard('[data-nas-form-damage]', lastChatButtonDataset('data-nas-form-damage'));
                }
                if (form.passive) {
                    assert.equal(log.cards.length, 0, `${label}: passiva não se usa`);
                    continue;
                }
                used++;
                assert.deepEqual(log.warns, [], label);
                assert.ok(
                    log.cards[0]?.replaceAll('&#39;', "'").includes(form.name),
                    `${label}: sem cartão`
                );
                assert.equal(actor.system.resources.pdr.value, 99 - cost, `${label}: PDR`);
                const spent = Object.keys(actor.system.actions).filter(
                    (k) => actor.system.actions[k] === true
                );
                assert.deepEqual(
                    spent.sort(),
                    [...actionsToSpend(form.action, {})].sort(),
                    `${label}: ação`
                );
                // Bomba de Gás (veneno_04) só rola depois de confirmar o acerto, pelo botão do cartão.
                if (!damage || form.id === 'veneno_04') {
                    assert.deepEqual(log.rolls, [], `${label}: rolou dano que o catálogo não tem`);
                    continue;
                }
                const rolled = log.rolls.reduce((sum, formula) => sum + maximum(formula), 0);
                assert.equal(
                    rolled,
                    maximum(damage),
                    `${label}: rolou "${log.rolls.join(' | ')}", catálogo diz "${damage}"`
                );
                assert.equal(
                    log.rolls.length,
                    formDamage({ ...entry, damage }, ATTRIBUTES).woundFormula ? 2 : 1,
                    `${label}: rolagens`
                );
            }
        }
    }
    assert.ok(used > 1000, `só ${used} usos simulados`);
});
