// Livro do Sistema da aba SISTEMA do Diário J: índice de capítulos e páginas, visibilidade escolhida pelo Mestre e
// leitura. Puro: sem API do Foundry. O jogador recebe só o catálogo público e as páginas do Mestre já reveladas (HTML
// sanitizado no estado do mundo). O catálogo do Mestre entra só com isGM, e a página não revelada nunca sai para o jogador.
import { sanitizeHtml } from './journal-rich.mjs';

export const SYSTEM_BOOK_SETTING = 'systemBookState';
export const SYSTEM_BOOK_LAST_READ = 'systemBookLastRead';
export const MESTRE_GRUPO = 'grupo:mestre';
export const ESTADO = Object.freeze({
    visivel: 'visivel',
    oculto: 'oculto',
    soMestre: 'so-mestre',
});
export const ROTULO = Object.freeze({
    visivel: 'Visível aos jogadores',
    oculto: 'Oculto',
    'so-mestre': 'Só Mestre (não revelado)',
});
export const ROTULO_CURTO = Object.freeze({
    visivel: 'Público',
    oculto: 'Oculto',
    'so-mestre': 'Mestre',
});
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const AVISO_PACK = 'não está disponível neste mundo';
const CHAVE = /^(cap|pag):[\w-]+$/;

export const chaveCapitulo = (id) => `cap:${id}`;
export const chavePagina = (id) => `pag:${id}`;

const escapeHtml = (texto) =>
    String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
const semTags = (html) =>
    String(html ?? '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();

/** Texto sem acento e sem caixa, com espaços colapsados: base da busca do índice. */
export const normalizarTexto = (texto) =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
export const casaBusca = (titulo, termo) => !normalizarTexto(termo) || normalizarTexto(titulo).includes(normalizarTexto(termo));

/** Estado de mundo normalizado: chaves válidas, HTML sanitizado. Valor fora do formato volta ao padrão. */
export function normalizarEstado(raw) {
    const hidden = Array.isArray(raw?.hidden)
        ? [...new Set(raw.hidden.filter((k) => typeof k === 'string' && CHAVE.test(k)))]
        : [];
    const revealed = {};
    if (raw?.revealed && typeof raw.revealed === 'object' && !Array.isArray(raw.revealed)) {
        for (const [chave, html] of Object.entries(raw.revealed)) {
            if (!/^pag:[\w-]+$/.test(chave) || typeof html !== 'string') continue;
            const limpo = sanitizeHtml(html);
            if (textoLegivel(limpo)) revealed[chave] = limpo;
        }
    }
    return { hidden, revealed };
}

/** Texto real e que não é o aviso de pack ausente: só isso pode ser revelado. */
export const textoLegivel = (html) => {
    const texto = semTags(html);
    return texto !== '' && !texto.includes(AVISO_PACK);
};

/** Título e corpo de uma página revelada: o título é o primeiro <h1>, porque o jogador não lê o catálogo do Mestre. */
export function partesDoRevelado(html) {
    const m = /^\s*<h1>([\s\S]*?)<\/h1>/i.exec(html ?? '');
    return {
        titulo: m ? semTags(m[1]) : '',
        corpo: m ? html.slice(m[0].length) : (html ?? ''),
    };
}

/** HTML guardado para uma página revelada: <h1> com o título e o corpo já sanitizado. */
export const htmlRevelado = (titulo, html) => `<h1>${escapeHtml(titulo)}</h1>${sanitizeHtml(html ?? '')}`;

/** Estado de uma página do Livro Base (capítulo oculto esconde as páginas). */
export function estadoDaPagina(state, { capituloId, paginaId }) {
    return state.hidden.includes(chaveCapitulo(capituloId)) || state.hidden.includes(chavePagina(paginaId))
        ? ESTADO.oculto
        : ESTADO.visivel;
}

/** Mutações puras: devolvem um estado novo. `irmasIds` são as páginas do mesmo capítulo. */
export function definirPagina(state, { capituloId, paginaId, irmasIds = [], visivel }) {
    const hidden = new Set(state.hidden);
    const capKey = chaveCapitulo(capituloId);
    if (visivel) {
        // Mostrar uma página de capítulo oculto: o capítulo sai, e as irmãs continuam ocultas por chave própria.
        if (hidden.has(capKey)) {
            hidden.delete(capKey);
            for (const irma of irmasIds) if (irma !== paginaId) hidden.add(chavePagina(irma));
        }
        hidden.delete(chavePagina(paginaId));
    } else hidden.add(chavePagina(paginaId));
    return { hidden: [...hidden], revealed: { ...state.revealed } };
}

export function definirCapitulo(state, { capituloId, paginasIds = [], visivel }) {
    const hidden = new Set(state.hidden);
    const capKey = chaveCapitulo(capituloId);
    if (visivel) {
        hidden.delete(capKey);
        for (const id of paginasIds) hidden.delete(chavePagina(id));
    } else hidden.add(capKey);
    return { hidden: [...hidden], revealed: { ...state.revealed } };
}

/**
 * Revela páginas do Mestre. `paginas` traz { id, titulo, html } já lidos do pack pelo cliente do Mestre; `ordem` é a ordem
 * do livro (ids), para o jogador ver as páginas na mesma sequência. Página sem texto legível não é revelada.
 */
export function revelarPaginas(state, { paginas, ordem = [] }) {
    const revealed = { ...state.revealed };
    for (const { id, titulo, html } of paginas) {
        const limpo = sanitizeHtml(html ?? '');
        if (textoLegivel(limpo)) revealed[chavePagina(id)] = htmlRevelado(titulo, limpo);
    }
    const posicao = new Map(ordem.map((id, i) => [chavePagina(id), i]));
    const ordenado = Object.fromEntries(
        Object.entries(revealed).sort(
            ([a], [b]) => (posicao.get(a) ?? Infinity) - (posicao.get(b) ?? Infinity)
        )
    );
    return { hidden: [...state.hidden], revealed: ordenado };
}

/** Desrevela: apaga a entrada da página (o jogador deixa de vê-la). */
export function desrevelarPaginas(state, ids) {
    const revealed = { ...state.revealed };
    for (const id of ids) delete revealed[chavePagina(id)];
    return { hidden: [...state.hidden], revealed };
}

const numeroDo = (titulo) => {
    const m = /^(\d+)\s*-\s*(.*)$/.exec(titulo);
    return m ? { numero: m[1], titulo: m[2] } : { numero: '', titulo };
};

/**
 * Contexto da aba SISTEMA. `catalogo` é o do jogador ({ capitulos }); `mestre` ({ paginas }) só vale com isGM.
 * `selecionada` e `ultimaLida` são chaves de página; se não estiverem visíveis para quem lê, cai na primeira visível.
 * `abertos` é a lista de capítulos expandidos pelo usuário (null = o capítulo da página aberta).
 */
export function livroSistemaView({
    catalogo = null,
    mestre = null,
    state = normalizarEstado({}),
    isGM = false,
    selecionada = '',
    ultimaLida = '',
    abertos = null,
} = {}) {
    const mestreVisivel = isGM ? (mestre?.paginas ?? null) : null;
    const itens = [];
    const capitulos = [];
    for (const cap of catalogo?.capitulos ?? []) {
        const capEstado = state.hidden.includes(chaveCapitulo(cap.id)) ? ESTADO.oculto : ESTADO.visivel;
        if (!isGM && capEstado === ESTADO.oculto) continue;
        const { numero, titulo } = numeroDo(cap.titulo);
        const paginas = [];
        const ids = cap.paginas.map((p) => p.id);
        for (const p of cap.paginas) {
            const estado = capEstado === ESTADO.oculto ? ESTADO.oculto : estadoDaPagina(state, { capituloId: cap.id, paginaId: p.id });
            if (!isGM && estado === ESTADO.oculto) continue;
            const item = {
                key: chavePagina(p.id),
                id: p.id,
                titulo: p.titulo,
                estado,
                rotulo: ROTULO[estado],
                rotuloCurto: ROTULO_CURTO[estado],
                grupo: 'base',
                capituloKey: chaveCapitulo(cap.id),
                html: p.html,
            };
            itens.push(item);
            paginas.push(item);
        }
        // Jogador não recebe capítulo sem página visível.
        if (!isGM && paginas.length === 0) continue;
        capitulos.push({
            key: chaveCapitulo(cap.id),
            id: cap.id,
            numero,
            titulo,
            estado: capEstado,
            rotulo: ROTULO[capEstado],
            paginasIds: ids,
            paginas,
        });
    }
    // Grupo Mestre: o GM vê todas as páginas do pack; o jogador só as reveladas, com título e texto vindos do estado.
    const doMestre = [];
    if (isGM && mestreVisivel) {
        for (const p of mestreVisivel) {
            const revelada = state.revealed[chavePagina(p.id)];
            const estado = revelada ? ESTADO.visivel : ESTADO.soMestre;
            doMestre.push({
                key: chavePagina(p.id),
                id: p.id,
                titulo: p.titulo,
                estado,
                rotulo: ROTULO[estado],
                rotuloCurto: ROTULO_CURTO[estado],
                grupo: 'mestre',
                capituloKey: MESTRE_GRUPO,
                html: revelada ? partesDoRevelado(revelada).corpo : p.html,
            });
        }
    } else {
        for (const [chave, html] of Object.entries(state.revealed)) {
            const { titulo, corpo } = partesDoRevelado(html);
            doMestre.push({
                key: chave,
                id: chave.slice(4),
                titulo,
                estado: ESTADO.visivel,
                rotulo: ROTULO.visivel,
                grupo: 'mestre',
                capituloKey: MESTRE_GRUPO,
                html: corpo,
            });
        }
    }
    if (doMestre.length) {
        const idsMestre = doMestre.map((p) => p.id);
        capitulos.push({
            key: MESTRE_GRUPO,
            id: 'mestre',
            numero: '',
            titulo: 'Mestre',
            estado: ESTADO.visivel,
            rotulo: '',
            paginasIds: idsMestre,
            paginas: doMestre,
        });
        itens.push(...doMestre);
    }

    const visiveis = itens;
    const numeroDaPagina = new Map(visiveis.map((item, idx) => [item.key, idx + 1]));
    const escolhida =
        visiveis.find((i) => i.key === selecionada) ??
        visiveis.find((i) => i.key === ultimaLida) ??
        visiveis[0] ??
        null;
    const indice = visiveis.indexOf(escolhida);
    const ativoEm = (cap) => Boolean(escolhida && cap.paginas.some((p) => p.key === escolhida.key));
    const indiceFinal = capitulos.map((cap, idx) => {
        const ativo = ativoEm(cap);
        const numero = cap.key === MESTRE_GRUPO ? '★' : (ROMANOS[idx] ?? String(idx + 1));
        return {
            ...cap,
            numero,
            ativo,
            aberto: abertos === null ? ativo : abertos.includes(cap.key),
            paginas: cap.paginas.map((p) => ({
                ...p,
                numero: numeroDaPagina.get(p.key) ?? 0,
                ativa: escolhida?.key === p.key,
            })),
        };
    });
    return {
        isGM,
        mestreIndisponivel: isGM && mestreVisivel === null,
        capitulos: indiceFinal,
        total: visiveis.length,
        selecionada: escolhida
            ? {
                  key: escolhida.key,
                  id: escolhida.id,
                  numero: numeroDaPagina.get(escolhida.key) ?? 0,
                  titulo: escolhida.titulo,
                  capitulo: capitulos.find((c) => c.key === escolhida.capituloKey)?.titulo ?? '',
                  grupo: escolhida.grupo,
                  estado: escolhida.estado,
                  rotulo: escolhida.rotulo,
                  html: escolhida.html,
              }
            : null,
        anterior: indice > 0 ? visiveis[indice - 1].key : null,
        proxima: indice >= 0 && indice < visiveis.length - 1 ? visiveis[indice + 1].key : null,
        ultimaLida: escolhida?.key ?? '',
    };
}
