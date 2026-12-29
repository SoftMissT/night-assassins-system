import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
    abilityUsePlan,
    classAbilityRows,
    giftAbilityRows,
    originAbilityRows,
} from '../module/core/origin-class-abilities.mjs';
import { deathBlock } from '../module/apps/origin-class-use.mjs';
import { hasNorm } from './helpers/norm.mjs';
const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');
test('Origem: Monge nível 1 tem Usar com três opções e custos em PDR; nível 6 é Reação com o Mantra (sem custo)', () => {
    const rows = originAbilityRows('origem_monge', 1);
    const l1 = rows.find((r) => r.level === 1);
    const l6 = rows.find((r) => r.level === 6);
    assert.equal(l1.tag, 'use');
    assert.deepEqual(
        l1.options.map((o) => o.id),
        ['toque', 'purificacao', 'autopreservacao']
    );
    assert.equal(l1.options[0].cost.pdr, 3);
    assert.equal(l1.unlocked, true);
    assert.equal(l6.tag, 'use');
    assert.deepEqual(
        l6.options.map((o) => o.id),
        ['mantra']
    );
    assert.equal(l6.options[0].cost, null);
    assert.equal(l6.unlocked, false);
});
test('Origem: Civilizado é do Mestre e Militar é ação sem custo; nenhum dos dois tem Usar', () => {
    for (const row of originAbilityRows('origem_civilizado', 6))
        assert.equal(row.options.length, 0);
    const militar = originAbilityRows('origem_militar', 1)[0];
    assert.equal(militar.tag, 'action');
    assert.equal(militar.options.length, 0);
});
test('Origem fora do catálogo não gera linhas', () => {
    assert.deepEqual(originAbilityRows('origem_inexistente', 4), []);
});
test('Classe: Kakushi com Amparar (rank C) tem Usar; benefício sem regra mecânica mostra "Ver regra"', () => {
    const rows = classAbilityRows('classe_kakushi', 4);
    const amparar = rows.find((r) => r.key === 'classe:amparar');
    assert.ok(amparar, 'Amparar listado no rank C');
    assert.equal(amparar.tag, 'use');
    assert.equal(amparar.options[0].id, '');
    assert.equal(amparar.options[0].label, 'Usar');
    const dilacerador = classAbilityRows('classe_mb', 4).find(
        (r) => r.key === 'classe:ataque-dilacerador'
    );
    assert.equal(dilacerador.tag, 'attack');
});
test('Uso: Monge toque debita 3 PDR e rola 1d6 + FDV', () => {
    const plan = abilityUsePlan('origem_monge:1', 'toque', {
        pdr: 5,
        fdv: 3,
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.cost, 3);
    assert.equal(plan.roll, '1d6 + 3');
});
test('Uso: sem PDR suficiente não gasta nem rola', () => {
    const plan = abilityUsePlan('origem_monge:1', 'autopreservacao', {
        pdr: 3,
        fdv: 3,
    });
    assert.equal(plan.ok, false);
    assert.match(plan.reason, /faltam PDR \(custo 4\)/);
});
test('Uso: Pulso Ancestral rola 1d20 + FDV contra CD 14, sem custo de PDR', () => {
    const plan = abilityUsePlan('origem_descendente_perdido:1', 'pulso', {
        pdr: 0,
        fdv: 2,
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.roll, '1d20 + 2');
    assert.equal(plan.cost, null);
    assert.equal(plan.testCd, 14);
});
test('Uso: Artista Marcial 6 gasta 2 PDR e mostra o limite por rodada como lembrete', () => {
    const plan = abilityUsePlan('origem_artista_marcial:6', 'portao', {
        pdr: 2,
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.cost, 2);
    assert.match(plan.limit, /Ação Livre/);
});
test('Uso: Amparar posta INT e SAB sem custo e sem rolagem', () => {
    const plan = abilityUsePlan('classe:amparar', '', {
        pdr: 0,
        int: 2,
        sab: 3,
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.roll, null);
    assert.equal(plan.cost, null);
    assert.match(plan.card, /INT 2 ou SAB 3/);
});
test('Uso: chave sem regra ou desconhecida não executa', () => {
    assert.equal(
        abilityUsePlan('origem_artista_marcial:1', '', {
            pdr: 9,
        }).ok,
        false
    );
    assert.equal(abilityUsePlan('classe:nao-existe', '', {}).ok, false);
});
test('ficha Slayer: Pacto mantém cada data-action e a Liberação fica em details com data-keep', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    for (const action of [
        'togglePactoActive',
        'pactoRuptura',
        'pactoWillClash',
        'pactoConcession',
        'pactoFamiliar',
        'pactoAdvanceStage',
        'pactoRecoverPossession',
        'replayUrnaVideo',
        'openPactoCeremony',
    ]) {
        assert.ok(hbs.includes(`data-action="${action}"`), action);
    }
    assert.match(hbs, /<details class="nas-pacto-details" data-keep="pacto-detalhes">/);
    assert.match(hbs, /<div class="nas-pacto-grid">/);
});
test('ficha Slayer: Usar de Origem e Classe liga ao handler; Marcos e textos saem da ficha', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    const mjs = file('module/sheets/slayer-sheet.mjs');
    assert.ok(hbs.includes('data-action="useClassOriginAbility"'));
    assert.match(mjs, /useClassOriginAbility: this\._onUseClassOriginAbility/);
    assert.match(mjs, /static async _onUseClassOriginAbility\(/);
    assert.match(mjs, /details\[data-keep\]/);
    assert.doesNotMatch(hbs, /Descrição da Respiração/);
});
test('retrato: object-position no topo nas duas folhas, sem o 18% antigo', () => {
    const css = file('styles/night-assassins.css');
    const oniCss = file('styles/oni-sheet.css');
    assert.ok(css.includes('object-position: center top;'));
    assert.ok(oniCss.includes('object-position: center top;'));
    assert.equal(css.includes('center 18%'), false);
    assert.equal(oniCss.includes('center 18%'), false);
});
test('diálogos: Descer não herda a altura mínima da ficha; Cancelar é discreto e o principal destaca', () => {
    const css = file('styles/night-assassins.css');
    assert.match(css, /\.nas-sheet\.nas-levelup \{\s*min-width: 0;\s*min-height: 0;/);
    assert.ok(hasNorm(css, 'button:is([data-action="no"], [data-action="cancel"])'));
    assert.ok(hasNorm(css, 'button:is([data-action="yes"], [data-action="confirm"])'));
});
test('chat: o botão "Aplicar dano" fica em uma linha', () => {
    const css = file('styles/night-assassins.css');
    assert.match(
        css,
        /\.nas-chat-buttons button \{\s*flex: 1 1 max-content;\s*white-space: nowrap;/
    );
});
test('Oni: a ficha não tem marcos nem textos completos; eles estão na aba Personagem do Diário J', () => {
    const hbs = file('templates/actor/oni-sheet.hbs');
    const jornal = file('templates/apps/journal-hud/journal-hud.hbs');
    assert.doesNotMatch(hbs, /Marcos da progressão/);
    assert.doesNotMatch(hbs, /nas-texto-fonte/);
    assert.doesNotMatch(hbs, /class="oni-text"/);
    assert.ok(
        hbs.includes('{{origin.passiveName}}') && hbs.includes('{{origin.abilityName}}'),
        'nomes da passiva e da Habilidade 1 ficam'
    );
    assert.ok(
        hbs.includes('data-action="useOriginAbility"') || hbs.includes('useOriginAbility'),
        'Habilidade 1 mantém o Usar'
    );
    assert.ok(
        jornal.includes('{{{origin.passiveHtml}}}') && jornal.includes('{{{origin.abilityHtml}}}')
    );
    assert.ok(jornal.includes('{{#each metamorphosis.sections}}'));
});
test('Classe: Amparar Aprimorado (rank B) substitui o Amparar e mantém o Usar no nível 6, 8, 11 e 12', () => {
    for (const level of [6, 8, 11, 12]) {
        const rows = classAbilityRows('classe_kakushi', level);
        assert.equal(
            rows.some((r) => r.key === 'classe:amparar'),
            false,
            `Amparar some no nível ${level}`
        );
        const aprimorado = rows.find((r) => r.key === 'classe:amparar-aprimorado');
        assert.ok(aprimorado, `Amparar Aprimorado no nível ${level}`);
        assert.equal(aprimorado.tag, 'use');
        assert.equal(aprimorado.options[0].label, 'Usar');
    }
});
test('Uso: Amparar Aprimorado posta 3 + INT ou SAB, sem custo', () => {
    const plan = abilityUsePlan('classe:amparar-aprimorado', '', {
        pdr: 0,
        int: 2,
        sab: 1,
    });
    assert.equal(plan.ok, true);
    assert.match(plan.card, /3 \+ INT 2 ou SAB 1/);
    assert.equal(plan.cost, null);
});
test('Uso: Mantra de Proteção rola 1d6 + FDV sem custo; Técnica do antigo mestre rola 2d6 só como dado', () => {
    const mantra = abilityUsePlan('origem_monge:6', 'mantra', {
        pdr: 0,
        fdv: 3,
    });
    assert.equal(mantra.ok, true);
    assert.equal(mantra.roll, '1d6 + 3');
    assert.equal(mantra.cost, null);
    const tecnica = abilityUsePlan('origem_criado_ex_hashira:6', 'tecnica', {
        pdr: 0,
        fdv: 3,
    });
    assert.equal(tecnica.ok, true);
    assert.equal(tecnica.roll, '2d6');
});
test('Dom: Olfato 6 gasta 1 PDR (Farejar); Tato 12 devolve dano igual à FOR; Ver regra nos demais níveis', () => {
    const olfato = giftAbilityRows('olfato_sobrenatural', 6).find((r) => r.level === 6);
    assert.equal(olfato.tag, 'use');
    assert.equal(olfato.options[0].cost.pdr, 1);
    const farejar = abilityUsePlan('olfato_sobrenatural:6', 'farejar', {
        pdr: 1,
    });
    assert.equal(farejar.ok, true);
    assert.equal(farejar.cost, 1);
    const tato = abilityUsePlan('tato_sensitivo:12', 'devolver', {
        pdr: 2,
        for: 4,
    });
    assert.equal(tato.ok, true);
    assert.match(tato.card, /FOR \(4\)/);
    const semUso = giftAbilityRows('tato_sensitivo', 12).find((r) => r.level === 1);
    assert.equal(semUso.tag, 'source');
    assert.ok(semUso.numbers.length >= 0);
});
test('Guarda de morte: Morto e À Beira da Morte não usam habilidade; sem status, libera', () => {
    assert.match(
        deathBlock({
            statuses: new Set(['morto']),
        }),
        /Morto/
    );
    assert.match(
        deathBlock({
            statuses: new Set(['beira_da_morte']),
        }),
        /À Beira da Morte/
    );
    assert.equal(
        deathBlock({
            statuses: new Set(),
        }),
        ''
    );
});
