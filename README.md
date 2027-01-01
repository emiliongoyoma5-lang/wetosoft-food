# WetoSoft Food

Sistema de gestão para restaurantes, padarias, pastelarias, cafés, bares, geladarias, pizzarias e estabelecimentos com atividades combinadas.

## Estado atual
- Fundação React + TypeScript + Vite + PWA.
- Ecrã de ativação por código.
- Validação local de JWT Ed25519/EdDSA.
- Consulta de estado e refresh através do WetoSoft Licensing Server.
- Persistência do token e da chave pública em IndexedDB.
- Identificador estável da instalação.
- Fallback offline apenas enquanto o JWT local continuar válido.

A interface de gestão ainda está em construção. A ativação e validação foram implementadas no código, mas ainda precisam de testes de execução contra um ambiente real do Licensing Server.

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

1. Copiar `.env.example` para `.env`.
2. Definir `VITE_LICENSING_API_BASE_URL` para o URL público do servidor, incluindo `/api/v1`.
3. Confirmar issuer e audience com a configuração do Licensing Server.
4. Executar:

```bash
npm install
npm run dev
```

Para validar a compilação:

```bash
npm run typecheck
npm run build
```

Nunca colocar a chave privada Ed25519 no projeto Food. A chave privada permanece exclusivamente no Licensing Server.

## Repositórios relacionados
- [WetoSoft Licensing Server](https://github.com/emiliongoyoma5-lang/wetosoft-licensing-server)
- [WetoSoft Business](https://github.com/emiliongoyoma5-lang/wetosoft-cliente)

Este repositório é independente. O desenvolvimento do WetoSoft Food não deve alterar os repositórios relacionados.
