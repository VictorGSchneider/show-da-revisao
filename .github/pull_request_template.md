<!-- Para enviar um pack de perguntas, basta o arquivo .json em packs/
     e a entrada correspondente em packs/index.json. -->

## O que este pull request traz

<!-- Ex.: pack de Cálculo I com 40 perguntas. -->

## Se for um pack novo

- [ ] O arquivo está em `packs/` e termina em `.json`
- [ ] Acrescentei a entrada em `packs/index.json`
- [ ] Cada pergunta tem `justificativa` (é o que faz o jogo servir para estudar)
- [ ] `correta` é o **índice** da alternativa certa, começando em **0**
- [ ] As alternativas estão formatadas do mesmo jeito entre si
      (crases em todas ou em nenhuma — só uma destacada entrega a resposta)

A conferência roda sozinha neste pull request. Para rodar antes de enviar:

```bash
node ferramentas/validar-packs.mjs
```
