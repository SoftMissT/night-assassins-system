---
tipo: perguntas
projeto: night-assassins-system
criado: 2026-11-12
atualizado: 2026-11-12
status: respondido
---

# Perguntas abertas

Marque com `[x]` a opção que vale ou escreva em **Resposta**. Pode responder só as que importam agora; eu leio este arquivo de volta e sigo.

---

## 1. Publicar a capa agora?

A capa já está ligada no `system.json` (tipos `setup` e `cover`, caminho `systems/night-assassins/assets/media/module-cover.webp`) e o teste novo passa. Para você ver no Foundry, precisa de commit e release. O `AGENTS.md` pede autorização específica para commit, push e tag.

- [ ] Commitar e publicar a **v0.0.3** com a capa
- [ ] Só commitar, sem tag
- [x] Esperar (resolva a pergunta 2 antes)

**Resposta:** Esperar. O repositório é público e o zip do release também; a capa atual tem personagens reconhecíveis de Demon Slayer. O código pode ser commitado sem o asset, mas a capa não deve entrar no commit/tag enquanto não for própria ou neutra. Se precisar ver a capa no Foundry agora, use um arquivo local ignorado pelo Git e não referencie esse arquivo no `system.json` versionado. Depois da arte final, aí sim: commit, tag e release da v0.0.3.

---

## 2. A arte da capa

A imagem mostra personagens reconhecíveis de Demon Slayer. O zip do release é público no GitHub, então a arte vai junto.

- [ ] Manter essa imagem mesmo assim
- [ ] Usar enquanto a mesa é privada e trocar por arte própria antes de divulgar
- [x] Trocar agora (me passe o novo caminho)

**Resposta:** Trocar agora. O repo é público; “mesa privada” não protege a distribuição do zip. Até a arte própria existir, use um placeholder neutro (logo tipográfico, silhueta ou textura) e não distribua a imagem atual. Proporção: manter 16:9 para o Foundry local e gerar uma variante 2:1 (corte central) da arte final para a capa de loja/Manifest+. Não vale gerar 2:1 da imagem atual.

Detalhe técnico: ela tem 16:9 (1672×941). O padrão do Manifest+ para capa em loja é 2:1. No Foundry local funciona como está.

- [ ] Deixar em 16:9
- [x] Gerar uma versão 2:1 (corte central) além desta

**Resposta:** A arte final deve ter as duas versões: 16:9 para o Foundry local e 2:1 para a loja/Manifest+. A imagem atual não deve ser publicada em nenhuma das duas.

---

## 3. Como validar a ficha no Foundry de verdade

O que falta provar: salvar campos, trocar de aba, seletor de retrato, visão do jogador. Hoje só existe a validação visual no harness.

- [ ] Eu atualizo pelo manifest na 30000 e te mando o que quebrar (o que você já faz)
- [ ] Sincronize a pasta do repositório em `D:\Foundry vtt app data\Data\systems\night-assassins` (sobrescreve a instalação)
- [x] Use a instância de teste (`D:\FoundryData-Test`, porta 30001); você me diz se ela já tem mundo

**Resposta:** Usar a instância de teste. Ela existe e tem os mundos `qa-lumenn-isolado` e `wod5e`, mas **não** tem o sistema `night-assassins` instalado. Instalar/copiar o sistema em `D:\FoundryData-Test\Data\systems\night-assassins` e validar em um mundo clone ou em um mundo novo. Não sobrescrever `D:\Foundry vtt app data` (produção), que tem o módulo legado e outros sistemas.

---

## 4. Perícias

A base de regras (Toemasa/Sistema) não traz a lista de perícias nem o atributo de cada uma. A lista de 18 e os pares vieram da ficha antiga e do mockup 03: Arremesso, Atletismo (FOR); Arrombamento, Acrobacia, Corrida (DEX); História, Linguística, Investigação (INT); Intuição, Religião, Percepção, Sobrevivência (SAB); Foco, Adestramento (FDV); Enganação, Presença, Etiqueta, Performance (CAR).

- [x] Essa lista e esses pares valem como regra
- [ ] Ajustar (escreva abaixo o que muda)
- [ ] Perícias nem entram no sistema ainda; tirar da aba Testes

Também falta saber como a perícia funciona (proficiência, treino, bônus):

**Resposta:** Valem como **regra de mesa**, não como regra base. A base não traz a lista nem a mecânica. A ficha antiga usa o nome da perícia apenas como etiqueta e rola `1d20 + atributo`; não há proficiência, treino ou bônus separado. Decisão: manter a lista e os pares como estão e rolar `1d20 + atributo`. Se o autor quiser proficiência depois, entra como regra de mesa separada (ex.: treinada +2, especialização +4), sem alterar a base.

---

## 5. Tipos de Item

O blueprint (D3) prevê `weapon`, `specialWeapon`, `breathingForm`, `kekkijutsu`. O inventário do mockup mostra também equipamentos, consumíveis e materiais.

- [x] Só os quatro do blueprint por enquanto
- [ ] Os quatro mais `equipment`, `consumable` e `material`
- [ ] Outro conjunto:

**Resposta:** Só os quatro do blueprint (`weapon`, `specialWeapon`, `breathingForm`, `kekkijutsu`). `equipment`, `consumable` e `material` entram quando a aba Inventário for implementada; não são necessários para a ficha atual e adiá-los evita tipos vazios no DataModel.

---

## 6. Missões e anotações do Diário

- [ ] Dentro do Actor (cada jogador tem as suas)
- [x] Em Journal compartilhado, e a ficha só aponta para ele
- [ ] Missão é do Mestre; o jogador só tem anotações pessoais

**Resposta:** Journal compartilhado para missões; a ficha só aponta para o Journal. Anotações pessoais do jogador ficam no Actor (ou em Journal privado, se o Mestre preferir). Isso evita duplicar a mesma missão em cada Actor e respeita as permissões do Foundry.

---

## 7. Fonte dos títulos

Os títulos usam `Cinzel`, mas ela não vai no pacote; hoje cai em Georgia. Baixar a fonte (licença OFL) e empacotar exige sua autorização.

- [x] Pode baixar a Cinzel do repositório oficial e empacotar
- [ ] Deixar Georgia
- [ ] Outra fonte que você prefere:

**Resposta:** Pode baixar e empacotar a Cinzel (OFL 1.1). Incluir o texto da licença no pacote (`assets/fonts/OFL.txt` ou equivalente) e usar `woff2` para não inflar o zip. Manter Georgia como fallback no CSS. Baixar do repositório oficial do Google Fonts, não de fonte duvidosa.

---

## 8. O que vem depois da casca

Escolha a ordem das próximas fatias (numere 1, 2, 3...):

- [ ] Dados da ficha: derivados (Acerto, Bloqueio, Esquiva, PDV/PDR máximo), contadores de ação, Marcas de Morte
- [ ] Tipos de Item e a aba Inventário
- [ ] Armas e propriedades (Acuidade, Nitoryu, Ryōtō...)
- [ ] Respirações e Formas (aba Técnicas)
- [ ] Testes e rolagens, com Dice So Nice
- [ ] Textos da interface para `lang/pt-BR.json` (hoje estão escritos direto no template)
- [ ] Fichas de Oni, Oni Minion e NPC

**Resposta (ordem):**

1. **Dados da ficha:** derivados (Acerto, Bloqueio, Esquiva, PDV/PDR máximo), contadores de ação, Marcas de Morte.
2. **Textos da interface** para `lang/pt-BR.json`.
3. **Testes e rolagens**, com Dice So Nice.
4. **Tipos de Item e a aba Inventário.**
5. **Armas e propriedades** (Acuidade, Nitoryu, Ryōtō...).
6. **Respirações e Formas** (aba Técnicas).
7. **Fichas de Oni, Oni Minion e NPC.**

Motivo: os derivados são a base de tudo; a localização vem antes de novas telas para não multiplicar strings hardcoded; itens vêm antes de armas porque arma é um tipo de Item; Oni/Minion/NPC ficam por último porque são fichas separadas. Os passos 2 e 3 podem rodar em paralelo.

---

## 9. Ação Épica no turno

A regra diz que a Ação Épica é por arco da campanha, não por turno, mas ela aparece junto das ações do turno na aba Estados.

- [x] Tirar do bloco de turno e mostrar separada
- [ ] Deixar junto

**Resposta:** Tirar do bloco de turno. A Ação Épica é 1 por arco, não por turno; mostrar em um bloco separado “Ação Épica (1 por arco)” com custo de 5 Fôlego, o Flashback/Memória obrigatório e a consequência de Colapso Total. O bloco de turno fica só com Movimento, Ataque, Especial, Única, Completa e Reação.

---

---

# Rodada 2 (fatia 1: dados derivados)

Spec em `plans/spec-fatia-1-dados-derivados.md`. Estas respostas destravam a implementação.

## 10. Como guardar os atributos

Para calcular PDV/PDR por nível preciso saber o VIT/FDV dos níveis 1, 3 e 7.

- [ ] Guardar o valor de **criação** e os dois `+1` (nível 3 e 7) como escolhas; o atual é calculado (recomendado: o histórico sai de graça)
- [ ] Guardar só o valor **atual** e mais três snapshots preenchidos à mão
- [ ] Outro:

**Resposta:**

## 11. Iniciativa

A base não confirma a fórmula. O legado só mostra "INICIATIVA +bônus de Metal".

- [ ] `1d20 + DEX`
- [ ] Outra fórmula:
- [ ] Deixar `—` até a regra existir

**Resposta:**

## 12. Card "Resistência" na aba Combate

O mockup 02 mostra "Resistência 16" junto de Acerto, Bloqueio e Esquiva. Nas regras, Resistência é status por tipo de dano, não um número único.

- [ ] Tirar o card; resistências ficam na aba Estados
- [ ] É um teste (qual atributo?):
- [ ] Outro:

**Resposta:**

## 13. As divergências da sua referência (§9)

A fonte soma a `OrigemPDV` **a cada nível**, mas a `OrigemPDR` só **no nível 1**. A própria referência pede para confirmar essa assimetria com o autor.

- [ ] Confirmo: é assim mesmo (vira teste dourado)
- [ ] Corrigir:

**Resposta:**

## 14. PDV/PDR máximos editáveis?

Com a fórmula, o máximo deixa de ser digitado.

- [ ] Só calculado
- [ ] Calculado + um campo "ajuste do Mestre" (+/-) para casos especiais
- [ ] Calculado, mas o Mestre pode sobrescrever o total

**Resposta:**

## 15. Arte do seu mundo na 30000 como capa final

O fundo do mundo na 30000 (sol vermelho, kanji 夜の暗殺者, "Módulo Foundry v14") parece arte própria do projeto.

- [ ] É minha: pode virar a capa (me diga o caminho do arquivo)
- [ ] Não é minha / não usar
- [ ] Vou fazer outra

**Resposta:**

## 16. Commit desta rodada

Pronto e testado, mas **não commitado**: placeholder de capa, capa de terceiros no `.gitignore`, Ação Épica separada, fonte Cinzel, 2 testes novos.

- [ ] Commitar no branch (sem tag nem release)
- [ ] Commitar e publicar v0.0.3 (placeholder vai como capa)
- [ ] Esperar a fatia 1

**Resposta:**

---

## Defaults aplicados sem resposta (2026-11-12, a pedido: "prossiga")

Implementados com a opção recomendada; mude qualquer um e eu ajusto.

- **10:** criação + `+1` dos níveis 3 e 7 como escolhas; atual derivado.
- **11:** Iniciativa fica `—` (base não confirma).
- **12:** card Resistência removido da aba Combate.
- **13:** assimetria aceita como na referência (PDV da Origem todo nível, PDR só no 1).
- **14:** máximo calculado + "Ajuste do Mestre" (+/-) em Configurações.
- **Achado:** o exemplo Ninja da referência (§6.3) sobe VIT **e** FDV no nível 7, mas a regra (§2.1) dá só `+1` em **um** atributo. O teste dourado usa os snapshots do exemplo como estão; confirme qual vale.
- **PDR acima do máximo:** se o máximo cai (troca de Origem/nível), o valor atual não é cortado sozinho. Quer que eu corte ao máximo?

---

# Rodada 3 (automação)

Detalhes em `plans/plano-automacao-pendente.md`.

## 17. Origem com 2 chances

Implementei: rola; se não gostar, rola a 2ª e a 2ª vale. As regras escritas só trazem a tabela d12. Está certo assim?

- [ ] Sim
- [ ] Não, é assim:

**Resposta:**

## 18. Iniciativa

Está `1d20 + DEX + bônus de Iniciativa` (proposta). Vale?

- [ ] Sim
- [ ] Outra fórmula:

**Resposta:**

## 19. Aplicar dano em token de outro jogador

Com o socket desligado, só o Mestre ou o dono aplica. Ligar o socket para o jogador aplicar dano em inimigo/aliado pelo cartão?

- [ ] Ligar socket (o Mestre retransmite)
- [ ] Deixar só Mestre/dono

**Resposta:**

## 20. Qual fatia vem agora

- [ ] Habilidades de Origem e Classe (gatilhos)
- [ ] Manobras com Fôlego + Descanso + Teste de Morte
- [ ] Itens e armas
- [ ] Ficha de Oni

**Resposta (ordem):**

> 2026-11-13: o operador cobrou armas, crítico e inventário. Feito: tipos de Item `weapon` e `gear` (antes a decisão era só 4 tipos), aba Inventário no mockup 05, ataque com arma e crítico.

## 21. Capacidade de carga

O mockup 05 mostra "Peso total 24 / 60 kg" e "Espaços 9 / 40". As fontes não têm regra de capacidade. Hoje a aba mostra o peso total e o número de itens, sem limite.

- [ ] Sem limite (fica assim)
- [ ] Limite por FOR (fórmula: ______)
- [ ] Limite fixo de espaços: ______

**Resposta:**

## 23. "Bônus reminder" (lembretes)

Entendi "bônus reminder de vantagem, desvantagem" como: (a) o diálogo de rolagem nomeia os status que dão Vantagem/Desvantagem e (b) uma lista de lembretes no ator ("Manobra: Vantagem no próximo acerto", "+2 no próximo dano") que aparece marcada no diálogo certo e some quando gasta. Um lembrete de uso único gasto numa sequência de várias tentativas vale para a sequência inteira. É isso?

- [ ] Sim
- [ ] Era outra coisa: ______

**Resposta:**

## 24. Brasas Ardentes (Chamas) no inimigo

Os pontos de Brasas ficam no inimigo (Exaustão, dano, Atordoamento por faixa). O inimigo é de outro dono: guardar no token pelo Mestre (socket) ou só anunciar no chat?

- [ ] Guardar no inimigo (o Mestre aplica)
- [ ] Só anunciar

**Resposta:**

## 22. Quando o crítico conta

Hoje o ataque mostra "CRÍTICO" quando o natural atinge a margem da arma, e o dano ×2 e o +1 Fôlego só entram quando alguém clica em "Acertou: rolar dano" (acerto confirmado, como no legado). Está certo?

- [ ] Sim
- [ ] O +1 Fôlego vale mesmo se errar

**Resposta:**

---

# Respostas do operador (2026-12-22)

- **12:** o card "Resistência" **volta** à aba Combate. (Interpretação: resistências por tipo de dano, lidas do status, não um número único; confirmar no mockup 02.)
- **13:** operador disse que o cálculo estava errado e pediu comparar com as Origens (2026-12-22). Achado: Origens.md (30/10) = Ninja PDV 13+VIT, PDR 14+FDV; Origens/Ninja.md (04/10) = 10+VIT e 3+FDV; Progressão v0.4: por nível PDV soma o PDV da Origem e PDR soma 1+FDV. **RESOLVIDO (2026-12-22): vale Origens.md de 30/10; código e teste dourado já batem, sem mudança.**
- **14:** PDV/PDR máximos **nunca editáveis**; só o Mestre, pelo "Ajuste do Mestre". O campo deve ser somente-GM.
- **15:** capa: usar a skill Ártemis e material do projeto `D:\GIthub\sob-o-eclipse`.
- **17:** sim (Origem com 2 chances; a 2ª rolagem vale).
- **18:** sim (`1d20 + DEX + bônus de Iniciativa`).
- **19:** automatizado: ligar o socket, o Mestre retransmite; jogador aplica dano em token alheio pelo cartão.
- **21:** "como está no sistema" (interpretado: sem limite; peso total e contagem de itens, sem teto). Reabrir se a regra existir em docs-sistema.
- **22:** crítico conta pelo crítico da arma e pelos casos em que status e Formas dizem que contam.
- **24:** Brasas Ardentes guardadas no inimigo automaticamente (o Mestre aplica via socket).

- **Duas Respirações (2026-12-23):** operador confirmou Metal + Sangue = Compatível e Chamas + Neve = Incompatível. Pendentes (defaults sugeridos em plans/matriz-classes-especializacoes.md): Q1 (Secundária NR1 no nível 2 ou só com a classe no 4), Q2 (Primária de cada jogador), Q4 a Q9.

- **Respirações (2026-12-23), operador aceitou os padrões:** (1) Amor: valem os 8 Estilos próprios da ficha, mesmo com título "Respiração do Corvo"; (2) Lobo: manter as Formas do catálogo marcadas "sem ficha"; (3) Grama, 5º Estilo: custo 0 PDR; (4) Nevasca: Cristais são recurso próprio, contador separado; (5) Passivas, Fluxos e Estados Supremos entram no catálogo, depois das Formas.

- **Respirações, regra do operador (2026-12-23, substitui os padrões 2 e 3 acima):** as Respirações são exatamente como estão no markdown (plans/docs-sistema/03 - Respirações). Nada de padrão inventado: o que a ficha não especifica fica sem valor e entra numa lista de "ficha não especifica" para o operador decidir (ex.: Grama 5º Estilo, custo). Forma que só existe no catálogo e não está na ficha não vale (Lobo etc.): listar e remover do catálogo depois de mostrar a lista ao operador. Amor e as demais seguem a ficha como está escrita.

- **Catálogo de Formas, 5 decisões (2026-12-23):** (1) Sangue 9 nível 4 ("4 × FOR ou 4 × DEX"): o jogador escolhe; o motor abre um diálogo (damage guardado como `12d20 + 4 * @for | 12d20 + 4 * @dex`); (2) Chamas, 60 Pontos de Fogo Fátuo: +100% = dano final dobrado (motor ×2; a ficha das Chamas foi alinhada; os demais bônus numéricos dos patamares do motor ainda seguem a tabela antiga, ver pendência); (3) Magma aprovada, em teste de mesa (status do arquivo atualizado; Veneno segue pendente); (4) neve_08 mantida; (5) tipos de dano escolhidos pelo tema: sangue_01 cortante, sangue_08 e sangue_09 sangramento, chamas_02 e chamas_06 fogo, chamas_05 cortante+fogo, neve_01 cortante, neve_05 concussão. Sem dano no catálogo e sem tipo: sangue_04, sangue_07, magma_08 (dano extra só em texto).
- **Pendência achada:** `flameTier` (passives.mjs) usa a tabela antiga do Fogo Fátuo (+3/+3/1d6 em 60); a ficha diz +4 Acerto, +6 dano da arma, +3d10, 12 de Concussão por turno. Alinhar junto da fatia de status/buff.
