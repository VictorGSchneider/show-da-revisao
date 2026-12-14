# Quiz de Estudo

Jogo de perguntas e respostas com a cara do **Show do Milhão** (painel azul com
moldura dourada, pergunta em caixa laranja, alternativas numeradas de 1 a 4 e a
faixa ERRAR / PARAR / ACERTAR), feito para **estudar**: depois de cada resposta
ele mostra a justificativa e de onde ela veio, e no fim aponta o que você errou
por tema.

O motor é genérico. Todo o conteúdo fica em arquivos JSON na pasta `packs/`,
então dá para jogar qualquer matéria sem mexer no código.

## Baixar

**[Baixar o aplicativo Android](https://github.com/VictorGSchneider/show-da-revisao/releases/latest)**
— funciona sem internet e não pede nenhuma permissão.

Para jogar no computador, veja abaixo.

## Como jogar

```bash
./jogar.sh
```

O script sobe um servidor local (porta 8000, ou a próxima livre) e abre o
navegador. `Ctrl+C` encerra. Para escolher a porta: `./jogar.sh 8080`.

Se preferir subir à mão:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000/
```

> Abrir o `index.html` com dois cliques **não funciona** para listar os packs:
> pelo protocolo `file://` o navegador bloqueia a leitura dos arquivos JSON.
> Nesse caso ainda dá para usar o botão "Carregar pack de um arquivo…".

### Atalhos de teclado

| Tecla | Ação |
| --- | --- |
| `1`-`4` ou `a`-`d` | responder |
| `Enter` ou espaço | continuar após a resposta |
| `Esc` | pausar / retomar |

O servidor do `jogar.sh` manda o navegador não guardar cache, então basta
recarregar a página depois de editar um pack.

## Regras da partida

- No menu você escolhe o tamanho (**5, 10, 15, 20, 25 ou Todas**) e o tempo por
  pergunta (**Ilimitado, 15s, 30s, 60s ou 90s**). As escolhas ficam guardadas
  para as próximas vezes.
- As perguntas são distribuídas pelas 5 faixas de dificuldade e a partida
  sempre sobe, da mais fácil para a mais difícil.
- A escada de prêmios se ajusta ao tamanho: vai sempre de R$ 1.000 a
  R$ 1.000.000, com mais ou menos degraus no meio.
- Alternativas e perguntas são embaralhadas a cada partida.
- **Portos seguros** a um terço e a dois terços da escada (marcados com ◆). Ao
  errar, o prêmio cai para o último porto seguro ultrapassado. Em partidas de 4
  ou 5 perguntas há um só, no meio.
- A escada fica sempre numa coluna à direita, inclusive no celular, onde ela é
  estreita (valores abreviados: `1 MIL`, `500 MIL`, `1 MI`) e **rola no arrasto
  do dedo**. Ela acompanha sozinha o degrau atual.
- A escada usa as cores do tabuleiro do jogo: azul-marinho embaixo, subindo por
  verde, azul, ciano e amarelo até o vermelho em cima. Os degraus ainda não
  alcançados ficam mais apagados e acendem conforme você sobe. As cores se
  distribuem pela escada inteira, mesmo em packs com menos de 15 perguntas.
- Três ajudas, uma vez cada: **50:50**, **Plateia** e **Pular**.
- A faixa embaixo mostra sempre o que está em jogo: quanto sobra se **errar**
  (o último porto seguro), quanto leva se **parar** (clique nessa caixa para
  encerrar) e quanto vale **acertar** a pergunta atual.
- A plateia erra mais nas perguntas difíceis — não é um oráculo.
- Acerto e erro têm animação (pulso e tremor), e o fim da partida solta uma
  **chuva de dinheiro**: cédulas do real caem girando, em quantidade e valor
  proporcionais ao prêmio — nada se você não levou nada, umas poucas notas de
  R$ 2, R$ 5 e R$ 10 nos prêmios baixos, e uma tempestade de R$ 50, R$ 100 e
  R$ 200 no milhão. Quem usa `prefers-reduced-motion` não recebe nenhuma delas.

### Cronômetro, pausa e saída

- O relógio no alto do painel **conta para cima** no modo ilimitado e fica
  **regressivo** quando há limite, ficando vermelho e pulsando nos últimos 5
  segundos. Acabando o tempo, conta como erro — mas o jogo ainda mostra a
  resposta certa e a justificativa, porque a ideia é estudar.
- **Pausar** (botão ou `Esc`) esconde a pergunta e congela o relógio, para você
  sair da frente da tela sem ver a resposta nem perder tempo.
- **Menu** sai da partida sem perdê-la, congelando o relógio. O menu passa a
  oferecer **Continuar partida** (volta jogando de onde parou) ou
  **Começar nova** (descarta e inicia outra na hora). O aviso só aparece quando
  existe mesmo uma partida guardada.
- A partida vive só na memória: **fechar ou recarregar a página sempre começa
  do zero**. Só o tamanho e o tempo escolhidos ficam guardados.

## Jogadores, modos e progresso

No topo do menu ficam os **jogadores** deste aparelho. Cada um tem apelido,
histórico, estatísticas e a própria partida interrompida. Trocar de pessoa é um
toque; criar outra é o botão `+`.

Três **modos**:

| Modo | O que faz |
| --- | --- |
| **Sozinho** | a partida normal, com escada e portos seguros |
| **Revezamento** | duas ou mais pessoas no mesmo aparelho, alternando a cada pergunta |
| **Meus erros** | sorteia só as perguntas que você já errou, para revisão dirigida |

No **revezamento** ninguém é eliminado: quem erra apenas não pontua naquela
pergunta e passa a vez. A partida vai até o fim e todos respondem a mesma
quantidade, para que ninguém fique parado assistindo. Cada acerto vale o valor
do degrau, e vence quem acumular mais. O placar fica visível durante o jogo.

Na tela final, quando há mais de uma pessoa com partidas, aparece o **ranking
deste aparelho** (melhor prêmio e aproveitamento). Não há ranking online: o jogo
não tem conta, servidor nem acesso à internet.

### Salvar progresso

O interruptor **Salvar progresso** (em Ajustes) controla tudo:

- **Ligado:** guarda histórico e estatísticas por jogador, as perguntas erradas
  (que alimentam o modo "Meus erros") e a partida interrompida, oferecida de
  volta quando você reabre o assunto.
- **Desligado:** apaga o que estava guardado e o jogo volta a esquecer tudo ao
  fechar, como antes.

Em Ajustes também dá para renomear e remover jogadores, apagar só o seu
histórico ou apagar todos os dados do aparelho.

## Som

Efeitos de acerto, erro, contagem final, troca de vez, vitória e derrota. São
**sintetizados na hora** pela Web Audio API: não há arquivo de áudio nenhum, o
que mantém o APK pequeno e tudo funcionando offline. Liga, desliga e volume
ficam em Ajustes, e quem usa `prefers-reduced-motion`… bem, esse não afeta som —
mas o volume zero resolve.

## Relatório de estudo

No fim da partida há dois caminhos:

- **Ver relatório** abre o relatório completo dentro do próprio jogo, em um
  painel rolável (tela cheia no celular). Fecha no botão, tocando fora ou com
  `Esc`. Dá para baixar o `.md` de dentro dele.
- **Baixar (.md)** salva direto o arquivo.

Os dois saem da mesma fonte de dados, então nunca divergem. O conteúdo é:

- data, placar, resultado, tempo total, tempo médio e a pergunta mais demorada;
- tabela de aproveitamento por tema, da pior para a melhor;
- cada pergunta (erros primeiro), com a sua resposta, a correta, **quanto tempo
  você levou**, a justificativa e a fonte.

O arquivo sai como `relatorio-<assunto>-<data>-<hora>.md` e vai para a pasta de
downloads (no aplicativo Android, para *Downloads* do celular). Como é Markdown,
abre direto no Obsidian ou em qualquer editor.

## Aplicativo Android (offline)

O jogo também roda como aplicativo no celular, **sem internet nenhuma**. A pasta
`android/` tem uma casca nativa mínima: uma `WebView` que serve o jogo a partir
dos próprios arquivos do aplicativo.

```bash
cd android
./build.sh
```

Gera `android/show-da-revisao.apk` (~320 KB). Copie para o celular e abra para
instalar, ou use `adb install -r show-da-revisao.apk`. Para instalar fora da
Play Store é preciso permitir "instalar apps desconhecidos" para o app que abriu
o arquivo (o gerenciador de arquivos, por exemplo).

O build **não baixa nada**: usa `aapt2`, `javac`, `d8`, `zipalign` e `apksigner`
do SDK Android que já estiver na máquina (procura em `$ANDROID_HOME` ou
`~/Android/Sdk`). Não usa Gradle. A chave de assinatura é criada na primeira
execução, em `android/chave-debug.jks` — guarde esse arquivo se quiser publicar
atualizações que o Android reconheça como o mesmo aplicativo.

### Dentro do aplicativo

- O aplicativo **não pede nenhuma permissão** e não declara acesso à internet.
- Os assuntos que vêm embutidos funcionam de imediato.
- **Carregar pack de um arquivo…** abre o gerenciador de arquivos do celular,
  então dá para jogar um `.json` novo sem reinstalar o aplicativo. É assim que
  se troca de matéria no celular.
- **Baixar relatório (.md)** grava o arquivo na pasta *Downloads* do celular.
- As preferências de tamanho e tempo ficam guardadas entre as sessões.

### Atualizar o jogo dentro do APK

Qualquer mudança em `index.html`, `app.js`, `style.css`, `img/` ou `packs/` entra
no aplicativo na próxima execução do `build.sh` — o script copia esses arquivos
para dentro do APK.

## Enviar um pack

Packs novos são bem-vindos. Um pack é **um arquivo `.json`** na pasta `packs/` —
o envio é o arquivo inteiro, nunca pergunta por pergunta.

Pelo navegador, sem instalar nada e sem saber git:

1. Abra [esta página](https://github.com/VictorGSchneider/show-da-revisao/new/main/packs).
2. Dê um nome ao arquivo terminando em `.json` (ex.: `calculo-1.json`) e cole o conteúdo.
3. Acrescente a entrada correspondente em
   [`packs/index.json`](https://github.com/VictorGSchneider/show-da-revisao/edit/main/packs/index.json),
   senão o pack não aparece no menu:

   ```json
   { "arquivo": "calculo-1.json", "titulo": "Cálculo I",
     "descricao": "Limites, derivadas e integrais.", "etiquetas": ["40 perguntas"] }
   ```
4. Escolha *Propose new file* — o GitHub cria o fork e abre o pull request sozinho.

Uma conferência automática roda no pull request. Para rodar antes de enviar:

```bash
node ferramentas/validar-packs.mjs
```

Ela recusa JSON inválido, `correta` fora da lista, alternativas repetidas ou
vazias, enunciados duplicados e pack fora do `index.json`. Avisa (sem recusar)
quando falta justificativa ou o pack é muito curto.

Para começar, copie `packs/_modelo.json` — ele tem exemplos que explicam cada
campo. O formato completo está logo abaixo.

## Criar um pack de outra matéria

1. Copie `packs/_modelo.json` para `packs/minha-materia.json`.
2. Escreva as perguntas (veja o formato abaixo).
3. Registre o arquivo em `packs/index.json`.

Para testar sem registrar, use o botão "Carregar pack de um arquivo…" no menu.

### Formato do pack

```json
{
  "titulo": "Nome curto que aparece no card",
  "materia": "Descrição longa, opcional",
  "descricao": "Uma linha mostrada no card do menu",
  "moeda": "R$",
  "cores": { "destaque": "#f5c451", "destaque2": "#6f8cff" },
  "premios": [1000, 2000, 5000],
  "perguntas": [ ... ]
}
```

| Campo | Obrigatório | O que faz |
| --- | --- | --- |
| `titulo` | não | nome do pack (padrão: "Quiz") |
| `moeda` | não | prefixo do prêmio; `"pts"` ou `""` para jogar por pontos |
| `cores.destaque` | não | cor das molduras e dos valores (o dourado) |
| `cores.destaque2` | não | cor secundária (barra lateral do feedback) |
| `premios` | não | escada própria; o padrão vai de 1.000 a 1.000.000 |
| `perguntas` | **sim** | lista de perguntas |

### Formato de uma pergunta

```json
{
  "dificuldade": 3,
  "tema": "OpenMP",
  "enunciado": "Pergunta, com `código` se precisar",
  "alternativas": ["certa", "errada", "errada", "errada"],
  "correta": 0,
  "justificativa": "Por que é essa, em **negrito** se precisar",
  "fonte": "Lista, Parte 3 — 3.2"
}
```

| Campo | Obrigatório | Observações |
| --- | --- | --- |
| `enunciado` | **sim** | texto da pergunta |
| `alternativas` | **sim** | 2 ou mais; o jogo embaralha |
| `correta` | **sim** | **índice** da certa, começando em **0** |
| `dificuldade` | não | 1 a 5 (padrão 3); define o degrau da escada |
| `tema` | não | padrão "Geral"; usado no resumo final |
| `justificativa` | não | mostrada após responder — é o que faz o jogo servir para estudar |
| `fonte` | não | de onde veio a resposta |

Marcações aceitas no enunciado, nas alternativas e na justificativa:
`` `código` ``, ```` ```bloco de código``` ````, `**negrito**` e `*itálico*`.
O HTML é escapado antes, então o pack não consegue injetar marcação na página.

> **Cuidado ao formatar alternativas.** Se só uma delas aparecer com
> `` `código` ``, ela se destaca das outras e entrega a resposta. Ou formate
> todas as quatro do mesmo jeito, ou nenhuma. O pack de Programação Paralela
> usa alternativas sem nenhuma marcação justamente por isso.

O texto **não** é colocado em maiúsculas, ao contrário do programa de TV: em um
quiz de programação isso destruiria identificadores como `MPI_Scatter`,
`fork()` ou `__syncthreads()`, que são sensíveis a maiúsculas e minúsculas.

### Quantas perguntas escrever

O mínimo para jogar é 1, mas a partida fica boa a partir de ~30, com pelo menos
6 por faixa de dificuldade — assim o sorteio não repete e o "Pular" tem reserva.
Se faltar pergunta em uma faixa, o motor pega da faixa mais próxima. Se o pack
tiver menos perguntas do que o tamanho escolhido, a partida usa todas e avisa
no menu.

## Arquivos

```
show-da-revisao/
├── index.html          estrutura das telas
├── css/style.css       todo o visual e as animações
├── js/                 o motor, dividido por responsabilidade
├── img/                fundo do cenário
├── packs/              o conteúdo das matérias
├── android/            casca nativa e build.sh do APK
├── docs/DESIGN.md      decisões de projeto
└── jogar.sh            sobe o servidor local e abre o navegador
```

Os arquivos em `js/` carregam nesta ordem (declarada no `index.html`), porque
`nucleo.js` define as constantes e utilidades que os outros usam, e `app.js`
precisa que tudo já exista para ligar os eventos:

| Arquivo | Responsabilidade |
| --- | --- |
| `som.js` | efeitos sonoros sintetizados, sem arquivos de áudio |
| `dados.js` | perfis, estatísticas e progresso salvo (localStorage) |
| `nucleo.js` | constantes, estado compartilhado e utilidades |
| `pack.js` | validação e carregamento dos packs de perguntas |
| `relogio.js` | cronômetro e pausa |
| `efeitos.js` | animações e a chuva de cédulas |
| `partida.js` | sorteio, escada, exibição, correção e ajudas |
| `fim.js` | prêmio final, placar, ranking e revisão |
| `relatorio.js` | relatório na tela e em Markdown |
| `menu.js` | perfis, modos, seletores e ajustes |
| `app.js` | liga os controles e dá a partida |

Mexer numa parte não exige ler as outras: cada arquivo tem um assunto só.

## Pack incluído

**Programação Paralela** (UNIJUÍ) — 89 perguntas sobre processos e `fork()`,
POSIX Threads, OpenMP, MPI, CUDA e fundamentos de desempenho (Amdahl,
Gustafson-Barsis, Moore, escalabilidade, divisão de carga). As respostas e
justificativas vêm da lista de exercícios da disciplina e dos seus 35 gabaritos.
