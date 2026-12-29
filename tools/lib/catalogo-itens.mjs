/**
 * Preenche o catálogo de Respirações (module/catalogs/breathings.json) a partir dos Itens tipados (src-packs/formas)
 * e do markdown das Formas (plans/docs-sistema). Só converte o que a fonte diz sem perda; o resto vira pendência, com tipo.
 *
 * Regras (funções puras, sem arquivo):
 * - Ação: o Item único da Forma vale quando o markdown confirma (ou não tem seção). Sem Item útil, vale o markdown
 *   da própria Forma (variações). Discordância entre Item e markdown não troca nada: vira pendência "acao".
 *   Catálogo com ação preenchida só muda quando a fonte confirma. Nível com manobra diferente da Forma ganha `action`.
 * - Dano por nível: converte só quando todas as parcelas são dados + atributos + fixo, no alvo ou em área, com `when`
 *   `sempre` ou `acerto`, sem arma, sem gatilho, sem custo variável, com um ataque, e o nível não tem `wound`.
 *   "+ A ou B" sem atributo no Item vira duas opções ("a | b"). Ataque adicional em outro alvo não converte.
 * - Nível sem dano tipado de cura, teste ou utilidade: ganha `kind` (cura, teste, reducao, utilidade). O `damage` do catálogo
 *   fica como está, porque apagá-lo muda o acerto (formHitRule) e isso é decisão do operador.
 * - Dado do catálogo que muda sem o acerto mudar: dados (XdY) e atributos da primeira opção (ver `dadosDoTexto`).
 * - Catálogo sem dano onde o Item tem: preencher muda o acerto, então vira pendência "acerto".
 * - Nível com mecânica "texto" não é tocado: a Respiração ainda não está tipada (pendência "nao-tipado", só informativa).
 *
 * Tipos de pendência: acao, dano, acerto (decisão do operador: muda o acerto), variacao, nao-tipado, outro.
 */
import { catalogIdOfFormItem } from '../../module/core/breathing.mjs';
import { normalizarNome } from './form-sources.mjs';

export const CHAVES_MANOBRA = Object.freeze([
    'passiva',
    'especial',
    'ataque',
    'unica',
    'completa',
    'reacao',
    'movimento',
    'livre',
]);
const MODOS = Object.freeze(['one', 'or', 'and']);
const SCOPES_CONVERSIVEIS = Object.freeze(['alvo', 'area']);
const WHEN_CONVERSIVEIS = Object.freeze(['sempre', 'acerto']);
/** Mecânicas que não causam dano pelo próprio texto: o dano que o catálogo mostra nelas é do tipo utilidade, teste ou cura. */
const MECANICAS_SEM_DANO = Object.freeze(['utilidade', 'recurso', 'status-no-alvo', 'ataque-teste-alvo']);
/** Mecânicas em que o dano do Item não é ataque (buff, recurso, status): não converte para dano do catálogo. */
const MECANICAS_NAO_ATAQUE = Object.freeze(['utilidade', 'recurso', 'status-no-alvo']);
const ATRIBUTOS = 'FOR|DEX|VIT|INT|SAB|CAR|FDV|PER';
/** Ataque adicional em outro alvo ou com rolagem própria: soma com o dano principal seria errado. */
const ATAQUE_SEPARADO_RE = /ataque adicional|ataque complementar|um alvo recebe/i;

/** Chaves do Item (com acento, "Única") para as chaves do catálogo ("unica"). Null se alguma não existe. */
export function chavesDaManobra(keys) {
    const saida = [];
    for (const k of keys ?? []) {
        const chave = normalizarNome(k);
        if (!CHAVES_MANOBRA.includes(chave)) return null;
        saida.push(chave);
    }
    return saida;
}

/** `action` do catálogo a partir do `maneuver` do Item, ou null quando a manobra não é reconhecida. */
export function acaoDoManeuver(maneuver) {
    if (!maneuver || !Array.isArray(maneuver.keys) || !maneuver.keys.length) return null;
    const keys = chavesDaManobra(maneuver.keys);
    if (!keys || !MODOS.includes(maneuver.mode)) return null;
    return { label: String(maneuver.label ?? ''), mode: maneuver.mode, keys };
}

/** Mesma manobra: mesmo modo e mesmo conjunto de chaves (a ordem não importa). */
export const mesmaAcao = (a, b) =>
    Boolean(a && b) &&
    a.mode === b.mode &&
    JSON.stringify([...a.keys].sort()) === JSON.stringify([...b.keys].sort());

/** Atributo do Item ("FDV") para a referência do catálogo ("@fdv"). Atributo repetido vira "2 * @dex". */
function termoDeAtributos(attrs) {
    const contagem = new Map();
    for (const a of attrs ?? []) contagem.set(a, (contagem.get(a) ?? 0) + 1);
    return [...contagem].map(([a, n]) => (n > 1 ? `${n} * @${a.toLowerCase()}` : `@${a.toLowerCase()}`));
}

/** A parcela pode virar texto de dano do catálogo sem perder nada (ver o cabeçalho). */
export function parcelaConversivel(d, { ataques = 1 } = {}) {
    if (!d || d.weapon != null) return false;
    if (d.perUnit || d.trigger || d.afterMultiplier || d.perTarget || d.maxOnCrit) return false;
    if (d.breathingLevel != null) return false;
    if (!WHEN_CONVERSIVEIS.includes(d.when) || !SCOPES_CONVERSIVEIS.includes(d.scope)) return false;
    if (!d.dice && !d.flat && !(d.attrs ?? []).length) return false;
    return ataques === 1;
}

/** Atributos alternativos da fonte ("Causa 3d10 + CAR ou SAB"): os dois, ou null. */
export function atributosAlternativos(nota) {
    const m = String(nota ?? '').match(new RegExp(`\\+\\s*(${ATRIBUTOS})\\s+ou\\s+(${ATRIBUTOS})\\b`, 'i'));
    return m ? [m[1].toLowerCase(), m[2].toLowerCase()] : null;
}

/**
 * Texto de dano do catálogo ("2d6 + @fdv") para as parcelas do nível, ou null quando alguma parcela não converte.
 * Dado e fixo somam; atributo repetido vira multiplicador; "+ A ou B" sem atributo no Item vira duas opções ("a | b").
 * Mecânica de utilidade, recurso ou status não é ataque: não converte.
 */
export function textoDoDano(damage, { ataques = 1, custoVariavel = false, mecanica = '', nota = '' } = {}) {
    if (custoVariavel || !Array.isArray(damage) || !damage.length) return null;
    if (MECANICAS_NAO_ATAQUE.includes(mecanica)) return null;
    if (ATAQUE_SEPARADO_RE.test(String(nota))) return null;
    if (!damage.every((d) => parcelaConversivel(d, { ataques }))) return null;
    const base = [];
    for (const d of damage) {
        if (d.dice) base.push(String(d.dice).toLowerCase());
        if (d.flat) base.push(String(d.flat));
    }
    const comAtributos = damage.some((d) => (d.attrs ?? []).length);
    const alternativos = comAtributos ? null : atributosAlternativos(nota);
    if (alternativos) return alternativos.map((a) => [...base, `@${a}`].join(' + ')).join(' | ');
    const termos = [...base];
    for (const d of damage) termos.push(...termoDeAtributos(d.attrs));
    return termos.join(' + ');
}

/** Dados (XdY) da primeira opção de um texto de dano do catálogo ("3d10 + @car | 3d10 + @sab" → "3d10"), ordenados. */
export const dadosDoTexto = (texto) =>
    (String(texto ?? '').split('|')[0].match(/\d+d\d+/gi) ?? [])
        .map((d) => d.toLowerCase())
        .sort()
        .join(',');

/** Assinatura de um texto de dano: dados, referências de atributo e números, ordenados. Ignora espaço e caixa. */
export const assinaturaDano = (texto) =>
    (String(texto ?? '').toLowerCase().replace(/\s+/g, '').match(/\d+d\d+|@[a-z]+|\d+/g) ?? [])
        .sort()
        .join(',');

/** Dados (XdY) das parcelas do Item, ordenados. */
export const dadosDasParcelas = (damage) =>
    (damage ?? [])
        .filter((d) => d.dice)
        .map((d) => String(d.dice).toLowerCase())
        .sort()
        .join(',');

/** `kind` do nível sem dano tipado: teste (rolagem contra CD), cura (PDV ganho), reducao (RD) ou utilidade. */
export function tipoSemDano(il) {
    // Cura antes de teste: "Recupera 1d4 PDV" pode vir com um teste de apoio (dragão de cura), e o que o jogador recebe é a cura.
    const ganhaPdv =
        (il.resource ?? []).some((r) => /PDV/i.test(String(r.name ?? '')) && Number(r.gain) > 0) ||
        /\b(recupera\w*|cura\w*)\b[^.;]*\b(PDV|VIT)\b/i.test(String(il.note ?? ''));
    if (ganhaPdv) return 'cura';
    if (il.test || il.mechanic === 'ataque-teste-alvo') return 'teste';
    if ((il.buff ?? []).some((b) => /\b(rd|reducao|redução|reduz)\b/i.test(`${b.stat} ${b.condition ?? ''}`)))
        return 'reducao';
    return 'utilidade';
}

/** Pareia cada Forma do catálogo com o seu Item (único). Variações (mais de um Item) ficam sem par. */
export function paresCatalogoItem(catalog, systems) {
    const porId = new Map();
    for (const s of systems) {
        const id = catalogIdOfFormItem(s);
        if (!id) continue;
        if (!porId.has(id)) porId.set(id, []);
        porId.get(id).push(s);
    }
    const pares = [];
    for (const lista of Object.values(catalog.forms ?? {})) {
        for (const forma of lista) {
            const itens = porId.get(forma.id) ?? [];
            pares.push({ forma, item: itens.length === 1 ? itens[0] : null, quantidade: itens.length });
        }
    }
    return pares;
}

/**
 * Manobra da Forma. Retorna `{ alvo, origem }` (origem: 'item', 'item+markdown' ou 'markdown'), `{ pendencia: {tipo, motivo} }`
 * ou `{}` (nada a dizer). `fonte` é a manobra do markdown: `{label, keys, mode}`, `null` (seção sem manobra reconhecida)
 * ou `undefined` (sem seção).
 */
function decidirAcao(item, fonte, temSecao) {
    const acaoItem = item ? acaoDoManeuver(item.maneuver) : null;
    if (acaoItem) {
        if (temSecao && !fonte)
            return {
                pendencia: {
                    tipo: 'acao',
                    motivo: `markdown sem manobra reconhecida; Item ${acaoItem.keys.join('+')}/${acaoItem.mode}`,
                },
            };
        if (fonte && !mesmaAcao(fonte, acaoItem))
            return {
                pendencia: {
                    tipo: 'acao',
                    motivo: `markdown ${fonte.keys.join('+')}/${fonte.mode}, Item ${acaoItem.keys.join('+')}/${acaoItem.mode}`,
                },
            };
        return { alvo: acaoItem, origem: fonte ? 'item+markdown' : 'item' };
    }
    if (fonte) return { alvo: { label: fonte.label, mode: fonte.mode, keys: fonte.keys }, origem: 'markdown' };
    if (item) return { pendencia: { tipo: 'outro', motivo: 'manobra do Item não reconhecida' } };
    return {};
}

/**
 * Plano de alterações. Não grava nada. Retorna:
 * - mudancas: [{ id, nivel|null, campo: 'action'|'damage'|'kind', antes, depois }]
 * - pendencias: [{ id, nivel|null, tipo, motivo }]
 *
 * `fontes` (opcional): Map id → manobra do markdown `{label, keys, mode}`, `null` (seção sem manobra reconhecida)
 * ou ausente (sem seção no markdown).
 */
export function planejarCatalogo(catalog, systems, fontes = new Map()) {
    const mudancas = [];
    const pendencias = [];
    const pendencia = (id, nivel, tipo, motivo) => pendencias.push({ id, nivel, tipo, motivo });
    for (const { forma, item, quantidade } of paresCatalogoItem(catalog, systems)) {
        if (!item && quantidade > 1) pendencia(forma.id, null, 'variacao', `${quantidade} Itens para a mesma Forma`);
        const decisao = decidirAcao(item, fontes.get(forma.id), fontes.has(forma.id));
        if (decisao.pendencia) pendencia(forma.id, null, decisao.pendencia.tipo, decisao.pendencia.motivo);
        else if (decisao.alvo) {
            const alvo = decisao.alvo;
            if (!forma.action?.keys?.length)
                mudancas.push({ id: forma.id, nivel: null, campo: 'action', antes: forma.action ?? null, depois: alvo });
            else if (!mesmaAcao(forma.action, alvo)) {
                if (decisao.origem !== 'item')
                    mudancas.push({ id: forma.id, nivel: null, campo: 'action', antes: forma.action, depois: alvo });
                else
                    pendencia(
                        forma.id,
                        null,
                        'acao',
                        `catálogo ${forma.action.keys.join('+')}/${forma.action.mode}, Item ${alvo.keys.join('+')}/${alvo.mode}, sem markdown para decidir`
                    );
            }
        }
        if (!item) continue;
        for (const lv of forma.levels ?? []) {
            const n = Number(lv.level);
            const il = item.levels.find((x) => x.level === n);
            if (!il) {
                pendencia(forma.id, n, 'outro', 'nível sem correspondente no Item');
                continue;
            }
            if (il.gap === 'intencional') continue;
            if (il.mechanic === 'texto') {
                pendencia(forma.id, n, 'nao-tipado', 'Item com mecânica "texto" (não tipado)');
                continue;
            }
            const acaoNivel = il.maneuver ? acaoDoManeuver(il.maneuver) : null;
            const acaoForma = decisao.alvo ?? null;
            if (acaoNivel && acaoForma && !mesmaAcao(acaoNivel, acaoForma) && !lv.action)
                mudancas.push({ id: forma.id, nivel: n, campo: 'action', antes: null, depois: acaoNivel });
            const custoVariavel = Boolean(il.cost?.pdrVariable);
            // Sem parcela com dado (só arma, como o dragão de cura): conta como nível sem dano tipado.
            const semDadoTipado = il.damage.every((d) => !d.dice && !d.flat && !(d.attrs ?? []).length);
            if (semDadoTipado) {
                if (!lv.damage) continue; // nada a corrigir: o nível não oferece dano
                const tipo = tipoSemDano(il);
                if (!MECANICAS_SEM_DANO.includes(il.mechanic) && tipo !== 'cura') {
                    pendencia(forma.id, n, 'dano', `catálogo tem dano "${lv.damage}" e o Item não tem dano (mecânica "${il.mechanic}")`);
                    continue;
                }
                // Cura, teste ou utilidade: o nível ganha `kind` e o cartão deixa de oferecer "Dano da Forma". O campo
                // `damage` fica como está: apagá-lo muda o acerto (formHitRule) e isso é decisão do operador.
                if (lv.kind !== tipo) mudancas.push({ id: forma.id, nivel: n, campo: 'kind', antes: lv.kind ?? null, depois: tipo });
                pendencia(forma.id, n, 'acerto', `dano "${lv.damage}" sem dano tipado (${tipo}): apagar muda o acerto (decisão do operador)`);
                continue;
            }
            const texto = textoDoDano(il.damage, {
                ataques: il.attack?.count ?? 1,
                custoVariavel,
                mecanica: il.mechanic,
                nota: il.note,
            });
            if (texto === null) {
                const motivo = custoVariavel
                    ? 'custo variável (fica no Item)'
                    : `dano não convertível (${[...new Set(il.damage.map((d) => `${d.when}/${d.scope}${d.weapon ? '/arma' : ''}`))].join(', ')})`;
                if (dadosDoTexto(lv.damage) !== dadosDasParcelas(il.damage)) pendencia(forma.id, n, 'dano', motivo);
                continue;
            }
            // Catálogo sem dano onde o Item tem: preencher muda o acerto (formHitRule), então é decisão do operador.
            if (!lv.damage) {
                pendencia(forma.id, n, 'acerto', `dano "${texto}" ausente no catálogo: preencher muda o acerto (decisão do operador)`);
                continue;
            }
            // Mesma assinatura (dados, atributos e fixos) = mesma regra, só formatação diferente: não reescreve.
            if (assinaturaDano(lv.damage) === assinaturaDano(texto)) continue;
            if (lv.wound) {
                pendencia(forma.id, n, 'dano', 'nível com ferida separada (wound) e dano divergente');
                continue;
            }
            mudancas.push({ id: forma.id, nivel: n, campo: 'damage', antes: lv.damage, depois: texto });
        }
    }
    return { mudancas, pendencias };
}

/** Aplica o plano no objeto do catálogo (já parseado). Só mexe nos campos listados. */
export function aplicarPlano(catalog, mudancas) {
    for (const m of mudancas) {
        const forma = Object.values(catalog.forms)
            .flat()
            .find((f) => f.id === m.id);
        if (!forma) throw new Error(`Forma ausente: ${m.id}`);
        if (m.nivel === null) {
            if (m.campo !== 'action') throw new Error(`campo ${m.campo} sem nível em ${m.id}`);
            forma.action = { label: m.depois.label, mode: m.depois.mode, keys: [...m.depois.keys] };
            continue;
        }
        const lv = forma.levels.find((x) => Number(x.level) === m.nivel);
        if (!lv) throw new Error(`nível ${m.nivel} ausente em ${m.id}`);
        if (m.campo === 'action') lv.action = { label: m.depois.label, mode: m.depois.mode, keys: [...m.depois.keys] };
        else if (m.campo === 'damage') lv.damage = m.depois;
        else if (m.campo === 'kind') lv.kind = m.depois;
        else throw new Error(`campo desconhecido ${m.campo}`);
    }
    return catalog;
}
