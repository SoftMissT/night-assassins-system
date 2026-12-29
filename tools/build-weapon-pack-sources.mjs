import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WEAPONS, weaponItemData } from '../module/core/weapons.mjs';
const OUTPUT = new URL('../build/compendium/armas-cacador/', import.meta.url);
/** ID estável do documento de arma: o mesmo catálogo gera sempre o mesmo ID. */
export const weaponDocumentId = (weaponId) =>
    createHash('sha256').update(`night-assassins:weapon:${weaponId}`).digest('hex').slice(0, 16);
export const weaponFolderId = (folderKey) =>
    createHash('sha256')
        .update(`night-assassins:weapon-folder:${folderKey}`)
        .digest('hex')
        .slice(0, 16);
export const WEAPON_FOLDERS = Object.freeze([
    { key: 'corpo-a-corpo', name: 'Corpo a Corpo (Nichirin)', color: '#7a1c1c' },
    { key: 'a-distancia', name: 'À Distância (Nichirin)', color: '#1f4d5c' },
    { key: 'hibrida', name: 'Híbridas (Nichirin)', color: '#4c3a6e' },
    { key: 'especial', name: 'Armas Especiais', color: '#7c5617' },
    { key: 'treino', name: 'Armas de Treino', color: '#3f4a3c' },
]);
export function weaponFolderKeyFor(weapon, training = false) {
    if (training) return 'treino';
    if (weapon.category === 'especial') return 'especial';
    const norm = String(weapon.type ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    if (norm.includes('distancia')) return 'a-distancia';
    if (norm.includes('hibrid')) return 'hibrida';
    return 'corpo-a-corpo';
}
export function buildWeaponFolders() {
    return WEAPON_FOLDERS.map((f, index) => {
        const _id = weaponFolderId(f.key);
        return {
            _id,
            _key: `!folders!${_id}`,
            name: f.name,
            type: 'Item',
            description: '',
            sorting: 'a',
            color: f.color,
            folder: null,
            sort: (index + 1) * 1000,
            flags: {},
            _stats: {},
        };
    });
}
const TRAINING_DESCRIPTION =
    '<p>Réplica acolchoada ou de madeira para o Rito da Batalha de Patente (L19): mantém a proficiência, o atributo de acerto e o alcance praticável da arma original; o dano normal não é rolado.</p>';
/** Versão de treino/madeira de uma arma do catálogo (Rito da Batalha de Patente, L19): sem dano. */
export function trainingWeaponItemData(weapon) {
    const base = weaponItemData(weapon);
    const profiles = (base.system.profiles ?? []).map((profile) => ({
        ...profile,
        text: 'Sem dano (arma de treino)',
        fixed: 0,
        dice: '',
        attrs: [],
        types: [],
    }));
    return {
        ...base,
        name: `${base.name} (Treino)`,
        system: {
            ...base.system,
            catalogId: `${weapon.id}-treino`,
            training: true,
            damageTypes: [],
            rankDice: null,
            profiles,
            description: TRAINING_DESCRIPTION,
        },
    };
}
/** Documentos do compêndio de armas: cada arma do catálogo e sua versão de treino. Não escreve nada. */
export function buildWeaponDocuments(weapons = WEAPONS) {
    const documents = new Map();
    for (const weapon of weapons) {
        const id = weaponDocumentId(weapon.id);
        if (documents.has(id)) throw new Error(`ID duplicado no compêndio de armas: ${weapon.id}`);
        documents.set(id, {
            _id: id,
            _key: `!items!${id}`,
            ...weaponItemData(weapon),
            folder: weaponFolderId(weaponFolderKeyFor(weapon, false)),
            effects: [],
        });
        const trainingCatalogId = `${weapon.id}-treino`;
        const trainingId = weaponDocumentId(trainingCatalogId);
        if (documents.has(trainingId)) {
            throw new Error(`ID duplicado no compêndio de armas: ${trainingCatalogId}`);
        }
        documents.set(trainingId, {
            _id: trainingId,
            _key: `!items!${trainingId}`,
            ...trainingWeaponItemData(weapon),
            folder: weaponFolderId(weaponFolderKeyFor(weapon, true)),
            effects: [],
        });
    }
    return documents;
}
/** Escreve um JSON por arma e pasta e remove arquivos de builds anteriores que não pertencem ao catálogo. */
export function writeWeaponSources(documents, output = OUTPUT, folders = buildWeaponFolders()) {
    mkdirSync(output, {
        recursive: true,
    });
    const validIds = new Set([...documents.keys(), ...folders.map((f) => f._id)]);
    for (const folder of folders) {
        writeFileSync(
            new URL(`${folder._id}.json`, output),
            JSON.stringify(folder, null, 2) + '\n'
        );
    }
    for (const [id, item] of documents) {
        writeFileSync(new URL(`${id}.json`, output), JSON.stringify(item, null, 2) + '\n');
    }
    for (const entry of readdirSync(output, {
        withFileTypes: true,
    })) {
        if (!entry.isFile() || !/^[a-f0-9]{16}\.json$/.test(entry.name)) {
            throw new Error(`Arquivo inesperado na saída gerada do compêndio: ${entry.name}`);
        }
        if (!validIds.has(entry.name.slice(0, -5))) unlinkSync(new URL(entry.name, output));
    }
    return documents.size;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const count = writeWeaponSources(buildWeaponDocuments());
    console.log(`${count} armas nativas prontas para compilar.`);
}
