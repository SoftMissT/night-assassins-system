/**
 * Testes de VIT dos tipos de dano com status (plans/docs-sistema/06 - Status e Condições/Tipos de Dano.md, seções
 * 4 "Extensões" e 2 "Sonoro"). Puro: não lê Foundry. A CD vem sempre da fonte (texto da Forma ou CD gravada no card);
 * sem CD não há teste e não há status (Tipos de Dano:87: a ausência de CD não autoriza inventar uma).
 */
/** Tipos com teste de VIT contra a CD da fonte e o status da falha (Tipos de Dano:95-116). `manual`: a fonte não diz qual. */
export const VIT_STATUS_TYPES = Object.freeze({
    fogo: Object.freeze({
        label: 'Fogo',
        status: 'em_chamas',
    }),
    congelante: Object.freeze({
        label: 'Congelante',
        status: 'hipotermia',
    }),
    colapso: Object.freeze({
        label: 'Colapso',
        status: 'colapso',
    }),
    // Elétrico: a falha tira a Reação até o início do próximo turno do alvo (Tipos de Dano:99).
    eletrico: Object.freeze({
        label: 'Elétrico',
        status: 'sem_reacao',
    }),
    // Venenoso: a fonte indica se é Sangramento, Hemorragia ou Envenenamento (Tipos de Dano:116). Sem escolha automática.
    venenoso: Object.freeze({
        label: 'Venenoso',
        status: null,
        manual: 'aplicar o Sangramento, Hemorragia ou Envenenamento que a fonte indica',
    }),
    // Impacto: a falha deixa o atacante escolher Atordoamento ou Derrubado (Tipos de Dano:105).
    impacto: Object.freeze({
        label: 'Impacto',
        choice: Object.freeze(['atordoado', 'derrubado']),
    }),
});
/**
 * Mental: sem teste de VIT na fonte. Limiar `INT × 3` do alvo: a fonte o chama de "limiar proposto" (Tipos de Dano.md
 * linha 108). Regra mínima aceita pelo operador em 2026-12-28; a homologação continua em aberto na fonte. O atacante escolhe.
 * A mesma linha 108 diz que Mental não afeta seres sem mente consciente: vai como aviso no card, a mesa decide.
 */
export const MENTAL = Object.freeze({
    label: 'Mental',
    limiarPor: 3,
    aviso: 'Não afeta seres sem mente consciente.',
    choice: Object.freeze(['atordoado', 'confuso']),
});
/**
 * Metal (Tipos de Dano.md linha 99 e decisão do operador, 2026-12-28): o alvo que tem algum Item equipado com
 * `metal === true` (armadura ou arma) faz o teste de VIT do Elétrico com Desvantagem. Lê os Itens como estão no ator.
 */
export const temMetalEquipado = (itens) =>
    Array.from(itens ?? []).some(
        (item) => item?.system?.equipped === true && item?.system?.metal === true
    );
/** Atributos que a fonte soma à CD ("CD 10 + CAR"). Mesmos nomes de `derived.attributes`. */
const CD_ATTR = '(?:FOR|DEX|INT|SAB|CAR|VIT|FDV)';
const CD_ATTR_CHAIN = `((?:\\s*\\+\\s*${CD_ATTR}\\b)*)`;
/**
 * Dificuldade de VIT escrita na fonte, com o que ela soma. Aceita "teste de VIT CD 12", "VIT (CD 14)", "CD 12 de VIT" e
 * "CD 12 + CAR". Devolve { base, attrs, ambigua, dono } ou null. `ambigua` marca "CD 10 + DEX ou INT": a fonte não
 * escolhe, então não se chuta o atributo. `dono` é 'oni' quando a fonte diz "do Oni" (o alvo), senão 'praticante'.
 */
export function cdVitSpecFromText(text) {
    const t = String(text ?? '').replace(/\*\*/g, '');
    const m =
        t.match(
            new RegExp(`\\bVIT\\b[^.\\n|]{0,40}?\\bCD\\s*(\\d{1,2})\\b${CD_ATTR_CHAIN}`, 'i')
        ) ??
        t.match(
            new RegExp(`\\bCD\\s*(\\d{1,2})\\b${CD_ATTR_CHAIN}(?=[^.\\n|]{0,30}?\\bVIT\\b)`, 'i')
        ) ??
        // "C.D. do Teste de VIT: 10 + CAR" (Respiração do Vento e outras): o número vem depois de "VIT:".
        t.match(
            new RegExp(
                `\\bCD\\s+do\\s+Teste\\s+de\\s+VIT\\s*:\\s*(\\d{1,2})\\b${CD_ATTR_CHAIN}`,
                'i'
            )
        );
    if (!m) return null;
    const attrs = [...m[2].matchAll(new RegExp(CD_ATTR, 'gi'))].map((x) => x[0].toLowerCase());
    const depois = t.slice(m.index + m[0].length, m.index + m[0].length + 24);
    // "CD 10 + DEX ou INT": a fonte dá duas opções para o mesmo termo. Decisão do operador (2026-12-28): o MAIOR dos dois.
    const alt = /^\s*ou\s+(FOR|DEX|INT|SAB|CAR|VIT|FDV)\b/i.exec(depois);
    return {
        base: Number(m[1]),
        attrs,
        alternativa: alt ? alt[1].toLowerCase() : null,
        ambigua: false,
        dono: /^\s*do\s+Oni\b/i.test(depois) ? 'oni' : 'praticante',
    };
}
/**
 * CD de VIT da Forma. Sem atributo na fonte, é o número. Com atributo, soma o do causador (o praticante, ou o Oni quando
 * a Forma é dele: "do Oni" na fonte é o causador). Com alternativa ("DEX ou INT"), soma o maior dos dois. Devolve null
 * só quando o causador não tem o atributo. Nunca devolve só a base quando a fonte soma algo (CD truncada, 2026-12-28).
 */
export function cdVitFromText(text, causer = null) {
    const spec = cdVitSpecFromText(text);
    if (!spec) return null;
    if (!spec.attrs.length && !spec.alternativa) return spec.base;
    // "CD 10 ou INT" sem termo antes não aparece na fonte: sem conta fechada, não se chuta.
    if (spec.alternativa && !spec.attrs.length) return null;
    const attrs = causer?.system?.derived?.attributes;
    if (!attrs) return null;
    const valor = (a) => Math.trunc(Number(attrs[a])) || 0;
    const soma = spec.attrs.reduce((s, a) => s + valor(a), 0);
    const escolha = spec.alternativa
        ? Math.max(
              valor(spec.attrs[spec.attrs.length - 1] ?? spec.alternativa),
              valor(spec.alternativa)
          )
        : 0;
    // Com alternativa, o último termo da cadeia é um dos dois candidatos (não se soma aos dois).
    const fixa = spec.alternativa
        ? soma - valor(spec.attrs[spec.attrs.length - 1] ?? spec.alternativa)
        : soma;
    return spec.base + fixa + escolha;
}
/**
 * Testes a fazer quando um golpe acerta. `tick` (dano contínuo no início do turno) não rola teste: Tipos de Dano
 * descreve o teste no acerto. Devolve uma lista de passos: { tipo, kind: 'vit'|'choice'|'limiar'|'manual', ... }.
 */
export function damageTestPlan(
    types,
    { amount = 0, cd = null, intAlvo = 0, tick = false, metal = false } = {}
) {
    if (tick || !(Number(amount) > 0)) return [];
    const plan = [];
    const seen = new Set();
    for (const tipo of types ?? []) {
        if (seen.has(tipo)) continue;
        seen.add(tipo);
        if (tipo === 'mental') {
            const limiar = Math.max(0, Math.trunc(Number(intAlvo) || 0)) * MENTAL.limiarPor;
            if (Number(amount) > limiar)
                plan.push({
                    tipo,
                    kind: 'limiar',
                    label: MENTAL.label,
                    limiar,
                    choice: MENTAL.choice,
                    aviso: MENTAL.aviso,
                });
            continue;
        }
        const def = VIT_STATUS_TYPES[tipo];
        if (!def) continue;
        if (def.choice)
            plan.push({
                tipo,
                kind: 'choice',
                label: def.label,
                cd,
                choice: def.choice,
            });
        else
            plan.push({
                tipo,
                kind: 'vit',
                label: def.label,
                cd: Number.isInteger(cd) && cd > 0 ? cd : null,
                status: def.status,
                manual: def.manual ?? '',
                // Elétrico (Tipos de Dano:99): quem usa armadura ou arma de metal faz o teste com Desvantagem.
                // A chave só existe quando vale: o plano dos outros tipos fica como era.
                ...(tipo === 'eletrico' && metal === true
                    ? {
                          desvantagem: true,
                      }
                    : {}),
            });
    }
    return plan;
}
/**
 * Sonoro (Tipos de Dano:67-68): VIT contra CD = 10 + DEX + FDV do causador. Sucesso: metade do dano sonoro. Devolve
 * os componentes com a parte Sonoro reduzida à metade (arredondada para baixo) quando `success` é true.
 */
export function halveSonoro(components, success) {
    if (!success) return components;
    return components.map((c) =>
        c.types?.includes('sonoro')
            ? {
                  ...c,
                  amount: Math.floor((Number(c.amount) || 0) / 2),
              }
            : c
    );
}
/** CD do Sonoro (10 + DEX + FDV do causador), ou null se o causador não tem os valores. */
export const sonoroCd = (dex, fdv) =>
    10 + Math.trunc(Number(dex) || 0) + Math.trunc(Number(fdv) || 0);
