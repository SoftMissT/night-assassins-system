import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WEAPONS, weaponItemData } from '../module/core/weapons.mjs';
const OUTPUT = new URL('../build/compendium/armas-cacador/', import.meta.url);
/** ID estável do documento de arma: o mesmo catálogo gera sempre o mesmo ID. */
export const weaponDocumentId = (weaponId) =>
    createHash('sha256').update(`night-assassins:weapon:${weaponId}`).digest('hex').slice(0, 16);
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
            effects: [],
        });
    }
    return documents;
}
/** Escreve um JSON por arma e remove arquivos de builds anteriores que não pertencem ao catálogo. */
export function writeWeaponSources(documents, output = OUTPUT) {
    mkdirSync(output, {
        recursive: true,
    });
    for (const [id, item] of documents) {
        writeFileSync(new URL(`${id}.json`, output), JSON.stringify(item, null, 2) + '\n');
    }
    for (const entry of readdirSync(output, {
        withFileTypes: true,
    })) {
        if (!entry.isFile() || !/^[a-f0-9]{16}\.json$/.test(entry.name)) {
            throw new Error(`Arquivo inesperado na saída gerada do compêndio: ${entry.name}`);
        }
        if (!documents.has(entry.name.slice(0, -5))) unlinkSync(new URL(entry.name, output));
    }
    return documents.size;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const count = writeWeaponSources(buildWeaponDocuments());
    console.log(`${count} armas nativas prontas para compilar.`);
}
