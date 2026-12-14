/*
 * Show da Revisão — Copyright (c) 2026 Victor Gabriel Schneider
 * Licenciado sob a Licença MIT. Veja LICENSE na raiz do projeto.
 *
 * Confere os packs da pasta packs/. Roda sozinho em cada pull request
 * e também na mão:  node ferramentas/validar-packs.mjs
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';

const PASTA = 'packs';
const MIN_ALTERNATIVAS = 2;

const problemas = [];
const avisos = [];

const erro = (arquivo, texto) => problemas.push(`${arquivo}: ${texto}`);
const aviso = (arquivo, texto) => avisos.push(`${arquivo}: ${texto}`);

function conferirPergunta(arquivo, q, i) {
  const onde = `pergunta ${i + 1}`;

  if (typeof q.enunciado !== 'string' || !q.enunciado.trim()) {
    erro(arquivo, `${onde}: falta o enunciado`);
  }
  if (!Array.isArray(q.alternativas) || q.alternativas.length < MIN_ALTERNATIVAS) {
    erro(arquivo, `${onde}: precisa de ${MIN_ALTERNATIVAS} alternativas ou mais`);
    return;
  }
  if (q.alternativas.some((a) => typeof a !== 'string' || !a.trim())) {
    erro(arquivo, `${onde}: há alternativa vazia`);
  }
  if (new Set(q.alternativas).size !== q.alternativas.length) {
    erro(arquivo, `${onde}: há alternativas repetidas`);
  }
  if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta >= q.alternativas.length) {
    erro(arquivo, `${onde}: "correta" deve ser o índice de uma alternativa, começando em 0`);
  }
  if (q.dificuldade !== undefined &&
      (!Number.isFinite(q.dificuldade) || q.dificuldade < 1 || q.dificuldade > 5)) {
    erro(arquivo, `${onde}: dificuldade deve ficar entre 1 e 5`);
  }

  /* Formatar só algumas alternativas destaca a resposta na tela. */
  const comCodigo = q.alternativas.map((a) => String(a).includes('`'));
  if (comCodigo.some(Boolean) && !comCodigo.every(Boolean)) {
    erro(arquivo, `${onde}: use crases em todas as alternativas ou em nenhuma — ` +
                  'só uma destacada entrega a resposta');
  }

  if (!q.justificativa) {
    aviso(arquivo, `${onde}: sem justificativa (o jogo perde a função de estudo)`);
  }
}

async function conferirArquivo(nome) {
  const caminho = join(PASTA, nome);
  let dados;

  try {
    dados = JSON.parse(await readFile(caminho, 'utf8'));
  } catch (e) {
    erro(nome, `não é JSON válido — ${e.message}`);
    return null;
  }

  if (!dados || typeof dados !== 'object') { erro(nome, 'o conteúdo não é um objeto'); return null; }
  if (!dados.titulo) erro(nome, 'falta "titulo"');
  if (!Array.isArray(dados.perguntas) || !dados.perguntas.length) {
    erro(nome, 'falta a lista "perguntas"');
    return null;
  }

  dados.perguntas.forEach((q, i) => conferirPergunta(nome, q, i));

  const enunciados = dados.perguntas.map((q) => String(q.enunciado).trim().toLowerCase());
  const repetidos = enunciados.filter((e, i) => enunciados.indexOf(e) !== i);
  if (repetidos.length) erro(nome, `${repetidos.length} enunciado(s) repetido(s)`);

  if (dados.perguntas.length < 10) {
    aviso(nome, `só ${dados.perguntas.length} perguntas — a partida fica curta`);
  }

  return dados;
}

async function principal() {
  const arquivos = (await readdir(PASTA))
    .filter((f) => f.endsWith('.json') && f !== 'index.json' && !f.startsWith('_'));

  if (!arquivos.length) { console.log('Nenhum pack para conferir.'); return; }

  const packs = new Map();
  for (const f of arquivos) {
    const d = await conferirArquivo(f);
    if (d) packs.set(f, d);
  }

  /* Todo pack precisa estar no índice, senão não aparece no menu. */
  let indice;
  try {
    indice = JSON.parse(await readFile(join(PASTA, 'index.json'), 'utf8'));
  } catch (e) {
    erro('index.json', `não consegui ler — ${e.message}`);
    indice = { packs: [] };
  }

  const listados = new Set((indice.packs || []).map((p) => p.arquivo));
  for (const f of packs.keys()) {
    if (!listados.has(f)) {
      erro('index.json', `"${f}" existe mas não está listado — acrescente uma entrada`);
    }
  }
  for (const f of listados) {
    if (!packs.has(f)) erro('index.json', `lista "${f}", que não existe na pasta`);
  }

  console.log(`Conferidos ${packs.size} pack(s), ` +
    `${[...packs.values()].reduce((s, d) => s + d.perguntas.length, 0)} perguntas.\n`);

  if (avisos.length) {
    console.log('Avisos (não impedem o envio):');
    avisos.forEach((a) => console.log('  · ' + a));
    console.log('');
  }

  if (problemas.length) {
    console.error('Problemas que precisam de correção:');
    problemas.forEach((p) => console.error('  ✗ ' + p));
    process.exit(1);
  }

  console.log('Tudo certo.');
}

principal().catch((e) => { console.error('Falha ao conferir:', e); process.exit(1); });
