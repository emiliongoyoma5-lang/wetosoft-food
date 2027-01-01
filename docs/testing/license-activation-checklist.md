# Testes manuais — ativação e validação de licença

## Preparação
- Utilizar uma implantação de TESTE do WetoSoft Licensing Server.
- Configurar a URL base no `.env` do Food, incluindo `/api/v1`.
- Confirmar que o servidor possui `LICENSE_PRIVATE_JWK_JSON`, `LICENSE_ISSUER` e `LICENSE_AUDIENCE` configurados.
- Gerar uma licença de teste ativa e um código de ativação ainda não utilizado.

## Casos de teste
1. **Primeira ativação:** introduzir um código válido; esperar resposta assinada e ecrã de licença ativa.
2. **Persistência:** recarregar a aplicação; não deve pedir o código novamente.
3. **Validação online:** com internet, o Food consulta o estado e pede refresh do token.
4. **Renovação depois da expiração:** deixar o JWT local expirar, renovar a licença no painel central e voltar a ligar o Food; a consulta de estado e o refresh online devem recuperar o acesso sem pedir um novo código.
5. **Modo offline:** desligar a rede antes de abrir a aplicação; se o token ainda for válido e a chave pública estiver em cache, deve entrar em modo offline.
6. **Token expirado:** simular ou aguardar expiração; o Food deve bloquear acesso e preservar os dados locais.
7. **Código inexistente:** mostrar mensagem clara sem guardar licença.
8. **Código já ativado noutra instalação:** rejeitar a ativação.
9. **Resposta perdida na ativação:** repetir o mesmo código na mesma instalação; o servidor deve permitir a repetição idempotente.
10. **Licença suspensa/revogada:** com o servidor acessível, bloquear o acesso sem apagar dados.
11. **Assinatura inválida:** alterar o token armazenado em ambiente de teste; a validação deve falhar.
12. **Installation ID diferente:** validar token com outro ID; a validação deve falhar.
13. **Chave pública indisponível no primeiro uso:** não enviar nem consumir o código de ativação.

## Critério de aceitação
Nenhum teste é considerado aprovado até ser executado numa implantação real de teste e registado com o resultado observado. A leitura estática do código não substitui testes de browser, rede e integração.
