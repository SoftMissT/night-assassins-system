---
title: "Plano de incorporação do legado Night Assassins"
created: 2026-10-03
status: active
type: plano
project: night-assassins-system
tags: [night-assassins, migração, foundry, sdd]
---

# Plano de incorporação do legado

## Decisão recomendada

Manter o sistema novo na raiz e incorporar o projeto CSB em
`legacy/night-assassins-csb-automation/` como snapshot de referência. Não
achatar `scripts/`, `macros/` ou `src/` legados sobre `module/`: isso misturaria
o runtime CSB (`system.props`) com o contrato novo (`system.*`) e destruiria a
fronteira que o ADR-0002 estabeleceu.

## Por que esta forma

- preserva a fonte executável antiga e seus 1088+ testes como evidência;
- mantém a árvore nova instalável como um sistema Foundry independente;
- permite comparar hashes e revisar cada portabilidade;
- evita versionar dependências, caches e pacotes gerados;
- mantém a migração reversível: nada do legado é apagado ou sobrescrito.

## Pipeline

1. importar o snapshot não-gerado da Hive;
2. extrair contratos de templates, fórmulas e chaves dinâmicas;
3. classificar campos contra as decisões D1–D7 e os requisitos aprovados;
4. portar lógica pura para `module/core/` com testes dourados;
5. portar DataModels, serviços, fichas, compêndios e migrador em fatias;
6. validar cada fatia em Node e, separadamente, no Foundry v14.

## Critérios de aceitação desta incorporação

- a origem e as exclusões ficam documentadas;
- nenhum arquivo local preexistente é sobrescrito;
- o snapshot contém os diretórios de fonte, testes, contratos e memória do
  legado, mas não seus artefatos gerados;
- `npm test` do sistema novo permanece verde;
- o próximo passo é determinístico e reproduzível.

## Riscos e decisões abertas

- O snapshot da Hive pode conter alterações não commitadas; o hash de cada
  fonte deve ser conferido antes da portabilidade.
- As seis perguntas em `docs/STATE.md` permanecem abertas e não serão
  resolvidas por inferência.
- O gate visual/runtime do Foundry não é substituído por testes Node.

## Conexões

- [[../STATE|Estado do projeto]]
- [[../../legacy/README|Snapshot do legado]]
- [[../../plans/night-assassins-system-blueprint|Blueprint de migração]]
