export const ATTRIBUTE_IDS = Object.freeze(['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']);
export const MAX_SLAYER_LEVEL = 20;
export const MAX_NATURAL_ATTRIBUTE = 7;
export const ORIGINS = Object.freeze({
    origem_artista_marcial: {
        name: 'Artista Marcial',
        d12: 1,
        pdv: 16,
        pdr: 10,
        hab1: 'Corpo de Diamante',
        hab6: 'Oito Portões',
    },
    origem_civilizado: {
        name: 'Civilizado',
        d12: 2,
        pdv: 10,
        pdr: 5,
        hab1: 'Rede de Informantes',
        hab6: 'Controle de Multidão',
    },
    origem_corsario: {
        name: 'Corsário',
        d12: 3,
        pdv: 14,
        pdr: 7,
        hab1: 'Jūken-Ryū',
        hab6: 'Pólvora',
    },
    origem_criado_ex_hashira: {
        name: 'Criado por Ex-Hashira',
        d12: 4,
        pdv: 12,
        pdr: 9,
        hab1: 'Memória do Mestre',
        hab6: 'Forma Secreta',
    },
    origem_descendente_perdido: {
        name: 'Descendente Perdido',
        d12: 5,
        pdv: 12,
        pdr: 10,
        hab1: 'Ressonância Sanguínea',
        hab6: 'Marca Latente',
    },
    origem_estrangeiro: {
        name: 'Estrangeiro',
        d12: 6,
        pdv: 13,
        pdr: 8,
        hab1: 'Ritmo Desconhecido',
        hab6: 'Adaptação Cultural',
    },
    origem_isolado: {
        name: 'Isolado',
        d12: 7,
        pdv: 16,
        pdr: 4,
        hab1: 'Pele Grossa',
        hab6: 'Segundo Fôlego',
    },
    origem_militar: {
        name: 'Militar',
        d12: 8,
        pdv: 13,
        pdr: 6,
        hab1: 'Ordem de Campo',
        hab6: 'Fogo de Cobertura',
    },
    origem_monge: {
        name: 'Monge',
        d12: 9,
        pdv: 12,
        pdr: 14,
        hab1: 'Chama Interna',
        hab6: 'Mantra de Proteção',
    },
    origem_ninja: {
        name: 'Ninja',
        d12: 10,
        pdv: 13,
        pdr: 14,
        hab1: 'Passo Fantasma',
        hab6: 'Ponto Cego',
    },
    origem_samurai: {
        name: 'Samurai',
        d12: 11,
        pdv: 14,
        pdr: 6,
        hab1: 'Bushidō',
        hab6: 'Iaidō',
    },
    origem_tsuguko: {
        name: 'Tsuguko',
        d12: 12,
        pdv: 12,
        pdr: 16,
        hab1: 'Herança Viva',
        hab6: 'Sucessão Perfeita',
    },
});
/** Habilidades Especiais (Dom do Sangue), 1d100 table from Habilidades Especiais.md. */
export const GIFTS = Object.freeze({
    sem_habilidade: {
        name: 'Sem Habilidade',
        roll: [1, 25],
    },
    tato_sensitivo: {
        name: 'Tato Sensitivo',
        roll: [26, 36],
    },
    audicao_sobrenatural: {
        name: 'Audição Sobrenatural',
        roll: [37, 47],
    },
    visao_agucada: {
        name: 'Visão Aguçada',
        roll: [48, 58],
    },
    olfato_sobrenatural: {
        name: 'Olfato Sobrenatural',
        roll: [59, 69],
    },
    metamorfose_carnivora: {
        name: 'Metamorfose Carnívora',
        roll: [70, 80],
    },
    tsuyoi: {
        name: 'Tsuyoi',
        roll: [81, 91],
    },
    marechi: {
        name: 'Marechi',
        roll: [92, 98],
    },
    oketsu: {
        name: 'Ōketsu',
        roll: [99],
    },
    marca_do_destino: {
        name: 'Marca do Destino',
        roll: [100],
    },
});
/**
 * Display label of a catalog id. A stored id that is no longer in the catalog (e.g. a removed
 * vanilla Origin or Gift on an older sheet) is shown as is, so the GM can see what to re-choose.
 */
export function catalogLabel(catalog, id) {
    if (!id) return '';
    return Object.hasOwn(catalog, id) ? catalog[id].name : `${id} (fora do catálogo)`;
}
/**
 * Options for a catalog <select>. When the stored id is not in the catalog it is kept as a selected
 * option, so a form submit (submitOnChange) does not silently erase it before the GM re-chooses.
 */
export function catalogChoices(catalog, selectedId) {
    const options = Object.entries(catalog).map(([id, entry]) => ({
        id,
        name: entry.name,
        selected: id === selectedId,
    }));
    if (selectedId && !Object.hasOwn(catalog, selectedId)) {
        options.unshift({
            id: selectedId,
            name: catalogLabel(catalog, selectedId),
            selected: true,
            legacy: true,
        });
    }
    return options;
}
export function originMilestones(origin, level) {
    if (!origin) return [];
    return [
        {
            level: 1,
            name: origin.hab1,
            effect: origin.effect1,
        },
        {
            level: 6,
            name: origin.hab6,
            effect: origin.effect6,
        },
        ...(origin.milestones ?? []),
    ]
        .sort((a, b) => a.level - b.level)
        .map((entry) => ({
            ...entry,
            unlocked: level >= entry.level,
        }));
}
export function classRank(level) {
    if (level >= 12) return 'SS';
    if (level >= 11) return 'S';
    if (level >= 8) return 'A';
    if (level >= 6) return 'B';
    if (level >= 4) return 'C';
    return null;
}
export function snapshotLevel(level) {
    if (level >= 19) return 19;
    if (level >= 15) return 15;
    if (level >= 13) return 13;
    if (level >= 7) return 7;
    if (level >= 3) return 3;
    return 1;
}
/** +1 on a permanent attribute, capped at the natural limit (7). Invalid ids are ignored. */
function addAttributeGain(snapshot, id) {
    if (!ATTRIBUTE_IDS.includes(id)) return;
    if (snapshot[id] < MAX_NATURAL_ATTRIBUTE) snapshot[id] += 1;
}
/**
 * Attribute snapshots: 1, 3, 7, 13, 15, 19. Snapshot 13 is identical to 7 unless `gain13` is set.
 * No homebrew rule grants a level-13 gain; the slot stays for sheets that already stored one
 * (a removed vanilla Origin used it) and keeps gain15/gain19 in their positions.
 */
export function attributeSnapshots(
    base,
    gain3 = '',
    gain7 = '',
    gain13 = '',
    gain15 = '',
    gain19 = ''
) {
    const s1 = Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, Number(base?.[id]) || 0]));
    const s3 = {
        ...s1,
    };
    addAttributeGain(s3, gain3);
    const s7 = {
        ...s3,
    };
    addAttributeGain(s7, gain7);
    const s13 = {
        ...s7,
    };
    addAttributeGain(s13, gain13);
    const s15 = {
        ...s13,
    };
    addAttributeGain(s15, gain15);
    const s19 = {
        ...s15,
    };
    addAttributeGain(s19, gain19);
    return {
        1: s1,
        3: s3,
        7: s7,
        13: s13,
        15: s15,
        19: s19,
    };
}
export function currentAttributes(level, snapshots) {
    return {
        ...snapshots[snapshotLevel(level)],
    };
}
export function giftBonusPerLevel(gift, level) {
    const pdv = gift === 'tsuyoi' ? (level >= 12 ? 4 : level >= 6 ? 3 : 2) : 0;
    const pdr = gift === 'marechi' ? 1 : gift === 'oketsu' ? 2 : 0;
    return {
        pdv,
        pdr,
    };
}
export function slayerMaxResources({
    level,
    origin,
    snapshots,
    gift = '',
    level14 = '',
    level20 = '',
    mb2d6 = 0,
}) {
    const o = typeof origin === 'string' ? ORIGINS[origin] : origin;
    if (!o)
        return {
            pdv: null,
            pdr: null,
        };
    const n = Math.max(1, Math.min(MAX_SLAYER_LEVEL, Math.trunc(Number(level) || 1)));
    const hab = giftBonusPerLevel(gift, n);
    let pdv = 0;
    let pdr = 0;
    for (let i = 1; i <= n; i++) {
        const snap = snapshots[snapshotLevel(i)] ?? snapshots[7] ?? snapshots[3] ?? snapshots[1];
        pdv += o.pdv + snap.vit + hab.pdv;
        pdr += (i === 1 ? o.pdr : 1) + snap.fdv + hab.pdr;
    }
    // Mestre de Batalha Rank S (§6.4): 2d6 rolled once (stored), flat on the PDV maximum — never per level.
    pdv += Math.trunc(Number(mb2d6)) || 0;
    // Level 14 and 20 capstones are separate permanent choices; each uses its own snapshot.
    if (n >= 14) {
        const s13 = snapshots[13] ?? snapshots[7];
        if (level14 === 'pdv') pdv += s13.vit * 3;
        if (level14 === 'pdr') pdr += s13.fdv * 2;
    }
    // Level 16/18 fixed one-time bonuses use the level-15 snapshot (before the level-19 +1).
    if (n >= 16) pdv += (snapshots[15] ?? snapshots[7]).vit * 2;
    if (n >= 18) pdr += (snapshots[15] ?? snapshots[7]).fdv * 2;
    if (n >= 20) {
        const s19 = snapshots[19] ?? snapshots[15] ?? snapshots[7];
        if (level20 === 'pdv') pdv += s19.vit * 3;
        if (level20 === 'pdr') pdr += s19.fdv * 2;
    }
    return {
        pdv,
        pdr,
    };
}
export function folegoMax(fdv) {
    return 2 + (Number(fdv) || 0);
}
/** Normal movement (local rule): 7m + DEX; Corpo Temperado adds 3m from level 15. */
export function movementMeters(dex, level) {
    return 7 + (Number(dex) || 0) + (Number(level) >= 15 ? 3 : 0);
}
