import { normalWeaponItemData } from '../data/weapons.mjs';
export async function importNormalWeapons() {
    if (!globalThis.game?.user?.isGM) throw new Error('A importação de armas exige um GM.');
    const existing = new Set(
        (globalThis.game.items ?? [])
            .filter((item) => item.type === 'weapon')
            .map((item) => item.name)
    );
    const data = normalWeaponItemData().filter((item) => !existing.has(item.name));
    if (!data.length) return [];
    const factory =
        globalThis.Item?.implementation?.createDocuments ?? globalThis.Item?.createDocuments;
    if (typeof factory !== 'function')
        throw new Error('A API de criação de Items não está disponível.');
    return factory.call(globalThis.Item.implementation ?? globalThis.Item, data);
}
