// Motor do Livro do Sistema (aba SISTEMA do Diário J): livro aberto em duas folhas (spread),
// paginação horizontal por colunas, Sumário em colunas com busca, selos kanji e controles de visibilidade do Mestre.
import { comporLivro, estiloDoCapitulo } from './livro-composer.mjs';
import { MESTRE_GRUPO } from '../core/livro-sistema.mjs';

const norm = (s) =>
    String(s ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase();

const esc = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

export class NABook {
    constructor(
        root,
        livro,
        {
            isGM = false,
            showErrorLog = false,
            tocOpen = false,
            tocScroll = 0,
            spread = 0,
            openAtLastSpread = false,
            fontSize = 15,
            searchQuery = '',
            onSelectPage = null,
            onStateChange = null,
        } = {}
    ) {
        this.root = root;
        this.livro = livro ?? { capitulos: [], selecionada: null, total: 0 };
        this.isGM = Boolean(isGM);
        this.showErrorLog = Boolean(showErrorLog);
        this.onSelectPage = onSelectPage;
        this.onStateChange = onStateChange;
        this.size = Math.max(12, Math.min(21, Number(fontSize) || 15));
        this.searchQuery = String(searchQuery ?? '');
        this.tocOpen = Boolean(tocOpen) || !this.livro.selecionada;
        this.openAtLastSpread = Boolean(openAtLastSpread);
        this.s = Math.max(0, Number(spread) || 0);
        this.n = 2;
        this.cols = 1;
        this.spreads = 1;
        this.topics = [];

        for (const cap of this.livro.capitulos ?? []) {
            (cap.paginas ?? []).forEach((pag, pi) => {
                this.topics.push({
                    ...pag,
                    cap,
                    roman: cap.numero || '',
                    first: pi === 0,
                });
            });
        }
        const selKey = this.livro.selecionada?.key ?? '';
        this.i = Math.max(
            0,
            this.topics.findIndex((t) => t.key === selKey)
        );

        const doc = root.ownerDocument;
        this.el = doc.createElement('div');
        this.el.className = 'nab';
        this.el.tabIndex = 0;
        this.el.lang = 'pt-BR';
        this.el.innerHTML = `
          <div class="nab-bar">
            <button type="button" class="nab-btn" data-nab="toc">${this.tocOpen ? 'Voltar ao livro' : 'Sumário'}</button>
            <button type="button" class="nab-btn" data-nab="prev" aria-label="Página anterior">←</button>
            <span class="nab-pos" aria-live="polite"></span>
            <button type="button" class="nab-btn" data-nab="next" aria-label="Próxima página">→</button>
            <button type="button" class="nab-btn" data-nab="less" aria-label="Diminuir letra">A−</button>
            <button type="button" class="nab-btn" data-nab="more" aria-label="Aumentar letra">A+</button>
            ${this.isGM && this.showErrorLog ? '<button type="button" class="nab-btn nab-btn-gm" data-action="openErrorLog"><i class="fa-solid fa-bug" aria-hidden="true"></i> Registro de Erros</button>' : ''}
          </div>
          ${this.livro.mestreIndisponivel ? '<p class="nab-aviso"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Livro do Mestre indisponível neste mundo (pack livro-mestre não montado).</p>' : ''}
          <div class="nab-stage">
            <div class="nab-book"></div>
            <section class="nab-toc" aria-label="Sumário"></section>
          </div>`;

        root.replaceChildren(this.el);
        const q = (sel) => this.el.querySelector(sel);
        this.stage = q('.nab-stage');
        this.bookEl = q('.nab-book');
        this.toc = q('.nab-toc');
        this.pos = q('.nab-pos');

        this.#onClick = (e) => {
            // Deixa botões de ação do Foundry (olhinho do Mestre, Registro de Erros) subirem para o ApplicationV2.
            if (e.target.closest('[data-action]')) return;
            const b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.nabKey) {
                this.tocOpen = false;
                this.s = 0;
                this.#notifyState();
                this.onSelectPage?.(b.dataset.nabKey, { last: false });
                return;
            }
            const a = b.dataset.nab;
            if (a === 'toc') this.showToc(this.toc.hidden);
            if (a === 'prev') this.flip(-1);
            if (a === 'next') this.flip(1);
            if (a === 'less' || a === 'more') {
                this.size = Math.max(12, Math.min(21, this.size + (a === 'more' ? 1 : -1)));
                this.#notifyState();
                this.layout();
            }
        };
        this.#onKeydown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
            if (d && this.toc.hidden) {
                e.preventDefault();
                e.stopPropagation();
                this.flip(d);
            }
        };
        this.el.addEventListener('click', this.#onClick);
        this.el.addEventListener('keydown', this.#onKeydown);

        this.buildToc();
        this.showToc(this.tocOpen, { silent: true });
        if (Number(tocScroll) > 0) this.toc.scrollTop = Number(tocScroll);

        if (typeof ResizeObserver === 'function') {
            this.ro = new ResizeObserver(() => {
                cancelAnimationFrame(this.raf);
                this.raf = requestAnimationFrame(() => this.layout());
            });
            this.ro.observe(this.stage);
        }
        this.layout();
    }

    #onClick;
    #onKeydown;

    destroy() {
        this.ro?.disconnect();
        if (this.raf) cancelAnimationFrame(this.raf);
        this.el?.removeEventListener('click', this.#onClick);
        this.el?.removeEventListener('keydown', this.#onKeydown);
        this.el?.remove();
    }

    #notifyState() {
        this.onStateChange?.({
            tocOpen: !this.toc.hidden,
            spread: this.s,
            fontSize: this.size,
            searchQuery: this.searchQuery,
        });
    }

    buildToc() {
        const capHtml = (c) => {
            const { kanji, cor } = estiloDoCapitulo(c.titulo);
            const isMestre = c.key === MESTRE_GRUPO;
            const gmCapBtns = !this.isGM
                ? ''
                : isMestre
                  ? `<span class="nab-gm-tools">
                      <button type="button" class="nab-eye" data-action="livroCapitulo" data-key="${esc(c.key)}" data-to="visivel" title="Liberar todas as páginas do Mestre"><i class="fa-solid fa-lock-open" aria-hidden="true"></i></button>
                      <button type="button" class="nab-eye" data-action="livroCapitulo" data-key="${esc(c.key)}" data-to="oculto" title="Desliberar todas as páginas do Mestre"><i class="fa-solid fa-lock" aria-hidden="true"></i></button>
                    </span>`
                  : `<span class="nab-gm-tools">
                      <button type="button" class="nab-eye" data-action="livroCapitulo" data-key="${esc(c.key)}" data-to="${c.estado === 'visivel' ? 'oculto' : 'visivel'}" title="${c.estado === 'visivel' ? 'Ocultar capítulo inteiro' : 'Mostrar capítulo inteiro'}"><i class="fa-solid ${c.estado === 'visivel' ? 'fa-eye' : 'fa-eye-slash'}" aria-hidden="true"></i></button>
                    </span>`;
            const pages = (c.paginas ?? [])
                .map((p) => {
                    const active = p.ativa ? ' is-ativa' : '';
                    const gmPage = !this.isGM
                        ? ''
                        : `<span class="nab-state is-${esc(p.estado)}" title="${esc(p.rotulo)}">${esc(p.rotuloCurto)}</span>
                           <button type="button" class="nab-eye" data-action="livroPagina" data-key="${esc(p.key)}" data-to="${p.estado === 'visivel' ? 'oculto' : 'visivel'}" title="${p.estado === 'so-mestre' ? 'Liberar aos jogadores' : p.estado === 'visivel' ? 'Ocultar dos jogadores' : 'Mostrar aos jogadores'}"><i class="fa-solid ${p.estado === 'visivel' ? 'fa-eye' : 'fa-eye-slash'}" aria-hidden="true"></i></button>`;
                    return `<div class="nab-item-row" data-nab-item="${esc(p.titulo)}">
                        <button type="button" class="nab-item${active}" data-nab-key="${esc(p.key)}"><span class="nab-item-num">${esc(p.numero)}</span><span>${esc(p.titulo)}</span></button>
                        ${gmPage}
                    </div>`;
                })
                .join('');
            const prefix = c.numero ? `${esc(c.numero)}. ` : '';
            return `<div class="nab-cap" style="--acc:${cor}">
              <h3><b>${kanji}</b><span class="nab-cap-label">${prefix}${esc(c.titulo)}</span>${gmCapBtns}</h3>
              ${pages}
            </div>`;
        };

        this.toc.innerHTML =
            `<h2>Night Assassins</h2>` +
            `<input type="search" class="nab-search" placeholder="Procurar no sumário" aria-label="Procurar no sumário" value="${esc(this.searchQuery)}">` +
            `<div class="nab-cols">${(this.livro.capitulos ?? []).map(capHtml).join('')}</div>`;

        const input = this.toc.querySelector('.nab-search');
        const applyFilter = () => {
            this.searchQuery = input.value;
            this.#notifyState();
            const v = norm(input.value.trim());
            for (const cap of this.toc.querySelectorAll('.nab-cap')) {
                const hit = norm(cap.querySelector('.nab-cap-label')?.textContent).includes(v);
                let any = false;
                for (const row of cap.querySelectorAll('.nab-item-row')) {
                    const show = !v || hit || norm(row.dataset.nabItem).includes(v);
                    row.hidden = !show;
                    row.style.display = show ? '' : 'none';
                    any ||= show;
                }
                cap.hidden = !any;
            }
        };
        input.addEventListener('input', applyFilter);
        if (this.searchQuery) applyFilter();
    }

    showToc(on, { silent = false } = {}) {
        const show = Boolean(on) || !this.livro.selecionada;
        this.toc.hidden = !show;
        this.bookEl.style.visibility = show ? 'hidden' : '';
        const btn = this.el.querySelector('[data-nab="toc"]');
        if (btn) btn.textContent = show ? 'Voltar ao livro' : 'Sumário';
        this.status();
        if (!silent) this.#notifyState();
    }

    flip(d) {
        const nextSpread = this.s + d;
        if (nextSpread >= 0 && nextSpread < this.spreads) {
            this.s = nextSpread;
            this.#notifyState();
            return this.paint();
        }
        const nextKey = d > 0 ? this.livro.proxima : this.livro.anterior;
        if (nextKey) {
            this.onSelectPage?.(nextKey, { last: d < 0 });
        }
    }

    layout() {
        if (!this.stage) return;
        const W = this.stage.clientWidth - 40;
        const H = this.stage.clientHeight - 20;
        if (W < 100 || H < 100) return;
        this.n = W >= 820 ? 2 : 1;
        this.pw = Math.floor(Math.min(W / this.n, this.n === 2 ? H * 0.9 : 660));
        this.ph = Math.floor(H);
        this.pad = Math.round(Math.max(20, this.pw * 0.075));
        this.cw = this.pw - this.pad * 2;
        this.bookEl.style.width = `${this.pw * this.n}px`;
        this.bookEl.style.height = `${this.ph}px`;
        this.bookEl.innerHTML =
            '<div class="nab-leaf"><div class="nab-run"></div><div class="nab-num"></div></div>'.repeat(this.n) +
            '<div class="nab-view"><div class="nab-flow"></div></div>';
        this.bookEl.querySelectorAll('.nab-leaf').forEach((l) => {
            l.style.width = `${this.pw}px`;
        });
        const view = this.bookEl.querySelector('.nab-view');
        Object.assign(view.style, {
            left: `${this.pad}px`,
            top: '42px',
            width: `${this.pw * this.n - this.pad * 2}px`,
            height: `${this.ph - 80}px`,
        });
        this.flow = view.firstChild;
        Object.assign(this.flow.style, {
            columnWidth: `${this.cw}px`,
            columnGap: `${this.pad * 2}px`,
            fontSize: `${this.size}px`,
        });
        this.render();
    }

    render() {
        if (!this.flow) return;
        const sel = this.livro.selecionada;
        if (!sel) {
            this.flow.innerHTML =
                '<p class="nab-empty">Nenhuma página visível. Use o Sumário para escolher um capítulo.</p>';
            this.cols = 1;
            this.spreads = 1;
            this.s = 0;
            this.status();
            return;
        }
        const topic = this.topics[this.i];
        const { kanji, cor } = estiloDoCapitulo(sel.capitulo);
        this.bookEl.style.setProperty('--acc', cor);
        this.flow.style.transform = '';
        const cleanBody = foundry.utils?.cleanHTML?.(sel.html ?? '') ?? (sel.html ?? '');
        const badge = this.isGM
            ? `<span class="nab-head-state is-${esc(sel.estado)}">${esc(sel.rotulo)}</span>`
            : '';
        this.flow.innerHTML =
            `<header class="nab-head">${topic?.first !== false ? `<span class="nab-seal" aria-hidden="true">${kanji}</span>` : ''}` +
            `<small>${esc(sel.capitulo)}</small><h2>${esc(sel.titulo)}</h2>${badge}</header>${cleanBody}<div data-fim></div>`;
        comporLivro(this.flow);
        this.flow.querySelectorAll('table').forEach((tbl) => tbl.classList.toggle('nab-curta', tbl.rows.length <= 8));
        const endMarker = this.flow.querySelector('[data-fim]');
        const step = this.cw + this.pad * 2;
        this.cols = endMarker && step > 0 ? Math.max(1, Math.floor(endMarker.offsetLeft / step) + 1) : 1;
        this.spreads = Math.max(1, Math.ceil(this.cols / this.n));
        if (this.openAtLastSpread) {
            this.s = this.spreads - 1;
            this.openAtLastSpread = false;
        } else {
            this.s = Math.max(0, Math.min(this.s, this.spreads - 1));
        }
        this.paint();
    }

    paint() {
        const sel = this.livro.selecionada;
        if (!sel || !this.flow) return;
        this.flow.style.transform = `translateX(${-this.s * this.n * this.pw}px)`;
        const runs = this.bookEl.querySelectorAll('.nab-run');
        const nums = this.bookEl.querySelectorAll('.nab-num');
        runs.forEach((r, k) => {
            r.textContent = k === 0 && this.n === 2 ? `Night Assassins · ${sel.capitulo}` : sel.titulo;
        });
        nums.forEach((x, k) => {
            const p = this.s * this.n + k + 1;
            x.textContent = p <= this.cols ? String(p) : '';
        });
        this.status();
    }

    status() {
        const off = !this.toc.hidden;
        const total = this.livro.total || this.topics.length;
        const num = this.livro.selecionada?.numero || this.i + 1;
        this.pos.textContent = off
            ? `${total} páginas`
            : `Página ${num}/${total} · vista ${this.s + 1}/${this.spreads || 1}`;
        const prevBtn = this.el.querySelector('[data-nab="prev"]');
        const nextBtn = this.el.querySelector('[data-nab="next"]');
        if (prevBtn) prevBtn.disabled = off || (this.s === 0 && !this.livro.anterior);
        if (nextBtn) nextBtn.disabled = off || (this.s >= this.spreads - 1 && !this.livro.proxima);
    }
}
