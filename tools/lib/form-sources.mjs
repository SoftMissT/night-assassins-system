/**
 * Fontes das Formas de Respiração (plans/docs-sistema/03 - Respirações/*.md) comparadas com
 * module/catalogs/breathings.json. Só lê: a escrita fica em tools/check-form-actions.mjs (--write).
 *
 * Regras de leitura:
 * - Forma = seção "## " que contém "**Tipo de Manobra:**". Seções "### " são subitens e não entram.
 * - Nível = linha "**Nível N -**" dentro da seção; os dados são os dados (XdY) do texto do nível.
 * - Casamento por nome sem acento; reserva: Jaccard >= 0,5 sobre palavras com mais de 2 letras.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
export const DIR_FONTES = join(RAIZ, 'plans', 'docs-sistema', '03 - Respirações');
export const ARQUIVO_CATALOGO = join(RAIZ, 'module', 'catalogs', 'breathings.json');
/** As 7 Respirações do patch (Z1/Z4): chamas, neve, névoa, pedra, metal, sangue, magma. */
export const CHAVES_PATCH = Object.freeze([
    'chamas',
    'neve',
    'nevoa',
    'pedra',
    'metal',
    'sangue',
    'magma',
]);
const CHAVE_MANOBRA = Object.freeze({
    passiva: 'passiva',
    especial: 'especial',
    ataque: 'ataque',
    unica: 'unica',
    completa: 'completa',
    reacao: 'reacao',
    movimento: 'movimento',
    livre: 'livre',
});
const STOPWORDS = new Set([
    'de',
    'do',
    'da',
    'dos',
    'das',
    'no',
    'na',
    'em',
    'e',
    'o',
    'a',
    'os',
    'as',
    'um',
    'uma',
]);
/** Minúsculas, sem acento, sem ** e sem pontuação. */
export const normalizarNome = (texto) =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\*\*/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
/** Lê o valor de "Tipo de Manobra:" ("Ataque **ou** Única, à escolha..." → label "Ataque ou Única", mode "or"). */
export function lerManobra(texto) {
    const limpo = String(texto ?? '')
        .replace(/\*\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const cabeca = limpo
        .split(/[,(;]/)[0]
        .replace(/\.\s*.*$/, '')
        .replace(/\.$/, '')
        .trim();
    if (!cabeca) return null;
    let mode = 'one';
    let partes = [cabeca];
    if (/\s\+\s/.test(cabeca)) {
        mode = 'and';
        partes = cabeca.split(/\s\+\s/);
    } else if (/\s+ou\s+/i.test(cabeca)) {
        mode = 'or';
        partes = cabeca.split(/\s+ou\s+/i);
    }
    const keys = partes.map((p) => CHAVE_MANOBRA[normalizarNome(p)] ?? null);
    if (keys.some((k) => !k))
        return {
            label: cabeca,
            mode,
            keys: null,
        };
    return {
        label: cabeca,
        mode,
        keys,
    };
}
/** Dados (XdY) de um texto de nível, na ordem em que aparecem. */
const dadosDo = (texto) => (String(texto).match(/\d+d\d+/gi) ?? []).map((d) => d.toLowerCase());
/** Nome da Forma a partir do título: "1ª Forma - Céu Suspenso" → "ceu suspenso"; "1º PACTO COAGULAÇÃO" → "coagulacao". */
export function nomeDoTitulo(titulo) {
    const semNumero = String(titulo)
        .replace(/^\d+\s*[ºªo°]\s*(estilo|forma|pacto)?\s*[-–:]?\s*/i, '')
        .replace(/^pacto\s+/i, '');
    return normalizarNome(semNumero);
}
/**
 * Seções "## " com seus níveis. `blocos` conta quantas vezes "Nível 1" aparece na seção: acima de 1 há subseções
 * ("### Modo I / Modo II") com valores diferentes, e o parser não escolhe sozinho (vira MULTIPLOS_BLOCOS).
 */
export function lerSecoes(markdown) {
    const secoes = [];
    let atual = null;
    for (const linha of String(markdown).split(/\r?\n/)) {
        if (/^## /.test(linha)) {
            atual = {
                titulo: linha.slice(3).trim(),
                manobra: null,
                niveis: [],
                blocos: 0,
            };
            secoes.push(atual);
            continue;
        }
        if (!atual) continue;
        const tipo = linha.match(/Tipo de Manobra:(?:\*\*)?\s*(.+)$/i);
        if (tipo && !atual.manobra) atual.manobra = lerManobra(tipo[1]);
        const nivel = linha
            .replace(/\*\*/g, '')
            .replace(/^-\s*/, '')
            .trim()
            .match(/^Nível\s+(\d)\s*-\s*(.*)$/);
        if (nivel) {
            if (Number(nivel[1]) === 1) atual.blocos += 1;
            atual.niveis.push({
                nivel: Number(nivel[1]),
                texto: nivel[2],
                dados: dadosDo(nivel[2]),
            });
        }
    }
    return secoes.map((s) => ({
        ...s,
        nome: nomeDoTitulo(s.titulo),
    }));
}
/** Arquivo de fonte de uma chave do catálogo: "Respiração da Névoa.md" ↔ "nevoa" (palavra depois do artigo). */
export function arquivoDaChave(chave, arquivos = readdirSync(DIR_FONTES)) {
    const achado = arquivos.find((arq) => {
        if (!arq.toLowerCase().endsWith('.md')) return false;
        const nome = normalizarNome(arq.replace(/\.md$/i, ''));
        return nome.split(' ').slice(2).join(' ') === chave;
    });
    return achado ? join(DIR_FONTES, achado) : null;
}
/** Carrega as seções de todas as Respirações que têm fonte, indexadas pela chave do catálogo. */
export function carregarFontes(chaves) {
    const arquivos = readdirSync(DIR_FONTES);
    const fontes = new Map();
    for (const chave of chaves) {
        const arquivo = arquivoDaChave(chave, arquivos);
        if (arquivo) fontes.set(chave, lerSecoes(readFileSync(arquivo, 'utf8')));
    }
    return fontes;
}
const palavras = (nome) =>
    new Set(nome.split(' ').filter((p) => p.length > 2 && !STOPWORDS.has(p)));

function casarSecao(nomeForma, secoes) {
    const comManobra = secoes.filter((s) => s.manobra);
    const exata = comManobra.find((s) => s.nome === nomeForma);
    if (exata) return exata;
    const pf = palavras(nomeForma);
    let melhor = null;
    let melhorScore = 0;
    for (const s of comManobra) {
        const ps = palavras(s.nome);
        if (!pf.size || !ps.size) continue;
        const comum = [...pf].filter((p) => ps.has(p)).length;
        const score = comum / (pf.size + ps.size - comum);
        if (score > melhorScore) {
            melhor = s;
            melhorScore = score;
        }
    }
    return melhorScore >= 0.5 ? melhor : null;
}
const mesmoConjunto = (a, b) =>
    JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());
/** Cada dado do catálogo aparece na fonte (multiconjunto): a fonte traz mais dados, por condição. */
function dadosContidos(cat, src) {
    const restante = [...src];
    for (const d of cat) {
        const i = restante.indexOf(d);
        if (i < 0) return false;
        restante.splice(i, 1);
    }
    return true;
}
/**
 * Compara as Formas de uma Respiração com a fonte.
 * estado: OK | PREENCHER (catálogo sem ação e fonte define) | DIVERGE | SEM_FONTE | FONTE_DESCONHECIDA
 * dano.estado: OK | VAZIO (fonte traz dados e o catálogo não) | DIVERGE | SO_CATALOGO | SEM_FONTE
 */
export function compararRespiracao(chave, formas, secoes) {
    const linhas = formas.map((forma) => {
        const secao = casarSecao(normalizarNome(forma.name), secoes);
        const catalogo = {
            label: forma.action?.label ?? '',
            mode: forma.action?.mode ?? '',
            keys: forma.action?.keys ?? [],
        };
        let estado;
        let fonte = null;
        if (!secao) estado = 'SEM_FONTE';
        else {
            fonte = {
                titulo: secao.titulo,
                manobra: secao.manobra,
            };
            if (!secao.manobra.keys) estado = 'FONTE_DESCONHECIDA';
            else if (!catalogo.keys.length) estado = 'PREENCHER';
            else if (
                !mesmoConjunto(catalogo.keys, secao.manobra.keys) ||
                catalogo.mode !== secao.manobra.mode
            )
                estado = 'DIVERGE';
            else estado = 'OK';
        }
        const niveis = (forma.levels ?? []).map((lv, i, arr) => {
            const cat = dadosDo(lv.damage ?? '');
            const nivelFonte = secao?.niveis.find((n) => n.nivel === lv.level);
            const src = nivelFonte?.dados ?? null;
            let estadoNivel;
            // "Igual ao nível anterior": o dano é o do nível anterior; a fonte só acrescenta condições (ex.: +1d4 no 2º ataque).
            const herda = i > 0 && /igual ao n[ií]vel anterior/i.test(nivelFonte?.texto ?? '');
            if (!secao) estadoNivel = 'SEM_FONTE';
            else if (secao.blocos > 1) estadoNivel = 'MULTIPLOS_BLOCOS';
            else if (!src?.length) estadoNivel = cat.length ? 'SO_CATALOGO' : 'OK';
            else if (!cat.length) estadoNivel = 'VAZIO';
            else if (mesmoConjunto(cat, src)) estadoNivel = 'OK';
            else if (herda)
                estadoNivel = mesmoConjunto(cat, dadosDo(arr[i - 1].damage ?? ''))
                    ? 'HERDA'
                    : 'DIVERGE';
            else if (dadosContidos(cat, src)) estadoNivel = 'FONTE_TEM_MAIS';
            else estadoNivel = 'DIVERGE';
            return {
                nivel: lv.level,
                catalogo: lv.damage ?? '',
                fonte: src ?? [],
                estado: estadoNivel,
            };
        });
        // Prioridade: DIVERGE (dado errado no catálogo) > MULTIPLOS_BLOCOS > VAZIO > FONTE_TEM_MAIS > SO_CATALOGO > OK.
        const prioridade = [
            'DIVERGE',
            'MULTIPLOS_BLOCOS',
            'VAZIO',
            'FONTE_TEM_MAIS',
            'SO_CATALOGO',
        ];
        const estadosNivel = new Set(niveis.map((n) => n.estado));
        const estadoDano =
            prioridade.find((e) => estadosNivel.has(e)) ?? (niveis.length ? 'OK' : 'SEM_NIVEIS');
        return {
            chave,
            id: forma.id,
            nome: forma.name,
            catalogo,
            fonte,
            estado,
            dano: {
                estado: estadoDano,
                niveis,
            },
        };
    });
    return linhas;
}
/**
 * Serializa como breathings.json está gravado: CRLF, 4 espaços e arrays de valores simples na mesma linha
 * ("keys": ["unica"]). Confirmado: reproduz o arquivo atual byte a byte.
 */
export function serializarCatalogo(valor, indent = 0) {
    if (valor === null || typeof valor !== 'object') return JSON.stringify(valor);
    const pad = '    '.repeat(indent + 1);
    const padFim = '    '.repeat(indent);
    if (Array.isArray(valor)) {
        if (valor.every((x) => x === null || typeof x !== 'object'))
            return `[${valor.map((x) => JSON.stringify(x)).join(', ')}]`;
        return `[\r\n${valor.map((x) => pad + serializarCatalogo(x, indent + 1)).join(',\r\n')}\r\n${padFim}]`;
    }
    const chaves = Object.keys(valor);
    if (!chaves.length) return '{}';
    return `{\r\n${chaves.map((k) => `${pad}${JSON.stringify(k)}: ${serializarCatalogo(valor[k], indent + 1)}`).join(',\r\n')}\r\n${padFim}}`;
}
/** Resumo por estado, para a contagem por Respiração. */
export function resumir(linhas) {
    const contagem = {
        total: linhas.length,
        OK: 0,
        PREENCHER: 0,
        DIVERGE: 0,
        SEM_FONTE: 0,
        FONTE_DESCONHECIDA: 0,
        danoDivergente: 0,
        danoAmbiguo: 0,
    };
    for (const l of linhas) {
        contagem[l.estado] = (contagem[l.estado] ?? 0) + 1;
        if (l.dano.estado === 'DIVERGE') contagem.danoDivergente += 1;
        else if (['MULTIPLOS_BLOCOS', 'VAZIO', 'FONTE_TEM_MAIS'].includes(l.dano.estado))
            contagem.danoAmbiguo += 1;
    }
    return contagem;
}
