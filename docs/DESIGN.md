# Design — Quiz de estudo estilo Show do Milhão

Data: 2026-12-13

## Intenção e porquê
Ferramenta de **estudo próprio** (confirmado pelo usuário) para revisar o conteúdo da
disciplina de Programação Paralela (UNIJUÍ) respondendo perguntas, com a tensão do
formato Show do Milhão por cima. O motor é genérico: o usuário troca o pack de
perguntas para estudar outras matérias.

## Objetivos
- Abrir no navegador e jogar sem instalar nada além do que já existe na pasta.
- Motor 100% separado do conteúdo: nenhuma pergunta de Programação Paralela no motor.
- Trocar de matéria = adicionar um arquivo de pack e escolher no menu inicial.
- Depois de cada resposta, mostrar a justificativa e de onde ela vem (modo estudo).
- Ao final, dizer o que errou por tema, para orientar a revisão.

## Não-objetivos
- Multiplayer, placar online, contas de usuário, backend.
- Editor gráfico de perguntas (packs são editados à mão).

## Anti-objetivos (fracasso mesmo funcionando)
- Virar um quiz genérico sem justificativa: sem o "porquê" não serve para estudar.
- Exigir build, npm, bundler ou internet para rodar.
- Acoplar o conteúdo ao motor, impedindo trocar de matéria.

## Restrições
- Abre via **porta local** (decisão do usuário), o que libera `fetch()` de arquivos
  locais e permite packs em JSON puro. Sem servidor (`file://`) o `fetch` seria
  bloqueado; por isso existe também o carregamento por seletor de arquivo.
- Sem dependências externas: HTML/CSS/JS puro, sem framework nem CDN.
- Python já disponível no `.venv` da pasta para servir os arquivos estáticos.

## Abordagens consideradas
1. **HTML único com tudo embutido** — abre com duplo clique, mas misturar conteúdo e
   motor contraria o pedido de trocar tema/perguntas. Descartada.
2. **Packs em `.js` que se auto-registram** — funciona em `file://`, mas obriga o
   usuário a escrever JavaScript e cuidar de sintaxe para cadastrar perguntas.
   Descartada depois que o usuário liberou a porta local.
3. **Estáticos servidos por porta local, packs em JSON** *(escolhida)* — JSON é o
   formato mais simples de editar à mão, o `fetch` funciona, dá para listar os packs
   disponíveis e trocar de matéria pelo menu. Custo: precisa subir o servidor, que é
   resolvido por um script de um comando.

## Como foi decidido
- Arquivos: `index.html`, `app.js`, `style.css`, `packs/*.json`, `packs/index.json`,
  `jogar.sh`, `README.md`.
- Partida: 15 perguntas em 5 faixas de dificuldade (3 por faixa), 4 alternativas,
  prêmio acumulado, portos seguros nas perguntas 5 e 10, botão de parar e levar o
  prêmio, erro derruba para o último porto seguro.
- Ajudas (uma vez cada): cartas/pular, 50:50, plateia. A plateia erra mais nas
  perguntas difíceis, em vez de apontar sempre a correta.
- Embaralhamento de perguntas e de alternativas a cada partida, respeitando a faixa
  de dificuldade de cada degrau.
- Modo estudo: após responder, mostra `justificativa` e `fonte`. No fim, resumo dos
  erros agrupados por `tema`.
- Pack declara: `titulo`, `materia`, `moeda`, `cores` e `perguntas[]`, cada uma com
  `dificuldade` (1-5), `enunciado`, `alternativas`, `correta`, `justificativa`,
  `fonte`, `tema`.
- Conteúdo do primeiro pack extraído do `Lista_Programacao_Paralela.ipynb` (35
  gabaritos) e dos `.md` da pasta.

## Revisões durante a construção

- **Tema (pedido do usuário):** reproduzir a interface do Show do Milhão —
  painel azul com moldura dourada, pergunta em caixa laranja/vermelha,
  alternativas vermelhas numeradas de 1 a 4 (o azul fica só no painel), verde na
  resposta certa e faixa ERRAR / PARAR / ACERTAR no rodapé.
- **Sem maiúsculas no conteúdo:** o programa de TV usa tudo em caixa alta, mas
  isso corromperia identificadores sensíveis a maiúsculas (`MPI_Scatter`,
  `fork()`, `__syncthreads()`). A caixa alta ficou só nos rótulos da interface.
- **Alternativas sem marcação de código:** uma tentativa de formatar
  identificadores dentro das alternativas deixou só a correta destacada em
  várias questões, entregando a resposta. Revertido: nenhuma alternativa tem
  marcação, o que é consistente e não vaza.
- **Sem modo claro:** o cenário é escuro por natureza; o alternador foi retirado.
- **Trava de 300 ms ao exibir a pergunta:** impede que o clique que trocou de
  tela (ou um clique duplo) conte como resposta.
- **Servidor sem cache:** o `jogar.sh` envia `Cache-Control: no-store`, senão o
  navegador continua servindo a versão antiga de um pack recém-editado.

## Deixado para quem implementa
- Paleta e tipografia concretas, desde que legíveis em tela clara e escura.
- Estrutura interna do `app.js` e formato exato do resumo final.
