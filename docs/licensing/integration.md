# Integração com WetoSoft Licensing Server

## Princípio
Reutilizar o protocolo existente no repositório `wetosoft-licensing-server`, branch `testing`. Não criar licenciamento paralelo.

## Dois contextos diferentes
1. Autenticação administrativa: login do painel, passwords Scrypt e sessões com tokens armazenados como hash.
2. Licença do produto: ativação por código e JWT assinado com Ed25519/JOSE EdDSA.

O Food não utiliza credenciais administrativas.

## Endpoints observados
| Método | Endpoint | Função |
|---|---|---|
| GET | `/api/v1/public-key` | JWK pública |
| POST | `/api/v1/activation` | Ativação inicial/repetição segura |
| POST | `/api/v1/license/refresh` | Novo JWT para instalação ativa |
| POST | `/api/v1/license/status` | Estado atual no servidor |

Ativação recebe `activationCode` e `installationId`. A resposta inclui `token`, `licenseId`, `tenantId` e `expiresAt`.

O servidor calcula o hash do código, verifica empresa/licença/datas, assina o JWT e só depois tenta consumir o código atomicamente. A mesma instalação pode repetir a ativação se a resposta se perder; outra instalação recebe `ACTIVATION_CODE_ALREADY_USED`.

## JWT observado
A assinatura é Ed25519/EdDSA. A chave privada permanece no servidor; o cliente obtém a chave pública.

Claims: `typ=WetoSoftLicense`, `tenantId`, `company`, `email`, `plan`, `licenseId`, `installationId`, `startsAt`, `expiresAt`, `features`, além de `iss`, `aud`, `iat`, `nbf`, `exp`, `jti`.

O cliente verifica assinatura, algoritmo, issuer, audience, validade temporal, tipo, kid e installationId.

## Regras para Food
- installationId estável, persistido por instalação.
- Chave de ativação apenas na ativação inicial.
- Guardar token e validar assinatura localmente.
- Refresh e status quando houver conectividade.
- Nunca confiar apenas em valores da interface.
- Nunca embutir a chave privada.
- Não apagar dados quando a licença expirar.
- Não simular sucesso se a API estiver indisponível.

## Lacunas verificadas
- O JWT atual não inclui identificador do produto.
- O modelo observado liga licença a tenant e plano, mas não isola formalmente Business/Food/School/Health.
- `features` existe, mas não há contrato formal de direitos de módulos/upgrades permanentes.
- O JWT expira na data de expiração da licença; não foi observado período offline adicional.
- Refresh exige licença ativa e dentro da validade.
- O fluxo de pagamentos/renovação não representa ainda conta comercial com várias licenças e pagamentos agrupados.

Não contornar estas lacunas no Food. Uma futura evolução do Licensing Server deve ser feita separadamente e autorizada. Até lá, não declarar isolamento por produto.

## Política offline
O Food pode operar offline enquanto o JWT guardado for válido e a assinatura puder ser verificada com a chave pública em cache. O contrato atual não autoriza tolerância após `exp`. Avisos e bloqueios devem preservar os dados locais.
