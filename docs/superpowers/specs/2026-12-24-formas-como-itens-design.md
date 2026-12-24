# Formas como Itens: desenho (PROPOSTA, aguarda aprovação do Nelson)

Data: 2026-12-24 · Projeto: night-assassins-system · Fonte das regras: `plans/docs-sistema/03 - Respirações/` (43 arquivos) · Sem commit.

## 1. O pedido do Nelson (palavras dele)

- "Fazer as formas como itens, e cada 1 tem 4 níveis; o jogador, conforme sobe de nível..."
- "Cada nível tem sua mecânica própria, tem passivas, não adianta copiar o texto do markdown e colar."
- "Tem que ser em um design que não quebre." / "Isso é mt feio, não tem que fazer isso." / "Retirar o texto e fazer... não esquecendo dos combos encadeados."
- "Todas têm que funcionar" (as 43 Respirações).

## 2. Fatos medidos hoje (leitura do repo, 2026-12-24)

| Fato | Valor | Fonte |
|---|---|---|
| Respirações nos docs | 43 | `03 - Respirações/` |
| Respirações com Formas no catálogo | 36 (301 Formas) | `module/catalogs/breathings.json` |
| **Sem Formas no catálogo** | ameixeira, nevasca, tartaruga, tinta, tormenta, estrelas, macaco | `formsCatalogued: false` |
| Formas com menos de 4 níveis no catálogo | 75 (ex.: lua 10 de 16, vento_10 com 1 nível) | script de contagem |
| Níveis com `status` / `buff` preenchidos | 74 / 86 | idem |
| Buffs mapeados em código | só parte (`FORM_BUFFS` em `form-buffs.mjs`) | `unmappedBuffs()` lista o resto |
| Regra de desbloqueio atual | Nível de **Respiração** N libera os níveis 1..N da Forma | `formsFor()` em `breathing.mjs` |

Dos 75 com menos de 4 níveis, **não sei** quantos são lacuna real do doc e quantos são perda do catálogo. A fase 0 mede isso.

Estrutura real de cada doc (ex.: Ameixeira, Tinta, Macaco, Sol): passivas especiais, estágios/recursos próprios (Raízes, Raios de Luz, Roleta), Formas com **Tipo de Manobra** (Única, Reação, Ataque ou Especial, Sequência), Níveis 1-4 com PDR, texto de regra e limites, e combos (ex.: Sol, Dança do Sol, 13ª Forma: 12 PDR, 3 turnos, teste FDV por etapa).

## 3. Abordagens

1. **Item `form` por Forma (recomendada).** Cada Forma é um Item com 4 níveis estruturados. Mecânica tipada, ficha mostra cartões. Custo: migrar 301 Formas e transcrever as lacunas.
2. Manter o catálogo JSON e só melhorar a tela. Rápido, mas não é Item (Nelson pediu Item) e a mecânica continua em texto.
3. Compêndio de Itens gerado do catálogo, sem tipar a mecânica. Parece Item, mas é o mesmo "copiar e colar" por dentro. Descartada.

## 4. Modelo de dados proposto

**Item `form`** (um por Forma):
`breathing` (chave), `order`, `name`, `nameJp`, `maneuver` (única | reação | ataque | especial | sequência | passiva), `requiredBreathingLevel`, `img`, `levels[4]`.

**Cada nível** (`levels[n]`): `level`, `pdr`, `mechanic` (enum), `damage`, `damageTypes`, `test` (atributo, CD), `apply` (status e duração), `buff` (efeito mapeável), `resource` (ganha ou gasta Raízes, Raios etc.), `limits` (por turno, por combate), `note` (uma linha, sem colar o texto do markdown).

`mechanic` é o que impede o "copiar e colar": cada valor liga a um executor que já existe ou será escrito (`dano-extra-próximo-ataque`, `ataque-com-teste-prévio`, `buff-defesa`, `zona`, `reação-defensiva`, `status-no-alvo`, `recurso`, `utilidade`). Nível sem `mechanic` resolvido não passa no teste.

**Item `breathing-passive`**: passivas especiais e estágios da Respiração (Raízes da Resiliência, Solo Sagrado, Passiva de cada uma). Ligado à Respiração, sempre ativo, listado à parte, nunca "Usar".

**Item `form-combo`**: `steps[]` (Formas encadeadas, teste, dano por etapa), `fixedCost`, `limit` (uma vez por combate), `requires` (nível, atributo, recurso), `finisher` (golpe final). Cobre a Dança do Sol e os 11 combos que o catálogo já cita.

**Compêndio:** um pack `formas` com pastas por Respiração (43). A ficha referencia os Itens por UUID.

## 5. Ficha (sem despejar texto)

- Grade de **cartões de Forma**: nome, kanji, selo do tipo de manobra, 4 pips de nível (cheio = liberado pelo nível de Respiração), PDR do nível escolhido, botão Usar.
- Passivas e recursos em faixa própria no topo (Raízes, Raios como contadores).
- Combos em cartão destacado com etapas numeradas.
- Texto de regra só no detalhe de um clique, curto (campo `note`), nunca o markdown inteiro.

## 6. Regras já decididas que valem aqui

- Desbloqueio é por **nível de Respiração** (regra atual de `formsFor`). Não inventar outra.
- Texto das Respirações é literal (memória: respirações-markdown-literal). Nada de default inventado: se o doc não diz o nível 3, o nível fica **lacuna marcada**, não preenchida.
- Duas Respirações: Metal+Sangue compatível, Chamas+Neve incompatível (já em `dual-breathing.mjs`).

## 7. Fases e critérios de pronto

0. **Auditoria** (script, não muda dados): doc × catálogo, por Respiração, por Forma, por nível. Saída: relatório de lacunas. Pronto = lista das 75 e das 7, separadas em "doc incompleto" e "catálogo perdeu".
1. **Modelo + migração das 36** (tipos `form`, `breathing-passive`, `form-combo`, pack). Pronto = 301 Formas viram Itens sem perder campo; npm test verde.
2. **Transcrever as 7 sem catálogo** + lacunas reais, a partir do doc, com `mechanic` tipada.
3. **Executores de `mechanic`**: ligar aos existentes (`form-buffs`, `statuses`, `damage`, `rolls`) e cobrir o que `unmappedBuffs()` ainda lista.
4. **Passivas e recursos** (Raízes, Raios, Roleta...). 5. **Combos.**
6. **Ficha** (cartões). 7. **Teste das 43**: um teste automático por Respiração (toda Forma tem 4 níveis ou lacuna declarada; todo nível tem `mechanic` resolvida) + gate runtime no Foundry 30001 usando cada uma.

## 8. Perguntas para o Nelson (só as que mudam o resultado)

1. As lacunas de nível no doc (ex.: Lua com Formas de 1 a 3 níveis) são **intencionais** (Forma que só existe até certo nível) ou o doc ainda está incompleto?
2. Posso começar pela **fase 0 (auditoria)** agora? Ela só lê e gera relatório.
3. Ordem das 43: por Respiração que você mais usa na mesa, ou na ordem do catálogo?

## 9. Não vai entrar

Nada do CSB. Nada fora de `plans/docs-sistema/`. Sistema Player continua fora do escopo.
