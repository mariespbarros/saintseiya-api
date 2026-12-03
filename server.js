// =====================================================================
//  SAINT SEIYA API
//  API de fã com os Cavaleiros do Zodíaco, no estilo da PokéAPI.
//
//  Rotas:
//    GET /api                          -> lista as rotas disponíveis
//    GET /api/personagens              -> todos (aceita ?categoria= e ?busca=)
//    GET /api/personagens/:idOuNome    -> um personagem (ex.: 6 ou shaka)
//    GET /imagem/:idOuNome             -> o ARQUIVO da imagem (para <img src>)
//    GET /                             -> o site (pasta public)
// =====================================================================


// ---------------------------------------------------------------------
// 1. IMPORTAÇÕES
// ---------------------------------------------------------------------

// Express: biblioteca que facilita criar o servidor e as rotas.
const express = require("express");

// path: monta caminhos de pasta do jeito certo no Windows, Mac e Linux.
const path = require("path");

// fs (file system): permite checar se um arquivo existe no disco.
const fs = require("fs");

// Os dados dos personagens. O require lê o JSON e devolve um array.
const personagens = require("./data/personagens.json");


// ---------------------------------------------------------------------
// 2. CONFIGURAÇÃO
// ---------------------------------------------------------------------

const app = express();

// Porta: a hospedagem define process.env.PORT; no seu PC usamos 3000.
const PORTA = process.env.PORT || 3000;

// Pasta onde ficam as imagens (images/ ao lado deste arquivo).
const PASTA_IMAGENS = path.join(__dirname, "images");

// Categorias aceitas no filtro ?categoria=
const CATEGORIAS = ["bronze", "prata", "ouro"];

// Na hospedagem (ex.: Render) o pedido passa por um proxy antes de chegar
// aqui. Isto faz o Express enxergar o "https" original, para os links das
// imagens no JSON saírem com https.
app.set("trust proxy", true);


// ---------------------------------------------------------------------
// 3. MIDDLEWARES (rodam antes das rotas, em toda requisição)
// ---------------------------------------------------------------------

// CORS liberado: diz ao navegador que QUALQUER site pode consumir esta API.
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  // Antes de alguns pedidos, o navegador manda um OPTIONS perguntando
  // "posso?". Respondemos 204 (ok, sem conteúdo) e encerramos ali.
  if (req.method === "OPTIONS") return res.sendStatus(204);

  next(); // segue para a próxima etapa
});

// Entrega os arquivos do site (index.html, css/, js/) da pasta public.
app.use(express.static(path.join(__dirname, "public")));


// ---------------------------------------------------------------------
// 4. FUNÇÕES AUXILIARES
// ---------------------------------------------------------------------

// Deixa um texto num formato padrão para comparar:
// "Máscara da Morte" -> "mascara-da-morte"
function normalizar(texto) {
  return String(texto)
    .normalize("NFD")                 // separa a letra do acento (á -> a + ´)
    .replace(/[̀-ͯ]/g, "")  // apaga os acentos soltos
    .toLowerCase()                    // tudo minúsculo
    .trim()                           // tira espaços do começo e do fim
    .replace(/\s+/g, "-");            // troca espaços por hífen
}

// Encontra um personagem pelo id (número) ou pelo nome.
// Devolve o personagem ou undefined se não existir.
function encontrar(idOuNome) {
  // /^\d+$/ testa se o texto é só de dígitos (ex.: "6").
  if (/^\d+$/.test(idOuNome)) {
    return personagens.find((p) => p.id === Number(idOuNome));
  }
  const alvo = normalizar(idOuNome);
  return personagens.find((p) => p.nome === alvo);
}

// Caminho do arquivo de imagem de um personagem (images/<nome>.png).
function caminhoDaImagem(personagem) {
  return path.join(PASTA_IMAGENS, `${personagem.nome}.png`);
}

// Endereço base do servidor, ex.: http://localhost:3000
function urlBase(req) {
  return `${req.protocol}://${req.get("host")}`;
}

// Monta a resposta de um personagem: copia os dados e acrescenta
// o campo "imagem" com a URL da rota /imagem.
function formatar(personagem, req) {
  return {
    ...personagem,
    imagem: `${urlBase(req)}/imagem/${personagem.nome}`,
  };
}

// Resposta de erro padronizada: { erro, status }
function erro(res, status, mensagem) {
  return res.status(status).json({ erro: mensagem, status });
}


// ---------------------------------------------------------------------
// 5. ROTAS DA API
// ---------------------------------------------------------------------

// GET /api -> "índice" da API, mostrando o que dá para chamar.
app.get("/api", (req, res) => {
  const base = urlBase(req);
  res.json({
    nome: "Saint Seiya API (projeto de fã, sem fins lucrativos)",
    rotas: {
      personagens: `${base}/api/personagens`,
      filtrarPorCategoria: `${base}/api/personagens?categoria=ouro`,
      buscar: `${base}/api/personagens?busca=virgem`,
      umPersonagem: `${base}/api/personagens/shaka`,
      imagem: `${base}/imagem/shaka`,
    },
  });
});

// GET /api/personagens -> lista, com filtros opcionais.
//   ?categoria=ouro   -> só uma categoria (bronze, prata ou ouro)
//   ?busca=virgem     -> procura no nome, signo, casa e golpe
app.get("/api/personagens", (req, res) => {
  // req.query guarda o que vem depois do "?" na URL.
  const categoria = req.query.categoria ? normalizar(req.query.categoria) : "";
  const busca = req.query.busca ? normalizar(req.query.busca) : "";

  // Categoria inválida -> erro 400 ("pedido mal feito").
  if (categoria && !CATEGORIAS.includes(categoria)) {
    return erro(
      res,
      400,
      `Categoria "${req.query.categoria}" inválida. Use: ${CATEGORIAS.join(", ")}.`
    );
  }

  // .filter mantém só os itens em que a função devolve true.
  const resultados = personagens
    .filter((p) => !categoria || p.categoria === categoria)
    .filter((p) => {
      if (!busca) return true;
      // Junta os campos pesquisáveis num texto só e procura a busca nele.
      const texto = normalizar(
        [p.nomeCompleto, p.signo, p.casa, p.golpe].join(" ")
      );
      return texto.includes(busca);
    })
    .map((p) => formatar(p, req));

  res.json({ total: resultados.length, resultados });
});

// GET /api/personagens/:idOuNome -> um personagem.
app.get("/api/personagens/:idOuNome", (req, res) => {
  const personagem = encontrar(req.params.idOuNome);

  if (!personagem) {
    return erro(res, 404, `Personagem "${req.params.idOuNome}" não encontrado.`);
  }

  res.json(formatar(personagem, req));
});

// GET /imagem/:idOuNome -> devolve o ARQUIVO .png.
// Serve para usar direto: <img src="http://localhost:3000/imagem/shaka">
app.get("/imagem/:idOuNome", (req, res) => {
  const personagem = encontrar(req.params.idOuNome);

  if (!personagem) {
    return erro(res, 404, `Personagem "${req.params.idOuNome}" não encontrado.`);
  }

  const arquivo = caminhoDaImagem(personagem);

  // O personagem existe, mas a imagem dele ainda não foi adicionada.
  if (!fs.existsSync(arquivo)) {
    return erro(res, 404, `Imagem de "${personagem.nomeCompleto}" não encontrada.`);
  }

  // sendFile envia o arquivo e define o tipo (image/png) sozinho.
  // maxAge: o navegador pode guardar a imagem em cache por 1 dia.
  res.sendFile(arquivo, { maxAge: "1d" });
});


// ---------------------------------------------------------------------
// 6. ERROS GERAIS
// ---------------------------------------------------------------------

// Nenhuma rota respondeu -> 404.
// Fica DEPOIS de todas as rotas, para só pegar o que sobrou.
app.use((req, res) => {
  erro(res, 404, `Rota "${req.path}" não existe. Veja as rotas em /api.`);
});

// Erro inesperado no código -> 500. O Express reconhece este middleware
// como "tratador de erros" porque ele tem 4 parâmetros.
app.use((err, req, res, next) => {
  console.error(err);
  erro(res, 500, "Erro interno no servidor.");
});


// ---------------------------------------------------------------------
// 7. LIGAR O SERVIDOR
// ---------------------------------------------------------------------

app.listen(PORTA, () => {
  console.log(`Saint Seiya API rodando em http://localhost:${PORTA}`);
});
