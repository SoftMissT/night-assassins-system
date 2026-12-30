// Composição editorial do Livro do Sistema (aba SISTEMA do Diário J): selos kanji, cor por capítulo
// e peças tipográficas de livro (Formas em losango, níveis em círculos, pílulas de PDR, capitular e quadros).
export const ESTILO_CAPITULO = Object.freeze({
    'Regras Base': ['理', '#5a3a22'],
    'Origens do Caçador': ['源', '#3f5e3a'],
    Classes: ['型', '#24466b'],
    'Dons do Sangue': ['血', '#8c1f24'],
    Combate: ['戦', '#7d2d17'],
    Respirações: ['息', '#1f5559'],
    'Marca do Caçador': ['痣', '#8c1f24'],
    'Armas e Pactos': ['刃', '#3c3f4c'],
    'Metais e Cores da Nichirin': ['鋼', '#4a4a52'],
    'Status e Condições': ['状', '#6a4a12'],
    'Progressão e Interlúdio': ['進', '#2f5540'],
    'Sistema Player': ['者', '#2d3f78'],
    'Onis e Kekkijutsu': ['鬼', '#5b2350'],
    'Origens de Oni': ['因', '#4c1d2c'],
});

export function estiloDoCapitulo(titulo = '') {
    const clean = String(titulo ?? '').replace(/^[IVXLCDM]+\.\s*/i, '').trim();
    const [kanji, cor] = ESTILO_CAPITULO[clean] ?? ['◆', '#8c1f24'];
    return { kanji, cor };
}

/** Transforma a marcação HTML do Markdown em peças editoriais de livro sem alterar o texto das regras. */
export function comporLivro(flow) {
    if (!flow) return;
    const doc = flow.ownerDocument;
    const el = (tag, cls) => Object.assign(doc.createElement(tag), { className: cls });

    const firstH1 = flow.querySelector(':scope > h1');
    if (firstH1) firstH1.remove();

    flow.querySelectorAll('p').forEach((p) => {
        if (p.textContent.trim() === '**') p.remove();
    });
    flow.querySelectorAll('pre').forEach((pre) => {
        const d = el('div', 'nab-quadro');
        d.textContent = pre.textContent.trim();
        if (d.textContent.length > 90) d.classList.add('longo');
        pre.replaceWith(d);
    });
    flow.querySelectorAll('h2, h3').forEach((h) => {
        const m = h.textContent.match(/^\s*(\d+)[ºª]\s+(Estilo|Forma)\s*[-–—:]\s*(.+)$/);
        if (!m) return;
        const box = el('div', 'nab-forma');
        const seal = el('i', '');
        const n = el('span', '');
        const txt = el('div', '');
        const kind = el('small', '');
        const title = el('h2', '');
        n.textContent = m[1];
        kind.textContent = m[1] + (m[2] === 'Forma' ? 'ª ' : 'º ') + m[2];
        title.textContent = m[3];
        seal.append(n);
        txt.append(kind, title);
        box.append(seal, txt);
        h.replaceWith(box);
    });
    flow.querySelectorAll('p, li').forEach((x) => {
        const s = x.firstElementChild;
        if (!s || s.tagName !== 'STRONG' || x.firstChild !== s) return;
        const rot = s.textContent.trim();
        const nivel = rot.match(/^Nível (\d+)\s*[-–—:]?$/);
        if (nivel) {
            s.remove();
            const custo = x.lastElementChild;
            if (custo?.tagName === 'STRONG' && /^\d+\s*(PDR|PDK)\.?$/.test(custo.textContent.trim())) {
                custo.className = 'nab-custo';
                custo.textContent = custo.textContent.replace('.', '');
            }
            const corpo = el('div', '');
            corpo.append(...x.childNodes);
            const b = el('b', '');
            b.textContent = nivel[1];
            b.title = `Nível ${nivel[1]}`;
            x.classList.add('nab-nivel');
            x.append(b, corpo);
            if (x.tagName === 'LI') x.parentElement?.classList.add('nab-niveis');
        } else if (/no Kata\b|no Kokyū/.test(rot)) {
            x.classList.add('nab-kata');
        } else if (rot === 'Em uma frase:') {
            s.remove();
            x.classList.add('nab-mote');
        } else if (x.tagName === 'P' && rot.endsWith(':')) {
            x.classList.add('nab-campo');
        }
    });
    const first = [...flow.querySelectorAll(':scope > p')].find(
        (p) => !p.className && p.textContent.length > 120 && p.firstChild?.nodeType === 3
    );
    first?.classList.add('nab-capitular');
}
