export const FORJADO_ID = 'metal_06';
export const FORJA_FINAL_ID = 'metal_09';
export const ACERTOS_FORJADOS = 'acertos-forjados';
export const FORJADO_TURNOS = 8;
export const FORJADO_LIMITE = 4;

const PATAMARES = [
    { for: 0, fdv: 0 },
    { for: 1, fdv: 0 },
    { for: 1, fdv: 1 },
    { for: 2, fdv: 1 },
    { for: 2, fdv: 2 },
];

export function acertosForjados(resources) {
    return Math.max(0, Math.min(FORJADO_LIMITE, Math.trunc(Number(resources?.[ACERTOS_FORJADOS]) || 0)));
}

export function novaForja(combate = '', ativacao = '') {
    return { combate, ativacao, turnos: ativacao ? FORJADO_TURNOS : 0, confirmados: [] };
}

export function bonusForjado(forja, resources) {
    return PATAMARES[forja?.turnos > 0 ? acertosForjados(resources) : 0];
}

export function magnetismoAtivo(attributes) {
    return Number(attributes?.for) >= 6 || Number(attributes?.vit) >= 6;
}
