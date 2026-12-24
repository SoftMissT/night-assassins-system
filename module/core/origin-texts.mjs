/**
 * Rules text of the Slayer Origin abilities (levels 1 and 6) and of the Habilidades Especiais / Dons do Sangue
 * (levels 1, 6 and 12), keyed by the ids of ORIGINS and GIFTS in progression.mjs. Display only: no number here
 * feeds a calculation. Source: plans/docs-sistema/01 - Regras Base/Origens/*.md (section "Habilidades
 * Especiais") and Habilidades Especiais.md (level tables; Marca do Destino level 12 also carries the section
 * "Custo A Marca é Visível"). Text transported verbatim; only markup was normalized: list markers became "• "
 * and inline-code backticks were removed. The "Desbloqueado no Nível N" line is omitted (the sheet shows the level).
 * Rendered with effectHtml (escapes first). Pure (no Foundry globals) so it runs under node:test.
 */
import { effectHtml } from './effect-text.mjs';

export const ORIGIN_TEXTS = Object.freeze({
    origem_artista_marcial: {
        1: {
            text: 'Seus ataques desarmados contam como arma proficiente. Além disso, você pode escolher manoplas, tonfas, bastões curtos, correntes leves ou armas flexíveis de curto alcance como sua arma proficiente inicial.\n\nQuando você acerta **dois ou mais ataques no mesmo turno contra o mesmo alvo** usando ataques desarmados ou uma arma compatível com esta Origem, você inicia uma **Cadeia de Impacto**.\n\n• O primeiro acerto causa dano normal.\n• O segundo acerto causa **+1 de dano**.\n• O terceiro acerto em diante causa **+2 de dano**.\n\nA Cadeia de Impacto termina se você errar um ataque, trocar de alvo ou usar uma Técnica de Respiração.\n\nEsta habilidade não se aplica a ataques feitos com armas longas, armas pesadas, armas de disparo ou Técnicas de Respiração.',
        },
        6: {
            text: 'Uma vez por rodada, como **Ação Livre**, você pode gastar **2 PDR** para abrir um dos Oito Portões internos do corpo até o fim do seu turno.\n\nEscolha um dos efeitos abaixo:\n\n**Portão da Força:** seu próximo ataque corpo a corpo neste turno causa **+1d6 de dano**.\n\n**Portão da Rocha:** você recebe **Redução de Dano 2** contra o próximo dano físico sofrido até o início do seu próximo turno.\n\n**Portão da Velocidade:** você pode se mover **+3m** neste turno ou se reposicionar após acertar um ataque corpo a corpo.\n\nVocê só pode ativar um Portão por rodada.',
        },
    },
    origem_civilizado: {
        1: {
            text: 'Você começa com **2 Contatos** criados junto ao Mestre. Cada Contato deve ter nome, área de atuação e uma razão para ainda falar com você.\n\nEscolha uma categoria para cada Contato:\n\n• **Submundo:** contrabando, esconderijos, movimentação suspeita e rumores perigosos.\n• **Nobreza:** eventos sociais, permissões, favores e influência política.\n• **Slayer Corps:** missões antecipadas, patrulhas, registros e boatos internos.\n• **Mercado:** itens raros, fornecedores, descontos e rotas comerciais.\n• **Povo:** guias locais, abrigo, rumores de vila e sinais de desaparecimentos.\n\nAntes de uma missão, você pode consultar **1 Contato**. Faça um teste social ou mental apropriado definido pelo Mestre contra **CD 10**.\n\nEm sucesso, o grupo recebe **1 informação útil** sobre a missão.\n\nEssa informação pode revelar, por exemplo:\n\n• uma fraqueza conhecida do alvo;\n• uma rota de entrada segura;\n• uma pessoa envolvida;\n• um perigo ambiental;\n• uma pista sobre o comportamento do Oni;\n• uma vantagem social antes do conflito.\n\nEm sucesso por **5 ou mais**, além da informação, o grupo recebe **+1 no primeiro teste relevante da missão**, desde que esse teste use diretamente a informação obtida.\n\nEm falha, o Contato está indisponível, mal informado ou com medo.\n\nEm falha crítica, a consulta gera uma complicação: o alvo pode ser alertado, o Contato pode cobrar um favor, ou uma informação incompleta pode colocar o grupo em risco.\n\nVocê só pode fazer **1 consulta por missão**.',
        },
        6: {
            text: 'Uma vez por combate, como **Ação Especial**, escolha um inimigo que possa ver ou ouvir você a até **9m**.\n\nVocê provoca, distrai, confunde ou manipula o alvo. Faça um teste social ou mental apropriado contra a resistência definida pelo Mestre.\n\nEm sucesso, escolha um efeito:\n\n**Abrir Guarda:** o próximo ataque de um aliado contra esse alvo recebe **+2 no Acerto**.\n\n**Forçar Foco:** o alvo sofre **-2 no próximo ataque** que fizer contra uma criatura que não seja você.\n\n**Hesitação Calculada:** o alvo não pode usar **Reação** até o início do próximo turno dele.\n\nEm falha, o alvo percebe a tentativa e recebe **+1 no próximo teste contra você** durante este combate.\n\nCriaturas sem mente racional, sem audição, sem linguagem corporal compreensível ou incapazes de serem provocadas podem ser imunes a esta habilidade, a critério do Mestre.',
        },
    },
    origem_corsario: {
        1: {
            subtitle: 'A Arte do Golpe Sujo',
            text: 'Uma vez por turno, quando acertar um ataque corpo a corpo com uma arma curta, leve, flexível, improvisada ou ataque desarmado, você pode reduzir parte do dano causado para aplicar um **Golpe Sujo**.\n\nEscolha um dos efeitos:\n\n**Areia nos Olhos:** reduza o dano em **2**. O alvo sofre **-2 no próximo teste de ataque** que fizer até o fim do próximo turno dele.\n\n**Joelhada Baixa:** reduza o dano em **1**. O deslocamento do alvo é reduzido em **3m** até o fim do próximo turno dele.\n\n**Cotovelada no Plexo:** reduza o dano em **3**. O alvo não pode usar **Reações** até o fim do próximo turno dele.\n\n**Cabeçada:** reduza o dano em **3**. O alvo faz um teste de resistência física contra **CD 10 + FOR**. Em falha, fica **Cambaleante** até o fim do próximo turno dele.\n\n**Cambaleante:** o alvo sofre **-2 na Defesa**.\n\nGolpe Sujo não funciona contra criaturas sem anatomia vulnerável, sem sistema nervoso reconhecível ou que sejam imunes narrativamente ao tipo de interferência aplicada.\n\nEsta habilidade não se aplica a Técnicas de Respiração.',
        },
        6: {
            text: 'Você aprende a transformar caos, dor e oportunidade em pressão de combate.\n\nNo início de cada combate, sua **Pólvora** começa em 0.\nVocê pode acumular até **3 cargas de Pólvora**.\n\nVocê ganha **1 carga de Pólvora** quando:\n\n• aplica um Golpe Sujo com sucesso;\n• sofre dano de um inimigo, no máximo uma vez por rodada;\n• reduz um inimigo a 0 PDV.\n\nUma vez por rodada, como **Ação Livre**, você pode gastar Pólvora para escolher um efeito:\n\n**1 Pólvora Aposta Rápida:** role novamente um teste que você acabou de fazer. O segundo resultado é obrigatório. Deve ser usado antes do Mestre narrar as consequências.\n\n**2 Pólvoras Canhão Curto:** seu próximo ataque corpo a corpo neste turno causa **+1d6 de dano**.\n\n**3 Pólvoras Tudo ou Nada:** após acertar um ataque corpo a corpo, cause **+1d6 de dano adicional** e empurre o alvo **3m**. Se o alvo colidir com uma parede, objeto sólido ou outra criatura, ele sofre mais **1d4 de dano contundente**.\n\nToda Pólvora não utilizada é perdida ao fim do combate.',
        },
    },
    origem_criado_ex_hashira: {
        1: {
            text: 'Às vezes, no meio do combate, seu corpo se move antes de você pensar.\nNão é instinto. É treinamento gravado fundo demais.\n\nQuando você rolar **1 natural** em um teste de ataque, pode ignorar a falha crítica e rolar novamente o ataque.\n\n• Se o novo ataque acertar, causa dano normal.\n• Se o novo ataque errar, a falha crítica acontece normalmente.\n• Você pode usar esta habilidade **uma vez por combate**.\n\nAlém disso, quando estiver com **metade dos seus PDV ou menos**, você recebe **+1 em testes de ataque** com sua arma proficiente.',
        },
        6: {
            text: 'Uma vez por sessão, ao acertar um ataque com sua arma proficiente ou uma Técnica de Respiração, você pode declarar que executa uma técnica ensinada pelo seu antigo mestre.\n\nEsse ataque causa **+2d6 de dano adicional**.\n\nApós resolver o ataque, você sofre **1d4 de dano irredutível**. Esse dano representa o corpo repetindo um método que nunca foi feito para ser usado sem consequências.\n\nSe o ataque reduzir o alvo a **0 PDV**, você recupera **1 PDR**.',
        },
    },
    origem_descendente_perdido: {
        1: {
            text: 'Seu sangue reage à presença de Onis poderosos.\n\nQuando um Oni relevante para a missão, especialmente um Oni de grande poder ou importância narrativa, estiver a até **30m**, o Mestre pode informar que você sente uma perturbação no sangue.\n\nEssa sensação pode indicar:\n\n• direção aproximada;\n• intensidade relativa da ameaça;\n• se a presença parece familiar, antiga ou anormal;\n• se há mais de uma presença sobrenatural próxima.\n\nEssa detecção não revela identidade exata, localização precisa, ficha, nome, intenção ou fraquezas automaticamente.\n\nAlém disso, **uma vez por sessão**, fora de combate, você pode usar **Pulso Ancestral** para forçar seu sangue a revelar mais sobre um Oni percebido pela Ressonância.\n\nFaça um teste de **FDV** contra **CD 14**.\n\nEm sucesso, escolha um:\n\n• descobrir uma fraqueza narrativa ou mecânica do Oni;\n• receber **+1 no primeiro ataque** contra esse Oni nesta missão;\n• descobrir um traço do Kekkijutsu ou padrão de caça do Oni.\n\nEm sucesso crítico, escolha dois efeitos.\n\nEm falha, o Oni também sente sua presença. Ele recebe **+1 no primeiro ataque ou teste hostil** contra você nesta missão.\n\nEm falha crítica, além do efeito da falha, você sofre **1d6 de dano irredutível**.',
        },
        6: {
            text: 'O sangue antigo resiste ao que o treinamento comum não alcança.\n\nUma vez por combate, quando falhar em um teste de resistência contra **Kekkijutsu, veneno sobrenatural, corrupção demoníaca ou efeito causado por sangue Oni**, você pode rolar novamente o teste.\n\nVocê deve aceitar o segundo resultado.\n\nSe o segundo resultado for sucesso, você também recupera **1 PDR**.\n\nSe o segundo resultado for falha crítica, o sangue reage mal: você sofre **1d4 de dano irredutível**.',
        },
    },
    origem_estrangeiro: {
        1: {
            text: 'Na primeira rodada de um combate, você recebe **+2 na Defesa** contra ataques feitos por humanoides, Onis inteligentes ou criaturas capazes de interpretar padrões de luta.\n\nAlém disso, uma vez por combate, quando acertar um ataque contra um alvo que ainda não havia sido atingido por você nesse combate, você pode aplicar **Movimento Exótico**.\n\nEscolha um efeito:\n\n**Ângulo Inesperado:** o alvo sofre **-2 na Defesa** contra o próximo ataque feito contra ele até o início do seu próximo turno.\n\n**Ritmo Quebrado:** o alvo sofre **-2 no próximo teste de ataque** que fizer até o fim do próximo turno dele.\n\n**Passo Estranho:** após o ataque, você pode se mover **3m** sem provocar abertura óbvia.\n\nEsta habilidade não funciona contra criaturas sem instinto de combate, sem percepção corporal ou incapazes de reagir à imprevisibilidade dos seus movimentos.',
        },
        6: {
            text: 'Você aprende mecanicamente com inimigos durante o combate.\n\nUma vez por rodada, quando for atingido por um ataque de um inimigo, você pode registrar o padrão daquele tipo de ameaça.\n\nA partir da rodada seguinte, contra inimigos do mesmo tipo, você recebe **+1 na Defesa** ou **+1 no Acerto**, escolhido no momento em que registra o padrão.\n\nVocê pode manter apenas **1 padrão registrado por vez**.\n\nSe registrar um novo padrão, o anterior é perdido.\n\nO padrão também é perdido ao fim do combate.\n\nPara registrar um padrão, você precisa sofrer o ataque. Esquivar, bloquear completamente ou evitar o dano não ensina o suficiente.',
        },
    },
    origem_isolado: {
        1: {
            text: 'Seu corpo endureceu nos lugares onde mais apanhou.\n\nSempre que sofrer **dano físico**, reduza o dano recebido em **2**.\n\nEssa redução se aplica a cortes, perfurações, impactos, mordidas, garras, quedas e outros danos corporais diretos.\n\nEsta redução não se aplica contra:\n\n• dano elemental;\n• venenos;\n• Kekkijutsu;\n• dano espiritual, mental ou sobrenatural;\n• efeitos que não causem dano físico direto.',
        },
        6: {
            text: 'Uma vez por combate, quando um ataque reduziria seus PDV a **0 ou menos**, você pode usar sua **Reação** para se manter de pé.\n\nVocê permanece com **1 PDV** e recebe **+2 no próximo ataque corpo a corpo** que fizer até o fim do seu próximo turno.\n\nApós usar Segundo Fôlego, você sofre **-2 na Defesa** até o fim do seu próximo turno.\n\nEsta habilidade não funciona se o dano recebido for massivo o bastante para ultrapassar seu limite de morte imediata, a critério das regras da mesa.',
        },
    },
    origem_militar: {
        1: {
            text: 'Duas vezes por combate, como **Ação Especial**, você pode dar uma ordem tática a um aliado que possa ouvir você a até **12m**.\n\nEscolha um efeito:\n\n**Reposicionar:** o aliado pode se mover **3m** imediatamente sem gastar o próprio movimento.\n\n**Foco de Ataque:** o aliado recebe **+1 no próximo teste de ataque** contra um alvo que você indique.\n\n**Recuar e Cobrir:** o aliado recebe **+2 na Defesa** até o início do próximo turno dele, desde que se afaste de um inimigo ou busque cobertura.\n\nVocê não pode escolher a si mesmo como alvo da Ordem de Campo.',
        },
        6: {
            text: 'Duas vezes por combate, quando um inimigo que você possa ver declarar um ataque contra um aliado, você pode usar sua **Reação** para fazer um ataque com arma de disparo contra esse inimigo.\n\nSe acertar, você causa o dano normal da arma e o ataque do inimigo sofre **-2 no Acerto**.\n\nPara usar esta habilidade, você precisa estar com uma arma de disparo carregada ou pronta para uso.',
        },
    },
    origem_monge: {
        1: {
            text: 'Duas vezes por combate, como **Ação Especial**, você pode gastar PDR para canalizar sua Respiração em cura ou purificação.\n\nEscolha um efeito:\n\n**Toque Restaurador:** gaste **3 PDR** para restaurar **1d6 + FDV** PDV de uma criatura adjacente.\n\n**Purificação Menor:** gaste **2 PDR** para remover uma condição menor de uma criatura adjacente, como **Envenenado, Cego, Surdo ou Amedrontado**, desde que a condição não venha de uma fonte superior ou permanente.\n\n**Autopreservação:** gaste **4 PDR** para restaurar **1d8 + FDV** PDV em si mesmo.\n\nVocê não pode usar Chama Interna no mesmo turno em que usa uma Técnica de Respiração ofensiva.',
        },
        6: {
            text: 'Uma vez por combate, quando você ou um aliado a até **3m** sofrer dano, você pode usar sua **Reação** para entoar um mantra defensivo.\n\nReduza o dano recebido em **1d6 + FDV**.\n\nSe essa redução impedir que o alvo caia a 0 PDV, ele recebe **+1 na Defesa** até o início do próximo turno dele.',
        },
    },
    origem_ninja: {
        1: {
            text: 'Você ignora terreno difícil nos primeiros **3m** de deslocamento do seu turno.\n\nAlém disso, pode escalar superfícies simples, saltar entre apoios próximos e ignorar dano de queda de até **6m**, desde que haja uma forma plausível de reduzir o impacto.\n\nUma vez por combate, você pode usar **Desengajar** ou **Ficar Furtivo** como **Ação Livre**.',
        },
        6: {
            text: 'Uma vez por rodada, ao acertar um ataque com arma leve, curta, arremessável ou ataque desarmado, você causa **+1d6 de dano adicional** se pelo menos uma das condições abaixo for verdadeira:\n\n• o alvo ainda não agiu neste combate;\n• você estava Furtivo;\n• o alvo está Surpreso;\n• o alvo está Flanqueado;\n• você atacou a partir de posição elevada ou ângulo inesperado.\n\nEsta habilidade não se aplica a Técnicas de Respiração.',
        },
    },
    origem_samurai: {
        1: {
            text: 'Enquanto estiver lutando face a face contra um inimigo que possa ver você, usando uma espada como arma proficiente, você recebe **+1 no Acerto**.\n\nAlém disso, você recebe **vantagem em testes de resistência contra Medo, intimidação sobrenatural ou efeitos que tentem forçar sua fuga**.\n\nVocê perde o benefício de Bushidō contra um alvo se atacar pelas costas, a partir de furtividade ou usando uma vantagem que viole claramente o duelo direto.',
        },
        6: {
            subtitle: 'O Golpe do Desembainhar',
            text: 'Uma vez por combate, apenas no seu primeiro turno, se sua espada estiver embainhada, você pode declarar um Iaidō antes de atacar.\n\nFaça um ataque com espada recebendo **+2 no Acerto**.\n\nSe acertar, maximize apenas o **dado base de dano da arma**. Bônus fixos e dados adicionais são rolados normalmente.\n\nEste ataque não se acumula com Técnicas de Respiração.\n\nApós o Iaidō, sua espada permanece desembainhada.',
        },
    },
    origem_tsuguko: {
        1: {
            text: 'Escolha, junto ao Mestre, um Hashira mentor ou legado equivalente ligado à sua Respiração.\n\nUma vez por combate, quando executar uma Técnica de Respiração da linhagem ensinada por esse mentor, você recebe **+1 no Acerto**.\n\nSe essa for a primeira vez na missão que você usa uma Técnica de Respiração de um nível recém-desbloqueado, o bônus aumenta para **+2 no Acerto**.\n\nEsse benefício representa memória muscular, correção brutal e repetição exaustiva. Não é improviso. É legado.',
        },
        6: {
            text: 'Uma vez por sessão, ao executar uma Técnica de Respiração da sua linhagem, você pode reduzir o custo dela para **0 PDR**.\n\nSe a técnica acertar ou cumprir seu efeito principal, ela funciona normalmente.\n\nSe a técnica errar ou falhar completamente, você sofre **dano irredutível igual ao custo original da técnica**.\n\nVocê não pode usar Sucessão Perfeita em uma técnica criada livremente por Versatilidade Criativa, a menos que o Mestre aprove que ela pertence ao legado do seu Hashira.',
        },
    },
});

export const GIFT_TEXTS = Object.freeze({
    sem_habilidade: {
        1: {
            name: 'Sem Habilidade',
            text: '**Sem Dom:** Sem bônus, sem maldição.\n**Caminho Próprio:** Evolui só por Origem, Respiração, Especialização, equipamento e decisões narrativas.\n**Livre de Maldição:** Nunca sofre custo, compulsão ou fraqueza vinda de Dom do Sangue.',
        },
    },
    tato_sensitivo: {
        1: {
            name: 'Leitura de Impacto',
            text: '+2 Bloqueio, +1 Esquiva. Ao bloquear/esquivar com sucesso de ataque corpo a corpo, o Mestre revela uma informação simples sobre o atacante (próximo golpe, cansaço, fraqueza na arma, tensão em membro, força bruta vs. técnica).',
        },
        6: {
            name: 'Percepção Tremossísmica',
            text: 'Sente vibrações no solo até 9m número e posição aproximada de criaturas em contato com o chão, mesmo invisíveis/ocultas/no escuro (não funciona contra voadoras, suspensas ou em superfície instável). Bônus sobe pra +3 Bloqueio, +2 Esquiva.',
        },
        12: {
            name: 'O Contra-Leitor',
            text: 'Após se defender 2x contra o mesmo inimigo no combate, a próxima Defesa contra ele vira "Contra-Leitura": feita com Vantagem; em sucesso, ganha Resistência ao dano físico desse ataque. Pode gastar 2 PDR pra devolver dano de Concussão igual à sua FOR. **Custo:** Dano Sonoro e Trovejante causam +1d4 contra você; armadura pesada dá -2 Bloqueio/Esquiva.',
        },
    },
    audicao_sobrenatural: {
        1: {
            name: 'Ouvido Absoluto',
            text: '+2 Percepção auditiva, +2 em testes sociais por voz (mentira, intenção, medo, hesitação). Percebe inimigos invisíveis/ocultos pelo som até 9m (direção aproximada).',
        },
        6: {
            name: 'Escuta do Espírito',
            text: 'Bônus sobe pra +3/+3. 1x/cena, ouve a condição espiritual de uma criatura (ferida, mentindo, amedrontada, prestes a atacar, Oni preparando Kekkijutsu audível, aliado quase sem PDR).',
        },
        12: {
            name: 'Frequência do Medo',
            text: 'Detecção sobe pra 18m. 1x/combate, ao ouvir um ataque contra você ou aliado, usa Reação: +3 na Defesa contra esse ataque. Pode gastar 1 PDR pra estender Amedrontado em +1 rodada. **Custo:** Dano Sonoro causa +1d4 contra você; ambientes muito ruidosos podem dar Desvantagem em SAB/INT/CAR.',
        },
    },
    visao_agucada: {
        1: {
            name: 'Olho Clínico',
            text: '+1 Acerto, +1 Esquiva, +2 Percepção visual (rastreamento, leitura labial, armadilhas, ilusões, detalhes à distância, postura).',
        },
        6: {
            name: 'Análise de Combate',
            text: 'Após observar o mesmo inimigo por 2 rodadas, identifica padrão de combate dele. Bônus sobe pra +2 Acerto, +2 Esquiva contra esse inimigo até o fim do combate.',
        },
        12: {
            name: 'Visão Preditiva',
            text: '1x/combate, ao ver o inimigo usar técnica/ataque especial/Kekkijutsu, declara "Eu vi": na próxima repetição, ganha Vantagem na Defesa (aliados avisados: +2 Defesa). **Custo:** após 5 rodadas de combate, teste VIT CD 12; falha dá -1 Acerto e -2 Percepção visual até o fim do combate.',
        },
    },
    olfato_sobrenatural: {
        1: {
            name: 'Nariz de Predador',
            text: 'Vantagem em rastreamento por cheiro. Detecta Onis até 30m (direção/distância aproximada). Identifica estado emocional pelo cheiro (SAB CD 12).',
        },
        6: {
            name: 'Cheiro do Intervalo',
            text: 'Detecção sobe pra 60m. Antes de atacar um alvo que consegue cheirar, gasta 1 PDR pra farejar a defesa dele (revela se é melhor em Esquiva ou Bloqueio; em Oni, revela estado da regeneração). Próximo ataque contra ele ganha +1 Acerto.',
        },
        12: {
            name: 'A Linha do Intervalo',
            text: 'Detecção sobe pra 100m. 1x/combate, ao atacar alvo detectado pelo cheiro, declara "Linha do Intervalo": ignora cobertura parcial, posição defensiva, fumaça leve, escuridão parcial e distrações visuais; contra Oni, +1d6 de dano se acertar. Reconhece se um Oni é comum, Lua Inferior ou Lua Superior pelo cheiro. **Custo:** sangue intenso, fumaça, veneno gasoso ou 3+ Onis podem sobrecarregar teste VIT CD 14; falha dá Desvantagem em Percepção por cheiro e -1 Acerto por 1 rodada.',
        },
    },
    metamorfose_carnivora: {
        1: {
            name: 'Dentes da Fera',
            text: 'Ação de Ataque: 1d20 + FOR ou DEX pra morder um alvo adjacente. Acerto causa 1d4 + FOR de dano Perfurante. Se morder um Oni e causar dano: consome carne demoníaca, ganha +1 numa Característica à escolha até o fim do combate, e Resistência a Envenenamento por 1h. Não acumula no mesmo combate.',
        },
        6: {
            name: 'Assimilação',
            text: 'Mordida sobe pra 1d6 + FOR. Ao morder Oni e causar dano, além do bônus de Característica, absorve **1 propriedade demoníaca por 3 rodadas** (escolha uma): Força (+2 dano físico), Regeneração (recupera 2 PDV no início do turno), Carapaça (RD 2 contra dano físico) ou Instinto (+1 Acerto contra o Oni mordido). Só mantém uma ativa por vez.',
        },
        12: {
            name: 'Roubo de Sangue',
            text: 'Mordida sobe pra 1d8 + FOR. 1x/sessão, ao morder Oni poderoso e causar dano: teste VIT CD 18; sucesso = usa uma habilidade básica do Kekkijutsu desse Oni até o fim da cena (aprovação do Mestre; não pode copiar habilidade central demais, instantaneamente letal, invulnerabilidade, Paralisia automática ou regeneração completa; custo em PDV). Falha = 1d8 de dano Necrótico. **Maldição:** com sangue intenso em combate, ou ao usar a Mordida contra Oni, teste SAB CD 14 (CD 16 no Nível 3); falha obriga a atacar o alvo sangrando/demoníaco mais próximo.',
        },
    },
    tsuyoi: {
        1: {
            name: 'Constituição de Ferro',
            text: '+2 PDV máximo por nível (retroativo), +1 VIT e +1 FOR permanentes.',
        },
        6: {
            name: 'Limiar de Dor Invertido',
            text: 'Abaixo de 50% PDV: +1 de dano em todos os ataques (abaixo de 25%: +3). Bônus de vida sobe pra +3 PDV/nível, retroativo.',
        },
        12: {
            name: 'Recusa Biológica',
            text: '1x/combate, ao chegar a 0 PDV: teste VIT CD 15; sucesso = fica com 1 PDV, +2 Acerto/Defesa/resistência por 2 rodadas. Bônus de vida sobe pra +4 PDV/nível, retroativo. **Custo:** fugir ou recusar um desafio ligado ao seu valor central dá -2 Acerto/Defesa até restaurar a honra ou enfrentar consequência equivalente.',
        },
    },
    marechi: {
        1: {
            name: 'Aroma Embriagante',
            text: '+1 PDR máximo por nível (retroativo), Vantagem no Acerto contra Onis. Onis fracos até 3m testam SAB CD 12 ou ficam Distraídos até o fim do próximo turno (-1 Acerto contra outros alvos).',
        },
        6: {
            name: 'Sangue Denso',
            text: 'Resistência a dano Cortante. Sangrando visivelmente, Onis até 6m testam SAB CD 12 + sua FDV ou ficam Distraídos (Luas e Onis disciplinados testam com Vantagem).',
        },
        12: {
            name: 'Intoxicação Sanguínea',
            text: 'Se um Oni morder/ingerir/absorver seu sangue: testa VIT CD 10 + sua FDV; falha = Atordoado 1 rodada; sucesso = +2 de dano contra você por 1 rodada e fica obcecado, só podendo atacar você. **Custo:** abaixo de 75% PDV, Onis ganham +2 Acerto contra você e tendem a priorizá-lo; Onis poderosos podem sentir seu sangue a longa distância.',
        },
    },
    oketsu: {
        1: {
            name: 'Presença do Sangue',
            text: 'Vantagem no Acerto e na Defesa contra Onis. +2 PDR máximo por nível (retroativo). Sente presença Oni relevante até 30m.',
        },
        6: {
            name: 'Aura do Sangue Real',
            text: '1x/combate, Ação Especial: Onis até 6m testam FDV CD 10 + sua FDV; falha = Amedrontado 1 rodada (Onis fracos: 2 rodadas).',
        },
        12: {
            name: 'Ressonância Nichirin',
            text: 'Margem de Crítico com Nichirin contra Onis sobe +1. Ao critar um Oni, recupera 2 PDR (1x/rodada). **Custo:** após cada combate contra Onis, teste VIT CD 14 (CD 16 no Nível 3); falha = 1d6 de dano Necrótico e -1 VIT até descanso longo. Usar Aura do Sangue Real causa 2 de dano Necrótico automático.',
        },
    },
    marca_do_destino: {
        1: {
            name: 'A Marca Dorme',
            text: 'Escolha 1 atributo: **VIT, DEX, FOR, SAB, INT, FDV ou CAR**. Esse atributo recebe **+2 permanente**. A marca pulsa quando há Onis próximos em até **9m**, mas não revela direção, distância ou quantidade. Você apenas sente que algo demoníaco está perto.',
        },
        6: {
            name: 'A Marca Acorda',
            text: 'O bônus do atributo escolhido sobe para **+3 permanente**. Você detecta Onis em até **15m**, sabendo a **direção geral** e a **potência relativa**: fraco, perigoso ou esmagador. **1 vez por sessão**, ao falhar em um teste de resistência contra Oni, Kekkijutsu, medo demoníaco, veneno demoníaco ou efeito mental demoníaco, você pode rolar novamente. Deve aceitar o segundo resultado.',
        },
        12: {
            name: 'A Marca Fala',
            text: 'Você se torna naturalmente compatível com o despertar da Marca do Caçador. A CD do **Teste de Força de Vontade** para despertar a Marca do Caçador cai para **14**. A rolagem de expectativa de vida da Marca do Caçador recebe **+15**. Sua detecção de Onis sobe para **30m**, revelando direção exata, distância aproximada e se o Oni é **comum, Lua Inferior ou Lua Superior**.\n\n### Custo A Marca é Visível\n\nA partir do Nível 12, sua Marca fica impossível de esconder em momentos de tensão, combate ou presença demoníaca forte.\n\nOnis poderosos podem reconhecer você como uma ameaça especial.\n\nO Mestre pode fazer Onis importantes:\n\n• priorizarem você em combate;\n• tentarem capturar você;\n• recuarem para avisar outro Oni;\n• atacarem seus aliados para desestabilizar você;\n• mudarem de fase ou estratégia mais cedo.\n\nA Marca do Destino não é discreta.\nEla anuncia que você nasceu para matar algo que ainda não morreu.',
        },
    },
});

/** Text of an Origin ability at level 1 or 6; null for an id outside the catalog (legacy vanilla sheets). */
export function originAbilityText(originId, level) {
    return (Object.hasOwn(ORIGIN_TEXTS, originId ?? '') && ORIGIN_TEXTS[originId][level]) || null;
}

/**
 * Levels of a Habilidade Especial for the sheet, each marked unlocked once the Slayer reaches it.
 * An id outside the catalog (legacy vanilla sheets) yields an empty list.
 */
export function giftMilestones(giftId, level) {
    if (!Object.hasOwn(GIFT_TEXTS, giftId ?? '')) return [];
    const n = Number(level) || 0;
    return Object.entries(GIFT_TEXTS[giftId])
        .map(([lvl, entry]) => ({
            level: Number(lvl),
            name: entry.name,
            text: entry.text,
            unlocked: n >= Number(lvl),
        }))
        .sort((a, b) => a.level - b.level);
}

/**
 * Level-1 texts the creation wizard shows, already rendered by effectHtml (escaped, like the sheet): the Origin
 * ability of level 1 (with its subtitle, if any) and the Habilidade Especial of level 1. Ids outside the catalog
 * yield empty strings.
 */
export function creationLevelOneTexts(originId, giftId) {
    const origin = originAbilityText(originId, 1);
    const gift = giftMilestones(giftId, 1).find((m) => m.level === 1);
    return {
        originSubtitle: origin?.subtitle ?? '',
        originHtml: origin ? effectHtml(origin.text) : '',
        giftHtml: gift ? effectHtml(gift.text) : '',
    };
}
