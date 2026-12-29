/**
 * Relatório antes/depois da regra de acerto das Formas (texto da Forma, não o catálogo).
 * Uso: node tools/form-hit-report.mjs  (imprime em stdout; não grava arquivo nem altera breathings.json).
 *
 * "Antes" é a regra congelada em tests/helpers/form-hit-baseline.mjs. "Depois" é formHitDetail do módulo.
 * Entradas = níveis de cada Forma. Só entram níveis com dano (os demais não rolam nada).
 */
import { FORMS, formHitDetail, formHitTextDetail, formManobra } from '../module/core/breathing.mjs';
import { formHitRuleBaseline, formManobraBase } from '../tests/helpers/form-hit-baseline.mjs';
const clip = (t, n = 150) => {
    const s = String(t ?? '')
        .replace(/\s+/g, ' ')
        .trim();
    return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
};
const pad = (s, n) => String(s).padEnd(n);
// Motivo para a contagem: campo de dano suspeito (quando a leitura não decide) ou o motivo da decisão.
const motivo = (r) => r.campo ?? r.reason;
const tag = (r) => `${r.rollsHit ? 'ACERTO' : 'sem acerto'}${r.ambiguous ? ' (ambíguo)' : ''}`;
const linhas = [];
const out = (s = '') => linhas.push(s);
const entradas = [];
for (const list of Object.values(FORMS)) {
    for (const form of list) {
        for (const lv of form.levels ?? []) {
            if (!lv.damage) continue;
            const antes = formHitRuleBaseline(form, lv);
            const depois = formHitDetail(form, lv);
            const grupo = /^Ataque/i.test(formManobraBase(form, lv) ?? '') ? 'Ataque' : 'demais';
            entradas.push({
                id: form.id,
                nivel: lv.level,
                nome: form.name,
                grupo,
                antes,
                depois,
                manobra: formManobra(form, lv),
            });
        }
    }
}
entradas.sort((a, b) => a.id.localeCompare(b.id) || a.nivel - b.nivel);
const cont = (fn) => entradas.filter(fn).length;
out('=== Totais (níveis com dano) ===');
out(`Níveis com dano: ${entradas.length}`);
out(
    `Tipo Ataque: ${cont((e) => e.grupo === 'Ataque')} (com acerto antes: ${cont((e) => e.grupo === 'Ataque' && e.antes.rollsHit)})`
);
out(
    `Demais: ${cont((e) => e.grupo === 'demais')} (com acerto antes: ${cont((e) => e.grupo === 'demais' && e.antes.rollsHit)})`
);
out(
    `Com acerto: antes ${cont((e) => e.antes.rollsHit)} | depois ${cont((e) => e.depois.rollsHit)}`
);
out(
    `Ambíguos: antes ${cont((e) => e.antes.ambiguous)} | depois ${cont((e) => e.depois.ambiguous)}`
);
out('');
const porMotivo = (campo) => {
    const m = new Map();
    for (const e of entradas) {
        const k = motivo(e[campo]);
        m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
out('=== Contagem por motivo: antes x depois ===');
const antesM = porMotivo('antes');
const depoisM = porMotivo('depois');
out(`${pad('ANTES (motivo)', 46)} n     | DEPOIS (motivo)`);
const linhasM = Math.max(antesM.length, depoisM.length);
for (let i = 0; i < linhasM; i++) {
    const a = antesM[i];
    const d = depoisM[i];
    out(
        `${pad(a ? `${a[0]}` : '', 46)} ${pad(a ? a[1] : '', 5)} | ${d ? `${d[0]} (${d[1]})` : ''}`
    );
}
out('');
const mudouComportamento = entradas.filter((e) => e.antes.rollsHit !== e.depois.rollsHit);
out(`=== Mudou de comportamento (acerto <-> sem acerto): ${mudouComportamento.length} ===`);
for (const e of mudouComportamento) {
    out(`- ${e.id} L${e.nivel} [${e.manobra ?? 'sem tipo'}] ${e.nome}`);
    out(`    antes: ${tag(e.antes)} · ${motivo(e.antes)}`);
    out(`    depois: ${tag(e.depois)} · ${motivo(e.depois)}`);
    out(`    texto: "${clip(e.depois.trecho, 170)}"`);
}
out('');
const soAmbiguidade = entradas.filter(
    (e) => e.antes.rollsHit === e.depois.rollsHit && e.antes.ambiguous !== e.depois.ambiguous
);
out(`=== Só mudou a ambiguidade (mesmo acerto): ${soAmbiguidade.length} ===`);
for (const e of soAmbiguidade) {
    out(
        `- ${e.id} L${e.nivel} [${e.manobra ?? 'sem tipo'}] ${e.nome}: ${tag(e.antes)} -> ${tag(e.depois)} · ${motivo(e.depois)}`
    );
    if (e.depois.trecho) out(`    texto: "${clip(e.depois.trecho, 170)}"`);
}
out('');
// Tipo Ataque: o acerto troca pela leitura do texto só nos níveis aprovados pelo operador (ver tests/form-hit-rule.test.mjs).
const FORMS_BY_ID = new Map(
    Object.values(FORMS)
        .flat()
        .map((f) => [f.id, f])
);
const ataqueAplicado = entradas.filter(
    (e) => e.grupo === 'Ataque' && e.antes.rollsHit !== e.depois.rollsHit
);
out(
    `=== Tipo Ataque com acerto trocado pela leitura do texto (APLICADO, aprovado pelo operador): ${ataqueAplicado.length} ===`
);
for (const e of ataqueAplicado) {
    out(
        `- ${e.id} L${e.nivel} ${e.nome}: antes ${tag(e.antes)} -> depois ${tag(e.depois)} · ${motivo(e.depois)}`
    );
    if (e.depois.trecho) out(`    texto: "${clip(e.depois.trecho, 170)}"`);
}
// Tipo Ataque em que a leitura só difere em ambiguidade ou motivo: não aplicado, a regra anterior fica.
let ataqueSoAmbNaoAplicado = 0;
for (const e of entradas) {
    if (e.grupo !== 'Ataque' || e.antes.rollsHit !== e.depois.rollsHit) continue;
    const form = FORMS_BY_ID.get(e.id);
    const lv = (form.levels ?? []).find((l) => l.level === e.nivel);
    const leitura = formHitTextDetail(form, lv);
    if (leitura && (leitura.ambiguous !== e.antes.ambiguous || leitura.reason !== e.antes.reason))
        ataqueSoAmbNaoAplicado += 1;
}
out(
    `Tipo Ataque só com diferença de ambiguidade ou motivo (NÃO aplicado, regra anterior mantida): ${ataqueSoAmbNaoAplicado}`
);
out(
    'Gatilho: "atingido" solto não condiciona mais o acerto (chamas_06 N3-N4 voltam ao teste de Esquiva da área, CD 16). "atingido" seguido de verbo de teste (vento_10 N4, "o inimigo atingido testa VIT") continua condicionando.'
);
out(
    'Herança explícita: besta_05 N2-N4 leem o texto do N1 (HERANCA_DE_TEXTO em module/core/breathing.mjs), porque só o N1 repete "Alvos que falharem recebem 2d10".'
);
out(
    'Extra do ajuste do gatilho (NÃO pedido, conferir): magma_02 N1-N4 (Especial) viram sem acerto, "alvo defende contra CD": "O alvo deve passar em Esquiva (C.D. 10 + FDV)... Se passar, evita o dano direto". Mesma regra do magma_04.'
);
out('');
const porForma = new Map();
for (const e of entradas) {
    if (!porForma.has(e.id)) porForma.set(e.id, []);
    porForma.get(e.id).push(e);
}
const divergentes = [...porForma.entries()].filter(([, ls]) => {
    const chaves = new Set(
        ls.map((e) => `${e.depois.rollsHit}|${e.depois.ambiguous}|${motivo(e.depois)}`)
    );
    return chaves.size > 1;
});
out(`=== Formas com níveis divergentes (conferir à mão): ${divergentes.length} ===`);
for (const [id, ls] of divergentes) {
    out(
        `- ${id} ${ls[0].nome}: ${ls.map((e) => `L${e.nivel}=${tag(e.depois)} · ${motivo(e.depois)}`).join(' | ')}`
    );
}
process.stdout.write(`${linhas.join('\n')}\n`);
