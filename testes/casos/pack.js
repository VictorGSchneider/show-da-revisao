/*
 * Show da Revisão — jogo de perguntas e respostas para estudar.
 * Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja o arquivo LICENSE na raiz do projeto.
 */

/* Validação e carregamento dos packs de perguntas. */
'use strict';

Testes.suite('Packs', async () => {
  const { checar, igual } = Testes;

  const valido = {
    titulo: 'Teste',
    perguntas: [{ enunciado: 'a?', alternativas: ['x', 'y'], correta: 0 }]
  };
  const p = validarPack(valido, 'teste');
  checar(p.titulo === 'Teste', 'aceita um pack mínimo válido');
  igual(p.perguntas[0].dificuldade, 3, 'dificuldade assume 3 quando ausente');
  igual(p.perguntas[0].tema, 'Geral', 'tema assume "Geral" quando ausente');
  checar(p.premios.length === PREMIOS_PADRAO.length, 'usa a escada padrão quando o pack não traz uma');

  const recusa = (obj, porque) => {
    try { validarPack(obj, 't'); checar(false, 'deveria recusar: ' + porque); }
    catch (_) { checar(true, 'recusa ' + porque); }
  };
  recusa(null, 'entrada que não é objeto');
  recusa({ perguntas: [] }, 'lista de perguntas vazia');
  recusa({ perguntas: [{ alternativas: ['a', 'b'], correta: 0 }] }, 'pergunta sem enunciado');
  recusa({ perguntas: [{ enunciado: 'q', alternativas: ['a'], correta: 0 }] }, 'menos de duas alternativas');
  recusa({ perguntas: [{ enunciado: 'q', alternativas: ['a', 'b'], correta: 5 }] }, 'índice de correta fora da lista');
  recusa({ perguntas: [{ enunciado: 'q', alternativas: ['a', 'b'], correta: -1 }] }, 'índice de correta negativo');

  const extremo = validarPack({ perguntas: [
    { enunciado: 'q', alternativas: ['a', 'b'], correta: 0, dificuldade: 99 },
    { enunciado: 'w', alternativas: ['a', 'b'], correta: 1, dificuldade: -4 }
  ] }, 't');
  igual(extremo.perguntas.map((x) => x.dificuldade), [5, 1], 'dificuldade fora da faixa é limitada a 1..5');

  /* O pack real do projeto precisa continuar válido. */
  const resposta = await fetch('packs/programacao-paralela.json');
  const real = validarPack(await resposta.json(), 'real');
  checar(real.perguntas.length > 50, `pack de Programação Paralela carrega (${real.perguntas.length} perguntas)`);
  checar(real.perguntas.every((q) => q.alternativas.length === 4), 'todas as perguntas têm 4 alternativas');
  checar(real.perguntas.every((q) => q.justificativa), 'todas as perguntas têm justificativa');

  /* Formatação desigual nas alternativas entrega a resposta. */
  const vazando = real.perguntas.filter((q) => {
    const marcadas = q.alternativas.map((a) => a.includes('`'));
    return marcadas.some(Boolean) && !marcadas.every(Boolean);
  });
  igual(vazando.length, 0, 'nenhuma pergunta destaca só algumas alternativas');
});
