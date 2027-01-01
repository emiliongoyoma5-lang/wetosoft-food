# WetoSoft Food

Sistema de gestão para restaurantes, padarias, pastelarias, cafés, bares, geladarias, pizzarias e estabelecimentos com atividades combinadas.

## Estado
Fundação técnica em desenvolvimento. A arquitetura e as decisões são registadas em `docs/`.

## Objetivos
- Interface adaptável a computadores, tablets e smartphones.
- Operação offline-first, individual e multidispositivo através de rede local.
- Infraestrutura híbrida: local e nuvem.
- Instalação independente por empresa.
- Atividades e módulos combináveis.
- Reutilização do WetoSoft Licensing Server existente, sem duplicar licenciamento.

## Estrutura
- `apps/client`: aplicação web/PWA.
- `packages/licensing-client`: adaptador do protocolo de licenças.
- `docs/architecture`: arquitetura do produto.
- `docs/licensing`: contrato e limitações de integração.

## Desenvolvimento
Requer Node.js 24+ e npm.
```bash
npm install
npm run dev
npm run build
```

## Repositórios relacionados
- [WetoSoft Licensing Server](https://github.com/emiliongoyoma5-lang/wetosoft-licensing-server)
- [WetoSoft Business](https://github.com/emiliongoyoma5-lang/wetosoft-cliente)

Este repositório é independente. O desenvolvimento do WetoSoft Food não deve alterar os repositórios relacionados.
