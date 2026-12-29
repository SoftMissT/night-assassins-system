/**
 * DataModel do Item `kekkijutsu` (artes de sangue do Oni). Mesmo padrão de module/data/forms.mjs: o schema é uma
 * função de `f` (fábrica de campos), então o teste roda no Node com o stub de campos.
 *
 * Campos: rank, cost (PDK), action (tipo de ação), damage (fórmula, lida por kekkijutsuRoll), range (alcance),
 * test (CD/teste), description (descrição curta), effect (efeito curto), detail (texto completo),
 * origem ('fonte' ou 'sistema', só no compêndio; vazio nos demais) e escala (id de KEKKIJUTSU_SCALES ou vazio).
 */
import { KEKKIJUTSU_SCALES } from '../core/kekkijutsu.mjs';
/** Schema do Kekkijutsu. Todos os textos aceitam vazio; o custo é inteiro >= 0. */
export function kekkijutsuSchema(f) {
    const text = () =>
        new f.StringField({
            required: true,
            blank: true,
            initial: '',
        });
    const choice = (choices) =>
        new f.StringField({
            required: true,
            blank: true,
            initial: '',
            choices,
        });
    return {
        rank: text(),
        cost: new f.NumberField({
            required: true,
            integer: true,
            min: 0,
            initial: 0,
        }),
        action: text(),
        damage: text(),
        range: text(),
        test: text(),
        description: text(),
        effect: text(),
        detail: text(),
        origem: choice(['fonte', 'sistema']),
        escala: choice(KEKKIJUTSU_SCALES.map((s) => s.id)),
    };
}
/** Classe para `CONFIG.Item.dataModels.kekkijutsu`. `TypeDataModel` vem do Foundry (foundry.abstract). */
export function kekkijutsuDataModel(fields, TypeDataModel) {
    return class extends TypeDataModel {
        static defineSchema() {
            return kekkijutsuSchema(fields);
        }
    };
}
