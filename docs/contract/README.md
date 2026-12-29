---
title: 'Contrato extraído dos templates CSB'
created: 2026-10-03
status: active
type: referencia
project: night-assassins-system
tags: [night-assassins, csb, contrato, foundry]
---

# Contrato extraído

Os JSONs desta pasta são gerados por `tools/extract-csb-contract.mjs` e
`tools/scan-dynamic-keys.mjs`. Eles registram fatos do snapshot importado; não
classificam ainda o que será armazenado, derivado, UI ou descartado.

## Snapshot atual

- `slayer.contract.json`: 421 chaves únicas.
- `oni.contract.json`: 244 chaves únicas.
- `oni-minion.contract.json`: 46 chaves únicas.
- `npc.contract.json`: 57 chaves únicas.
- `dynamic-keys.json`: 1112 ocorrências classificadas por arquivo e linha.

As contagens observadas divergem das estimativas do blueprint (313/189/44/55).
Isso é uma divergência de fonte/versão, não uma autorização para remover
campos. A reconciliação ocorrerá no Passo 4, após o inventário completo.

## Reprodução

```powershell
node tools/extract-csb-contract.mjs
node tools/scan-dynamic-keys.mjs
```

## Conexões

- [[../../docs/STATE|Estado do sistema novo]]
- [[../../tools/extract-csb-contract.mjs|Extrator de contratos]]
- [[../../legacy/README|Snapshot do legado]]
