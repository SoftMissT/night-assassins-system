// Quadro de Conexões (Canvas e Nódulos) dos Dossiês no Diário J.
// Puro: sem globals do Foundry. Filtra dossiês e conexões ocultas para jogadores.

export const EDGE_COLORS = Object.freeze([
    { id: '#b40d19', label: 'Carmesim (Inimigo / Rival)' },
    { id: '#d9a25a', label: 'Ouro (Vínculo / Mestre)' },
    { id: '#48c7ad', label: 'Jade (Aliado / Família)' },
    { id: '#8e55c7', label: 'Violeta (Mistério / Pacto)' },
    { id: '#8b95a5', label: 'Cinza (Neutro / Suspeita)' },
]);

const VALID_COLORS = new Set(EDGE_COLORS.map((c) => c.id));
const clampCoord = (v, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : fallback;
};

export function normalizeGraph(raw) {
    const nodes = [];
    const seenDossier = new Set();
    for (const n of Array.isArray(raw?.nodes) ? raw.nodes : []) {
        const id = String(n?.id ?? '').trim();
        const dossierId = String(n?.dossierId ?? '').trim();
        if (!id || !dossierId || seenDossier.has(dossierId)) continue;
        seenDossier.add(dossierId);
        nodes.push({
            id,
            dossierId,
            x: clampCoord(n.x, 120),
            y: clampCoord(n.y, 120),
        });
    }
    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges = [];
    const seenEdge = new Set();
    for (const e of Array.isArray(raw?.edges) ? raw.edges : []) {
        const id = String(e?.id ?? '').trim();
        const from = String(e?.from ?? '').trim();
        const to = String(e?.to ?? '').trim();
        if (!id || !from || !to || from === to || !nodeIds.has(from) || !nodeIds.has(to) || seenEdge.has(id)) continue;
        seenEdge.add(id);
        edges.push({
            id,
            from,
            to,
            label: String(e?.label ?? '').trim().slice(0, 60),
            color: VALID_COLORS.has(e?.color) ? e.color : EDGE_COLORS[1].id,
            visible: e?.visible !== false,
        });
    }
    return { nodes, edges };
}

export function addGraphNode(raw, dossierId, { id = '', x = null, y = null } = {}) {
    const g = normalizeGraph(raw);
    const dId = String(dossierId ?? '').trim();
    if (!dId || g.nodes.some((n) => n.dossierId === dId)) return g;
    const idx = g.nodes.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    return {
        ...g,
        nodes: [
            ...g.nodes,
            {
                id: String(id || `n_${dId}`).trim(),
                dossierId: dId,
                x: x == null ? 100 + col * 240 : clampCoord(x, 100),
                y: y == null ? 90 + row * 220 : clampCoord(y, 90),
            },
        ],
    };
}

export function moveGraphNode(raw, nodeId, x, y) {
    const g = normalizeGraph(raw);
    return {
        ...g,
        nodes: g.nodes.map((n) => (n.id === nodeId ? { ...n, x: clampCoord(x, n.x), y: clampCoord(y, n.y) } : n)),
    };
}

export function removeGraphNode(raw, nodeId) {
    const g = normalizeGraph(raw);
    return {
        nodes: g.nodes.filter((n) => n.id !== nodeId),
        edges: g.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
    };
}

export function addGraphEdge(raw, { id = '', from = '', to = '', label = '', color = EDGE_COLORS[1].id, visible = true } = {}) {
    const g = normalizeGraph(raw);
    const f = String(from ?? '').trim();
    const t = String(to ?? '').trim();
    if (!id || !f || !t || f === t) return g;
    if (!g.nodes.some((n) => n.id === f) || !g.nodes.some((n) => n.id === t)) return g;
    return {
        ...g,
        edges: [
            ...g.edges,
            {
                id: String(id).trim(),
                from: f,
                to: t,
                label: String(label ?? '').trim().slice(0, 60),
                color: VALID_COLORS.has(color) ? color : EDGE_COLORS[1].id,
                visible: visible !== false,
            },
        ],
    };
}

export function updateGraphEdge(raw, edgeId, patch = {}) {
    const g = normalizeGraph(raw);
    return {
        ...g,
        edges: g.edges.map((e) => {
            if (e.id !== edgeId) return e;
            return {
                ...e,
                label: patch.label !== undefined ? String(patch.label ?? '').trim().slice(0, 60) : e.label,
                color: patch.color !== undefined && VALID_COLORS.has(patch.color) ? patch.color : e.color,
                visible: patch.visible !== undefined ? Boolean(patch.visible) : e.visible,
            };
        }),
    };
}

export function removeGraphEdge(raw, edgeId) {
    const g = normalizeGraph(raw);
    return {
        ...g,
        edges: g.edges.filter((e) => e.id !== edgeId),
    };
}

/** Adiciona todos os dossiês ainda fora do quadro e organiza em grade limpa. */
export function autoLayoutGraph(raw, dossiers = [], idFactory = (dId) => `n_${dId}`) {
    let g = normalizeGraph(raw);
    for (const d of dossiers ?? []) {
        if (!d?.id) continue;
        if (!g.nodes.some((n) => n.dossierId === d.id)) {
            g = addGraphNode(g, d.id, { id: idFactory(d.id) });
        }
    }
    const cols = Math.max(2, Math.min(5, Math.ceil(Math.sqrt(g.nodes.length || 1))));
    return {
        ...g,
        nodes: g.nodes.map((n, idx) => ({
            ...n,
            x: 80 + (idx % cols) * 240,
            y: 80 + Math.floor(idx / cols) * 220,
        })),
    };
}

/**
 * Monta a visão do quadro para renderização:
 * - Jogadores só recebem nódulos de dossiês visíveis e conexões visíveis cujas duas pontas são visíveis.
 * - Respeita `fieldVis.title` (mostra '???' para jogador quando o nome está oculto).
 */
export function graphView(raw, dossiers = [], { isGM = false, factions = [] } = {}) {
    const g = normalizeGraph(raw);
    const byId = new Map((dossiers ?? []).map((d) => [d.id, d]));
    const factionMap = new Map((factions ?? []).map((f) => [f.id, f]));

    const nodes = [];
    for (const n of g.nodes) {
        const d = byId.get(n.dossierId);
        if (!d) continue;
        if (!isGM && !d.visible) continue;
        const fac = factionMap.get(d.factionId);
        const titleVisible = isGM || d.fieldVis?.title !== false;
        nodes.push({
            ...n,
            title: titleVisible ? d.title || 'Sem nome' : '???',
            image: d.image || '',
            statusLabel: isGM || d.fieldVis?.status !== false ? d.statusLabel || '' : '',
            factionName: fac?.name ?? '',
            factionColor: fac?.color ?? '#d9a25a',
            visible: Boolean(d.visible),
        });
    }
    const visibleIds = new Set(nodes.map((n) => n.id));
    const edges = g.edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to) && (isGM || e.visible));
    const unplaced = (dossiers ?? [])
        .filter((d) => (isGM || d.visible) && !g.nodes.some((n) => n.dossierId === d.id))
        .map((d) => ({ id: d.id, title: d.title || 'Sem nome' }));
    return { nodes, edges, unplaced, colors: EDGE_COLORS };
}
