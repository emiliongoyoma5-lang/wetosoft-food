# @wetosoft/licensing-client

Adaptador do WetoSoft Food para o protocolo observado no WetoSoft Licensing Server: public-key, activation, license/refresh e license/status. Usa JWT Ed25519/EdDSA via JOSE.

A aplicação fornece URL base, issuer e audience por configuração. Persistência segura, UX, refresh policy e testes automatizados serão adicionados na próxima etapa.

Limitação: o token atual não contém identificador de produto. A validação confirma licença, instalação e assinatura, mas não prova que a licença foi emitida especificamente para WetoSoft Food. Não declarar isolamento por produto até o servidor suportar essa associação.
