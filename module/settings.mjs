import { PACTO_ALLY_CAP_DEFAULT } from './core/pacto.mjs';
import { TRADE_VISIBILITY } from './core/trade.mjs';
const SYSTEM_ID = 'night-assassins';
/** Lê uma setting sem lançar erro quando ela não foi registrada (o Foundry lança para chave desconhecida). */
function readSetting(key, fallback) {
    try {
        return globalThis.game?.settings?.get?.(SYSTEM_ID, key) ?? fallback;
    } catch {
        return fallback;
    }
}
/**
 * As duas funções de registro são chamadas no init: registerSettings() registra criticalFloor;
 * registerPactoSettings() registra as settings do Pacto (regra do operador).
 * Atenção: criticalFloor só tem efeito via services/combat-service.mjs, ainda não ligado ao sistema
 * (apps/combat-actions.mjs usa lógica própria de crítico).
 */
export function registerPactoSettings() {
    if (typeof globalThis.game?.settings?.register !== 'function') return;
    globalThis.game.settings.register(SYSTEM_ID, 'pactoAnimationOnActivate', {
        name: 'Animação da Urna ao chamar o Demônio pelo nome',
        hint: 'Desligado por padrão: a ativação é gratuita e frequente. Ligado, o vídeo da Urna toca em todos os clientes a cada chamada.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
    });
    globalThis.game.settings.register(SYSTEM_ID, 'pactoAnimationOnStage', {
        name: 'Animação da Urna nos marcos do Pacto',
        hint: 'Toca o vídeo ao avançar para a Primeira Liberação ou a Liberação Verdadeira, e ao atingir a Possessão Total (fase 3). O aviso de segurança de mesa da fase 3 não depende desta opção.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
    });
    globalThis.game.settings.register(SYSTEM_ID, 'pactoAllyCap', {
        name: 'Teto de aliados na Disputa de Vontades',
        hint: 'Quantos aliados podem contribuir (+2 cada) em uma Disputa. Cada aliado conta uma vez por cena; o Mestre confere.',
        scope: 'world',
        config: true,
        type: Number,
        default: PACTO_ALLY_CAP_DEFAULT,
        range: {
            min: 0,
            max: 10,
            step: 1,
        },
    });
}
export function pactoAnimationOnActivate() {
    return readSetting('pactoAnimationOnActivate', false) === true;
}
export function pactoAnimationOnStage() {
    return readSetting('pactoAnimationOnStage', true) === true;
}
/** Teto de aliados; `??` (não `||`) para que o valor 0 seja respeitado. */
export function pactoAllyCap() {
    const n = Number(readSetting('pactoAllyCap', PACTO_ALLY_CAP_DEFAULT));
    return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : PACTO_ALLY_CAP_DEFAULT;
}
/** Moeda do mundo padrão (dinheiro da mesa, separado da Moeda de Honra). */
export const CURRENCY_DEFAULT = Object.freeze({
    name: 'Iene',
    symbol: '¥',
});
/** Presets de moedas reais do mundo com nome em português e símbolo oficial. */
export const WORLD_CURRENCY_PRESETS = Object.freeze({
    custom: { name: '', symbol: '', label: 'Personalizada (usar nome e símbolo abaixo)' },
    jpy: { name: 'Iene', symbol: '¥', label: 'Iene Japonês (¥ · JPY)' },
    krw: { name: 'Won', symbol: '₩', label: 'Won Sul-Coreano (₩ · KRW)' },
    brl: { name: 'Real', symbol: 'R$', label: 'Real Brasileiro (R$ · BRL)' },
    usd: { name: 'Dólar', symbol: 'US$', label: 'Dólar Americano (US$ · USD)' },
    eur: { name: 'Euro', symbol: '€', label: 'Euro (€ · EUR)' },
    gbp: { name: 'Libra', symbol: '£', label: 'Libra Esterlina (£ · GBP)' },
    cny: { name: 'Yuan', symbol: 'CN¥', label: 'Yuan Chinês / Renminbi (CN¥ · CNY)' },
    twd: { name: 'Novo Dólar Taiwanês', symbol: 'NT$', label: 'Novo Dólar Taiwanês (NT$ · TWD)' },
    hkd: { name: 'Dólar de Hong Kong', symbol: 'HK$', label: 'Dólar de Hong Kong (HK$ · HKD)' },
    sgd: { name: 'Dólar de Singapura', symbol: 'S$', label: 'Dólar de Singapura (S$ · SGD)' },
    cad: { name: 'Dólar Canadense', symbol: 'C$', label: 'Dólar Canadense (C$ · CAD)' },
    aud: { name: 'Dólar Australiano', symbol: 'A$', label: 'Dólar Australiano (A$ · AUD)' },
    nzd: { name: 'Dólar Neozelandês', symbol: 'NZ$', label: 'Dólar Neozelandês (NZ$ · NZD)' },
    chf: { name: 'Franco Suíço', symbol: 'CHF', label: 'Franco Suíço (CHF)' },
    ars: { name: 'Peso Argentino', symbol: 'ARS$', label: 'Peso Argentino (ARS$ · ARS)' },
    mxn: { name: 'Peso Mexicano', symbol: 'MX$', label: 'Peso Mexicano (MX$ · MXN)' },
    clp: { name: 'Peso Chileno', symbol: 'CLP$', label: 'Peso Chileno (CLP$ · CLP)' },
    cop: { name: 'Peso Colombiano', symbol: 'COL$', label: 'Peso Colombiano (COL$ · COP)' },
    pen: { name: 'Sol Peruano', symbol: 'S/', label: 'Sol Peruano (S/ · PEN)' },
    uyu: { name: 'Peso Uruguaio', symbol: '$U', label: 'Peso Uruguaio ($U · UYU)' },
    pyg: { name: 'Guarani', symbol: '₲', label: 'Guarani Paraguaio (₲ · PYG)' },
    bob: { name: 'Boliviano', symbol: 'Bs', label: 'Boliviano (Bs · BOB)' },
    inr: { name: 'Rúpia Indiana', symbol: '₹', label: 'Rúpia Indiana (₹ · INR)' },
    thb: { name: 'Baht', symbol: '฿', label: 'Baht Tailandês (฿ · THB)' },
    vnd: { name: 'Dong', symbol: '₫', label: 'Dong Vietnamita (₫ · VND)' },
    php: { name: 'Peso Filipino', symbol: '₱', label: 'Peso Filipino (₱ · PHP)' },
    idr: { name: 'Rúpia Indonésia', symbol: 'Rp', label: 'Rúpia Indonésia (Rp · IDR)' },
    myr: { name: 'Ringgit', symbol: 'RM', label: 'Ringgit Malaio (RM · MYR)' },
    pkr: { name: 'Rúpia Paquistanesa', symbol: '₨', label: 'Rúpia Paquistanesa (₨ · PKR)' },
    bdt: { name: 'Taka', symbol: '৳', label: 'Taka de Bangladesh (৳ · BDT)' },
    rub: { name: 'Rublo', symbol: '₽', label: 'Rublo Russo (₽ · RUB)' },
    try: { name: 'Lira Turca', symbol: '₺', label: 'Lira Turca (₺ · TRY)' },
    pln: { name: 'Zlóti', symbol: 'zł', label: 'Zlóti Polonês (zł · PLN)' },
    sek: { name: 'Coroa Sueca', symbol: 'kr', label: 'Coroa Sueca (kr · SEK)' },
    nok: { name: 'Coroa Norueguesa', symbol: 'kr', label: 'Coroa Norueguesa (kr · NOK)' },
    dkk: { name: 'Coroa Dinamarquesa', symbol: 'kr', label: 'Coroa Dinamarquesa (kr · DKK)' },
    czk: { name: 'Coroa Tcheca', symbol: 'Kč', label: 'Coroa Tcheca (Kč · CZK)' },
    huf: { name: 'Forint', symbol: 'Ft', label: 'Forint Húngaro (Ft · HUF)' },
    ron: { name: 'Leu Romeno', symbol: 'lei', label: 'Leu Romeno (lei · RON)' },
    uah: { name: 'Hryvnia', symbol: '₴', label: 'Hryvnia Ucraniana (₴ · UAH)' },
    aed: { name: 'Dirham', symbol: 'د.إ', label: 'Dirham dos Emirados (د.إ · AED)' },
    sar: { name: 'Riyal Saudita', symbol: '﷼', label: 'Riyal Saudita (﷼ · SAR)' },
    ils: { name: 'Novo Shekel', symbol: '₪', label: 'Novo Shekel Israelense (₪ · ILS)' },
    egp: { name: 'Libra Egípcia', symbol: 'E£', label: 'Libra Egípcia (E£ · EGP)' },
    zar: { name: 'Rand', symbol: 'R', label: 'Rand Sul-Africano (R · ZAR)' },
    ngn: { name: 'Naira', symbol: '₦', label: 'Naira Nigeriana (₦ · NGN)' },
    kes: { name: 'Xelim Queniano', symbol: 'KSh', label: 'Xelim Queniano (KSh · KES)' },
    mad: { name: 'Dirham Marroquino', symbol: 'MAD', label: 'Dirham Marroquino (MAD)' },
    aoa: { name: 'Kwanza', symbol: 'Kz', label: 'Kwanza Angolano (Kz · AOA)' },
    mzn: { name: 'Metical', symbol: 'MT', label: 'Metical Moçambicano (MT · MZN)' },
    cve: { name: 'Escudo Cabo-Verdiano', symbol: 'Esc', label: 'Escudo Cabo-Verdiano (Esc · CVE)' },
});
const CURRENCY_PRESET_CHOICES = Object.freeze(
    Object.fromEntries(Object.entries(WORLD_CURRENCY_PRESETS).map(([k, v]) => [k, v.label]))
);
/** Fichas Slayer abertas e o Diário J se redesenham quando a moeda muda (todos os clientes, pela setting de mundo). */
function refreshCurrencyViews() {
    for (const actor of globalThis.game?.actors ?? []) {
        if (actor.type === 'slayer' && actor.sheet?.rendered) actor.sheet.render(false);
    }
    globalThis.Hooks?.callAll?.('nasCurrencyChanged');
}
/**
 * Moeda do mundo: se um preset real estiver escolhido, usa nome e símbolo dele; em "Personalizada" (padrão),
 * lê `currencyName` e `currencySymbol` (padrão Iene ¥). Texto vazio ou só espaços volta ao padrão.
 */
export function worldCurrency() {
    const presetKey = String(readSetting('currencyPreset', 'custom') ?? 'custom');
    const preset = presetKey !== 'custom' ? WORLD_CURRENCY_PRESETS[presetKey] : null;
    if (preset) {
        return {
            name: preset.name,
            symbol: preset.symbol,
        };
    }
    const name =
        String(readSetting('currencyName', CURRENCY_DEFAULT.name) ?? '').trim() ||
        CURRENCY_DEFAULT.name;
    const symbol =
        String(readSetting('currencySymbol', CURRENCY_DEFAULT.symbol) ?? '').trim() ||
        CURRENCY_DEFAULT.symbol;
    return {
        name,
        symbol,
    };
}
/** Settings gerais do sistema: piso de crítico e moeda do mundo. */
export function registerSettings() {
    if (typeof globalThis.game?.settings?.register !== 'function') return;
    globalThis.game.settings.register(SYSTEM_ID, 'criticalFloor', {
        name: 'Piso mundial de crítico',
        hint: 'O GM pode impedir que qualquer arma tenha crítico abaixo deste valor.',
        scope: 'world',
        config: true,
        type: Number,
        default: 1,
        range: {
            min: 1,
            max: 20,
            step: 1,
        },
    });
    globalThis.game.settings.register(SYSTEM_ID, 'currencyPreset', {
        name: 'Moeda do mundo (preset)',
        hint: 'Escolha uma moeda real com nome e símbolo já configurados, ou deixe em "Personalizada" para usar os campos abaixo. A Moeda de Honra não muda.',
        scope: 'world',
        config: true,
        type: String,
        choices: CURRENCY_PRESET_CHOICES,
        default: 'custom',
        onChange: (value) => {
            const preset = value !== 'custom' ? WORLD_CURRENCY_PRESETS[value] : null;
            if (preset && globalThis.game?.user?.isGM && typeof globalThis.game?.settings?.set === 'function') {
                Promise.all([
                    globalThis.game.settings.set(SYSTEM_ID, 'currencyName', preset.name),
                    globalThis.game.settings.set(SYSTEM_ID, 'currencySymbol', preset.symbol),
                ]).catch(() => {});
            }
            refreshCurrencyViews();
        },
    });
    globalThis.game.settings.register(SYSTEM_ID, 'currencyName', {
        name: 'Nome da moeda do mundo',
        hint: 'Nome do dinheiro da mesa (ex.: Iene, Won, Dólar). Aparece no rótulo do dinheiro da ficha Slayer e no Diário J. A Moeda de Honra não muda.',
        scope: 'world',
        config: true,
        type: String,
        default: CURRENCY_DEFAULT.name,
        onChange: refreshCurrencyViews,
    });
    globalThis.game.settings.register(SYSTEM_ID, 'currencySymbol', {
        name: 'Símbolo da moeda do mundo',
        hint: 'Símbolo mostrado antes do valor (ex.: ¥, ₩, $).',
        scope: 'world',
        config: true,
        type: String,
        default: CURRENCY_DEFAULT.symbol,
        onChange: refreshCurrencyViews,
    });
    // Trocas entre fichas (apps/trade.mjs). O log é gravado só pelo Mestre ativo; o onChange redesenha o Diário J.
    globalThis.game.settings.register(SYSTEM_ID, 'tradeNeedsGmApproval', {
        name: 'Mestre aprova trocas de jogadores',
        hint: 'Ligado: quando um jogador envia para a ficha de outro jogador ou para um NPC, o Mestre confirma antes de a troca sair. Desligado (padrão): sai direto.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
    });
    globalThis.game.settings.register(SYSTEM_ID, 'tradeVisibility', {
        name: 'Aviso de troca no chat',
        hint: 'Público: todos veem "X enviou 2× Bandagem para Y". Sussurrado: só o Mestre e os donos das duas fichas.',
        scope: 'world',
        config: true,
        type: String,
        choices: {
            public: 'Público',
            whisper: 'Sussurrado (Mestre e donos)',
        },
        default: 'public',
    });
    // Relay de dano (apps/damage-relay.mjs): o jogador que não é dono do alvo pede ao Mestre ativo. Padrão ligado.
    globalThis.game.settings.register(SYSTEM_ID, 'damageRelayEnabled', {
        name: 'Jogadores aplicam dano pelo Mestre',
        hint: 'Ligado (padrão): quando um jogador aplica o dano do próprio card numa ficha que não é dele, o pedido vai ao Mestre ativo, que confere e aplica. Desligado: só o dono da ficha e o Mestre aplicam.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
    });
    // Versão do sistema já sincronizada nos compêndios do mundo (Macros e Armas). Oculta; só o GM grava.
    globalThis.game.settings.register(SYSTEM_ID, 'worldBootstrapVersion', {
        name: 'Versão sincronizada dos compêndios no mundo',
        hint: 'Uso interno: evita reimportar Macros e Armas a cada F5 enquanto a versão do sistema não mudar.',
        scope: 'world',
        config: false,
        type: String,
        default: '',
    });
    // Livro do relay: cada card aplicado a um alvo. Oculto; só o Mestre (dono do mundo) grava, antes de aplicar.
    globalThis.game.settings.register(SYSTEM_ID, 'damageLedger', {
        name: 'Registro de dano aplicado pelo relay',
        hint: 'Uso interno do relay de dano: cada card aplicado a um alvo fica marcado aqui.',
        scope: 'world',
        config: false,
        type: Object,
        default: {},
    });
    // Registro do Mestre: cópia dos pedidos de card (dano, Estabilizar, rolagem) feita na criação da mensagem. Só o Mestre
    // ativo grava; o relay compara com ele, não com as flags editáveis do card (core/damage-registry.mjs).
    globalThis.game.settings.register(SYSTEM_ID, 'damageRegistry', {
        name: 'Registro de pedidos de card',
        hint: 'Uso interno: cópia dos cards de dano e de Estabilizar feita pelo Mestre na criação.',
        scope: 'world',
        config: false,
        type: Object,
        default: {},
    });
    globalThis.game.settings.register(SYSTEM_ID, 'tradeLog', {
        name: 'Registro de trocas',
        hint: 'Últimas 50 trocas. Oculto: aparece no Diário J.',
        scope: 'world',
        config: false,
        type: Array,
        default: [],
        onChange: () => globalThis.Hooks?.callAll?.('nasTradeChanged'),
    });
    // Livro do Sistema (aba SISTEMA do Diário J): páginas que o Mestre ocultou e páginas do Mestre que liberou. Só o GM grava
    // (journal-hud.mjs barra a escrita de quem não é GM); onChange avisa todos os clientes para redesenhar e notificar.
    globalThis.game.settings.register(SYSTEM_ID, 'systemBookState', {
        name: 'Estado do Livro do Sistema',
        hint: 'Uso interno: o que o Mestre ocultou do Livro do Sistema e o que liberou aos jogadores.',
        scope: 'world',
        config: false,
        type: Object,
        default: { hidden: [], revealed: {} },
        onChange: () => globalThis.Hooks?.callAll?.('nasSystemBookChanged'),
    });
}
/** Relay de dano ligado pelo Mestre (padrão ligado). */
export function damageRelayEnabled() {
    return readSetting('damageRelayEnabled', true) === true;
}
/** Registro do Mestre (pedidos de card na criação). Valor fora de objeto volta a vazio. */
export function readDamageRegistry() {
    const value = readSetting('damageRegistry', {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
/** Livro do relay (card + ação + alvo já aplicados). Valor fora de objeto volta a vazio. */
export function readDamageLedger() {
    const value = readSetting('damageLedger', {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
/** Aprovação do Mestre para trocas de jogadores (padrão desligado). */
export function tradeNeedsGmApproval() {
    return readSetting('tradeNeedsGmApproval', false) === true;
}
/** Visibilidade do aviso de troca no chat: "public" (padrão) ou "whisper". Valor fora da lista volta ao padrão. */
export function tradeVisibility() {
    const value = readSetting('tradeVisibility', 'public');
    return TRADE_VISIBILITY.includes(value) ? value : 'public';
}
/** Log de trocas (lista). Se a setting não existir ou não for lista, devolve lista vazia. */
export function readTradeLog() {
    const value = readSetting('tradeLog', []);
    return Array.isArray(value) ? value : [];
}
export function criticalFloor() {
    return typeof globalThis.game?.settings?.get === 'function'
        ? Number(globalThis.game.settings.get(SYSTEM_ID, 'criticalFloor')) || 1
        : 1;
}
