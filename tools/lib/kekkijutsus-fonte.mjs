/**
 * Os 4 Kekkijutsus de plans/docs-sistema/11 - Onis e Kekkijutsu/Kekkijtusus.md.
 * `original` é o texto da fonte, com a grafia dela (só espaços e linhas vazias repetidas foram reduzidos).
 * Ação, alcance, rank e escala não aparecem na fonte e ficam vazios. `nota` é do sistema, não da fonte.
 */
export const KEKKIJUTSUS_FONTE = Object.freeze([
    {
        key: 'lagrimas-da-fenix',
        name: 'Lágrimas da Fênix (Fushichō no Namida)',
        cost: 7,
        damage: '',
        test: 'FDV contra CD 10 + (CAR + SAB) do Oni',
        description: 'Arte Demoníaca: aponta na direção de um alvo e o força a um teste de FDV.',
        effect: 'Teste de FDV contra CD 10 + (CAR + SAB) do Oni. Falha: Amedrontado por 3 turnos.',
        original: [
            'Arte Demoníaca: Lágrimas da Fênix / Kijutsu: Fushichō no Namida Aponta na direção de um alvo o usuário força o alvo a fazer um teste de FDV com cd: 10+(Car+SAb) do oni caso falhe no teste sofrerá amedrontar por 3 turnos custando 4pdk+3pdk de ativação',
        ].join('\n'),
        nota: '',
    },
    {
        key: 'arashi-no-hokai',
        name: 'Arashi no Hōkai (Tempestade de Destruição)',
        cost: 18,
        damage: '5d12 trovejante + 5d4 sonoro',
        test: '',
        description: 'Círculo de sangue no ar que dispara uma rajada de raios.',
        effect: 'Rajada de raios: 5d12 de dano trovejante e 5d4 de dano sonoro.',
        original: [
            'Kekkijutsu: Arashi no Hōkai / Tecnica de Sangue Demoníaco: Tempestade de Destruição O usuário faz um movimento com as mão fazendo um círculo no ar com seu sangue e dispara uma rajada de raios que causam 5d12 de trovejante 12pdk e 5d4 de sonoro 6 pdk = 18 pdk',
        ].join('\n'),
        nota: '',
    },
    {
        key: 'rikudo-rinne',
        name: "Rikudō Rin'ne",
        cost: 17,
        damage: '',
        test: 'FDV contra CD 10 + FDV do Oni',
        description: 'Viagem astral pelos 6 reinos do inferno.',
        effect: 'Teste de FDV contra CD 10 + FDV do Oni. Falha: Restrição de Movimentos por 5 turnos e Amedrontado por 2 turnos ao sair. A duração do Domínio do Oni aumenta em metade da INT (arredondada para cima), sem custo de PDK extra. Vantagem em testes de bloqueio.',
        original: [
            "Kekkijutsu Rikudō Rin'ne",
            '',
            'O usuário ao imbuir sua hwan com a névoa de espíritos escolhe um alvo e o força a fazer um teste de força de vontade de CD 10 + fdv do ôni, caso falha no teste o usuário é levado para uma viagem astral separando sua mente de seu corpo. Essa viagem é através dos 6 reinos do inferno, “Jigoku-kai, Gaki-kai, Chikushō-kai, Shura-kai, Jin-kai, Ten-kai” Custo de 17 pdk',
            '',
            'Causando restrição de movimento por 5 turnos',
            '',
            'Causando amedrontar por 2 turnos ao sair',
            '',
            'A Duração do seu Domínio aumenta em um número de turnos igual a metade de sua INT, arredondada para cima se necessário, sem custo de PDK extra',
            '',
            '- Vantagem em testes de bloqueio.',
            '',
            'Submundo (地獄界, Jigoku-kai): Um mar de lava e montanhas espinhentas. Aqueles aqui presentes sofrem uma dor indescritível.',
            '',
            'Mundo dos Espíritos Famintos (餓鬼界, Gaki-kai): Os corpos daqueles que vão parar lá ficam esqueléticos. Suas barrigas crescem e, mesmo assim, a fome nunca é saciada, vomitando e devorando até mesmo uns aos outros.',
            '',
            'Mundo das Feras/Animais Selvagens (畜生界, Chikushō-kai): Um mundo em que vale a lei do mais forte. É preciso matar uma presa para se alimentar, e aos predadores para sobreviver.',
            '',
            'Mundo dos Asuras/Chacinas/Guerras (修羅界, Shura-kai): Neste mundo, o sangue jorra eternamente. Matar faz parte do cotidiano, e as batalhas jamais cessam.',
            '',
            'Mundo dos humanos (人界, Jin-kai): Tristeza, alegria, fúria, risos. Tudo se mistura com grande instabilidade. Não há bem ou mal.',
            '',
            'Mundo Celestial (天界, Ten-kai): Dizem que é possível viver feliz aqui, mas qualquer pensamento instável ou desejo pode lhe jogar em um dos outros cinco mundos.',
        ].join('\n'),
        nota: '',
    },
    {
        key: 'tenkuhaja-chimimoryo',
        name: 'Tenkūhaja Chimimōryō',
        cost: 0,
        damage: '',
        test: '',
        description: 'Materializa espíritos malignos e os lança sobre o inimigo em meio a ilusões.',
        effect: 'Exaustão por 2 turnos e medo (Amedrontado) por 3 turnos.',
        original: [
            'kekkijutsu Tenkūhaja Chimimōryō’',
            'Materializa espíritos malignos e, em meio a múltiplas ilusões, lança-os sobre o inimigo. Esses espíritos seguem em forma espectral avançando rapidamente contra o adversário atacando-o diretamente e/ou causando uma grande explosão',
            '',
            'Causando exaustão por 2 turnos e medo por 3 turnos',
        ].join('\n'),
        nota: 'custo não definido na fonte',
    },
]);
/** Campos `system` do Item: o texto original em `detail`, com a nota do sistema separada no fim. */
export function fonteSystem(k) {
    return {
        rank: '',
        cost: k.cost,
        action: '',
        damage: k.damage,
        range: '',
        test: k.test,
        description: k.description,
        effect: k.effect,
        detail: k.nota ? `${k.original}\n\nNota do sistema: ${k.nota}.` : k.original,
        origem: 'fonte',
        escala: '',
    };
}
