// Canvas interativo de Conexões e Nódulos dos Dossiês (aba ONIS E NPCS do Diário J).
// Suporta arrastar nódulos, pan/zoom no fundo, curvas SVG Bézier com rótulos clicáveis e controles GM.

const esc = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const NODE_W = 168;
const NODE_H = 112;

export class DossierCanvas {
    constructor(
        root,
        view,
        {
            isGM = false,
            pan = { x: 0, y: 0, z: 1 },
            linkFrom = '',
            onMoveNode = null,
            onOpenDossier = null,
            onAddNode = null,
            onRemoveNode = null,
            onAutoLayout = null,
            onCreateEdge = null,
            onEditEdge = null,
            onPanChange = null,
        } = {}
    ) {
        this.root = root;
        this.view = view ?? { nodes: [], edges: [], unplaced: [], colors: [] };
        this.isGM = Boolean(isGM);
        this.pan = { x: Number(pan?.x) || 0, y: Number(pan?.y) || 0, z: Number(pan?.z) || 1 };
        this.linkFrom = String(linkFrom ?? '');
        this.callbacks = {
            onMoveNode,
            onOpenDossier,
            onAddNode,
            onRemoveNode,
            onAutoLayout,
            onCreateEdge,
            onEditEdge,
            onPanChange,
        };
        this.nodesById = new Map(this.view.nodes.map((n) => [n.id, { ...n }]));

        this.#build();
        this.#renderAll();
        this.#bind();
    }

    #build() {
        const doc = this.root.ownerDocument;
        this.el = doc.createElement('div');
        this.el.className = 'naj-graph';
        const gmTools = this.isGM
            ? `<button type="button" class="naj-add" data-g="addNode" ${this.view.unplaced.length ? '' : 'disabled'}><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Adicionar dossiê</button>
               <button type="button" class="naj-add" data-g="autoLayout"><i class="fa-solid fa-diagram-project" aria-hidden="true"></i> Organizar todos</button>`
            : '';
        this.el.innerHTML = `
          <div class="naj-graph-bar">
            <span class="naj-graph-title"><i class="fa-solid fa-circle-nodes" aria-hidden="true"></i> Quadro de Conexões</span>
            ${gmTools}
            <button type="button" class="naj-add" data-g="fit"><i class="fa-solid fa-expand" aria-hidden="true"></i> Centralizar</button>
            <span class="naj-graph-hint" data-g-hint></span>
          </div>
          <div class="naj-graph-viewport">
            <div class="naj-graph-stage">
              <svg class="naj-graph-svg" width="4000" height="4000"></svg>
              <div class="naj-graph-nodes"></div>
            </div>
          </div>`;
        this.root.replaceChildren(this.el);
        this.viewport = this.el.querySelector('.naj-graph-viewport');
        this.stage = this.el.querySelector('.naj-graph-stage');
        this.svg = this.el.querySelector('.naj-graph-svg');
        this.nodesLayer = this.el.querySelector('.naj-graph-nodes');
        this.hintEl = this.el.querySelector('[data-g-hint]');
    }

    #applyTransform() {
        this.stage.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.pan.z})`;
    }

    #updateHint() {
        if (!this.hintEl) return;
        if (this.linkFrom) {
            const src = this.nodesById.get(this.linkFrom);
            this.hintEl.textContent = `Conectando a partir de "${src?.title ?? ''}" — clique em outro nódulo (ou Esc para cancelar).`;
            this.hintEl.classList.add('is-linking');
        } else {
            this.hintEl.textContent = this.isGM
                ? 'Arraste os nódulos livremente · clique no elo para conectar · clique no rótulo da linha para editar.'
                : 'Arraste o fundo para mover · use a roda do mouse para zoom · clique num nódulo para abrir o dossiê.';
            this.hintEl.classList.remove('is-linking');
        }
    }

    #renderAll() {
        this.#applyTransform();
        this.#updateHint();
        this.#renderNodes();
        this.#renderEdges();
    }

    #renderNodes() {
        this.nodesLayer.innerHTML = '';
        if (!this.view.nodes.length) {
            this.nodesLayer.innerHTML = `<div class="naj-graph-empty">Nenhum nódulo no quadro ainda.${this.isGM ? ' Use "Adicionar dossiê" ou "Organizar todos".' : ''}</div>`;
            return;
        }
        for (const n of this.nodesById.values()) {
            const card = this.root.ownerDocument.createElement('div');
            card.className = `naj-node${!n.visible ? ' is-hidden' : ''}${this.linkFrom === n.id ? ' is-link-src' : ''}`;
            card.dataset.nodeId = n.id;
            card.dataset.dossierId = n.dossierId;
            card.style.left = `${n.x}px`;
            card.style.top = `${n.y}px`;
            card.style.setProperty('--node-accent', n.factionColor || '#d9a25a');
            const img = n.image
                ? `<img class="naj-node-img" src="${esc(n.image)}" alt="" draggable="false">`
                : `<span class="naj-node-img naj-node-noimg"><i class="fa-solid fa-user-ninja" aria-hidden="true"></i></span>`;
            const gmBtns = this.isGM
                ? `<div class="naj-node-tools">
                     <button type="button" class="naj-node-btn" data-g="link" data-node="${esc(n.id)}" title="Conectar a outro nódulo"><i class="fa-solid fa-link" aria-hidden="true"></i></button>
                     <button type="button" class="naj-node-btn naj-node-del" data-g="removeNode" data-node="${esc(n.id)}" title="Remover do quadro"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
                   </div>`
                : '';
            card.innerHTML = `
              <div class="naj-node-bar"></div>
              <div class="naj-node-main">
                ${img}
                <div class="naj-node-info">
                  <strong class="naj-node-title">${esc(n.title)}</strong>
                  ${n.factionName ? `<span class="naj-node-sub">${esc(n.factionName)}</span>` : ''}
                  ${n.statusLabel ? `<span class="naj-node-status">${esc(n.statusLabel)}</span>` : ''}
                </div>
              </div>
              <div class="naj-node-foot">
                <button type="button" class="naj-node-open" data-g="openDossier" data-dossier="${esc(n.dossierId)}"><i class="fa-solid fa-id-card" aria-hidden="true"></i> Dossiê</button>
                ${gmBtns}
              </div>`;
            this.nodesLayer.appendChild(card);
        }
    }

    #renderEdges() {
        const NS = 'http://www.w3.org/2000/svg';
        this.svg.innerHTML = '';
        for (const e of this.view.edges) {
            const a = this.nodesById.get(e.from);
            const b = this.nodesById.get(e.to);
            if (!a || !b) continue;
            const ax = a.x + NODE_W / 2;
            const ay = a.y + NODE_H / 2;
            const bx = b.x + NODE_W / 2;
            const by = b.y + NODE_H / 2;
            const mx = (ax + bx) / 2;
            const my = (ay + by) / 2;
            const dx = bx - ax;
            const dy = by - ay;
            const len = Math.hypot(dx, dy) || 1;
            const bend = Math.min(48, len * 0.14);
            const cx = mx - (dy / len) * bend;
            const cy = my + (dx / len) * bend;

            const path = this.root.ownerDocument.createElementNS(NS, 'path');
            path.setAttribute('d', `M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}`);
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke', e.color || '#d9a25a');
            path.setAttribute('stroke-width', '2.5');
            if (!e.visible) path.setAttribute('stroke-dasharray', '6 5');
            path.setAttribute('opacity', e.visible ? '0.9' : '0.5');
            this.svg.appendChild(path);

            // Rótulo no ponto médio da curva
            const lx = 0.25 * ax + 0.5 * cx + 0.25 * bx;
            const ly = 0.25 * ay + 0.5 * cy + 0.25 * by;
            const fo = this.root.ownerDocument.createElementNS(NS, 'foreignObject');
            fo.setAttribute('x', String(lx - 80));
            fo.setAttribute('y', String(ly - 15));
            fo.setAttribute('width', '160');
            fo.setAttribute('height', '30');
            const label = e.label || (this.isGM ? 'Conexão' : '');
            if (label) {
                const tag = this.isGM ? 'button' : 'span';
                fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="naj-edge-wrap"><${tag} ${this.isGM ? `type="button" data-g="editEdge" data-edge="${esc(e.id)}"` : ''} class="naj-edge-pill${!e.visible ? ' is-hidden' : ''}" style="--edge-color:${esc(e.color)}">${!e.visible ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i> ' : ''}${esc(label)}</${tag}></div>`;
                this.svg.appendChild(fo);
            }
        }
    }

    #bind() {
        this.#onClick = (ev) => {
            const btn = ev.target.closest('[data-g]');
            if (btn) {
                const act = btn.dataset.g;
                if (act === 'addNode') return this.callbacks.onAddNode?.();
                if (act === 'autoLayout') return this.callbacks.onAutoLayout?.();
                if (act === 'fit') return this.#fit();
                if (act === 'openDossier') return this.callbacks.onOpenDossier?.(btn.dataset.dossier);
                if (act === 'removeNode') return this.callbacks.onRemoveNode?.(btn.dataset.node);
                if (act === 'editEdge') return this.callbacks.onEditEdge?.(btn.dataset.edge);
                if (act === 'link') {
                    this.linkFrom = this.linkFrom === btn.dataset.node ? '' : btn.dataset.node;
                    this.#renderNodes();
                    this.#updateHint();
                    return;
                }
            }
            // Se estiver no modo de conexão e clicar em outro nódulo, cria a conexão!
            if (this.linkFrom) {
                const card = ev.target.closest('.naj-node');
                if (card && card.dataset.nodeId && card.dataset.nodeId !== this.linkFrom) {
                    const from = this.linkFrom;
                    const to = card.dataset.nodeId;
                    this.linkFrom = '';
                    this.#renderNodes();
                    this.#updateHint();
                    this.callbacks.onCreateEdge?.(from, to);
                }
            }
        };

        this.#onPointerDown = (ev) => {
            if (ev.button !== 0 || ev.target.closest('button')) return;
            const card = ev.target.closest('.naj-node');
            if (card && this.isGM && !this.linkFrom) {
                const id = card.dataset.nodeId;
                const node = this.nodesById.get(id);
                if (!node) return;
                ev.preventDefault();
                const startX = ev.clientX;
                const startY = ev.clientY;
                const origX = node.x;
                const origY = node.y;
                let moved = false;
                const onMove = (m) => {
                    const dx = (m.clientX - startX) / this.pan.z;
                    const dy = (m.clientY - startY) / this.pan.z;
                    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
                    node.x = Math.round(origX + dx);
                    node.y = Math.round(origY + dy);
                    card.style.left = `${node.x}px`;
                    card.style.top = `${node.y}px`;
                    this.#renderEdges();
                };
                const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    if (moved) this.callbacks.onMoveNode?.(id, node.x, node.y);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                return;
            }
            if (!card) {
                ev.preventDefault();
                const startX = ev.clientX;
                const startY = ev.clientY;
                const origX = this.pan.x;
                const origY = this.pan.y;
                const onMove = (m) => {
                    this.pan.x = Math.round(origX + (m.clientX - startX));
                    this.pan.y = Math.round(origY + (m.clientY - startY));
                    this.#applyTransform();
                };
                const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    this.callbacks.onPanChange?.({ ...this.pan });
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
            }
        };

        this.#onWheel = (ev) => {
            ev.preventDefault();
            const factor = ev.deltaY < 0 ? 1.1 : 0.9;
            this.pan.z = Math.max(0.45, Math.min(1.8, Number((this.pan.z * factor).toFixed(2))));
            this.#applyTransform();
            this.callbacks.onPanChange?.({ ...this.pan });
        };

        this.el.addEventListener('click', this.#onClick);
        this.viewport.addEventListener('pointerdown', this.#onPointerDown);
        this.viewport.addEventListener('wheel', this.#onWheel, { passive: false });
    }

    #fit() {
        this.pan = { x: 0, y: 0, z: 1 };
        this.#applyTransform();
        this.callbacks.onPanChange?.({ ...this.pan });
    }

    #onClick;
    #onPointerDown;
    #onWheel;

    destroy() {
        this.el?.removeEventListener('click', this.#onClick);
        this.viewport?.removeEventListener('pointerdown', this.#onPointerDown);
        this.viewport?.removeEventListener('wheel', this.#onWheel);
        this.el?.remove();
    }
}
