// =====================================================================
//  SAINT SEIYA API · FRONT-END
//  Consome a própria API para montar a galeria, a busca e os filtros.
// =====================================================================


// ---------- CONFIGURAÇÃO ----------

// Caminho da API. Começa com "/" porque o site e a API estão no mesmo
// servidor. Se o site ficar em outro lugar, use o endereço completo,
// ex.: "https://saintseiya-api.onrender.com/api".
const API = "/api";

// Nomes bonitos das categorias para mostrar na tela.
const NOMES_CATEGORIA = { ouro: "Ouro", prata: "Prata", bronze: "Bronze" };

// Estado atual dos filtros. Toda busca usa estes valores.
const estado = {
  categoria: "", // "" = todas
  busca: "",
};


// ---------- ELEMENTOS DA PÁGINA ----------
// Pegamos uma vez só e guardamos, para não procurar toda hora.
const galeria = document.getElementById("galeria");
const status = document.getElementById("status");
const campoBusca = document.getElementById("campo-busca");
const botoesFiltro = document.querySelectorAll(".filtros .botao");
const janela = document.getElementById("detalhes");
const conteudoJanela = document.getElementById("detalhes-conteudo");


// ---------- FUNÇÕES DE APOIO ----------

// Cria um elemento HTML com classe e texto.
// Usar textContent (e não innerHTML) evita que um texto vindo da API
// seja interpretado como código.
function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// Mostra uma mensagem de status (ou erro) acima da galeria.
function mostrarStatus(mensagem, ehErro = false) {
  status.textContent = mensagem;
  status.classList.toggle("status--erro", ehErro);
}

// Busca JSON na API e trata erros num lugar só.
async function buscarJSON(caminho) {
  const resposta = await fetch(API + caminho);
  const dados = await resposta.json();

  // resposta.ok é false para status 4xx/5xx. A API manda { erro: "..." }.
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao falar com a API.");

  return dados;
}

// Espera o usuário parar de digitar antes de chamar a função.
// Assim não fazemos uma requisição a cada letra.
function debounce(funcao, espera = 300) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcao(...args), espera);
  };
}


// ---------- MONTAR UM CARD ----------
function criarCard(p) {
  // <button> deixa o card clicável e acessível pelo teclado (Tab + Enter).
  const card = criar("button", "card");
  card.type = "button";
  card.dataset.categoria = p.categoria; // vira data-categoria="ouro"
  card.setAttribute("aria-label", `Ver detalhes de ${p.nomeCompleto}`);

  const moldura = criar("div", "card__moldura");
  const img = criar("img", "card__imagem");
  img.src = p.imagem;          // a URL que veio no JSON
  img.alt = p.nomeCompleto;
  img.loading = "lazy";        // só carrega quando aparecer na tela
  moldura.append(img);

  const info = criar("div", "card__info");
  const numero = criar("span", "card__numero", `#${String(p.id).padStart(3, "0")}`);
  const nome = criar("h3", "card__nome", p.nomeCompleto);
  const etiqueta = criar("span", "etiqueta", NOMES_CATEGORIA[p.categoria] || p.categoria);
  const dados = criar("p", "card__dados", `${p.signo} · ${p.casa}`);

  info.append(numero, nome, etiqueta, dados);
  card.append(moldura, info);

  card.addEventListener("click", () => abrirDetalhes(p.nome));
  return card;
}


// ---------- GALERIA ----------
async function carregarGaleria() {
  // URLSearchParams monta a parte "?categoria=ouro&busca=..." da URL.
  const params = new URLSearchParams();
  if (estado.categoria) params.set("categoria", estado.categoria);
  if (estado.busca) params.set("busca", estado.busca);
  const query = params.toString() ? `?${params}` : "";

  mostrarStatus("Carregando cavaleiros...");
  galeria.setAttribute("aria-busy", "true");

  try {
    const dados = await buscarJSON(`/personagens${query}`);

    // replaceChildren apaga os cards antigos e coloca os novos.
    galeria.replaceChildren(...dados.resultados.map(criarCard));

    if (dados.total === 0) {
      const categoria = NOMES_CATEGORIA[estado.categoria];
      mostrarStatus(
        estado.busca
          ? `Nenhum cavaleiro encontrado para "${estado.busca}".`
          : `Nenhum cavaleiro de ${categoria} cadastrado ainda. Veja no README como adicionar.`
      );
    } else {
      mostrarStatus(`${dados.total} cavaleiro(s) encontrado(s).`);
    }
  } catch (e) {
    galeria.replaceChildren();
    mostrarStatus(e.message, true);
  } finally {
    galeria.removeAttribute("aria-busy");
  }
}

// Preenche os contadores dos botões: "Ouro (12)", "Prata (0)"...
async function carregarContadores() {
  try {
    const { resultados } = await buscarJSON("/personagens");
    botoesFiltro.forEach((botao) => {
      const cat = botao.dataset.categoria;
      const total = cat
        ? resultados.filter((p) => p.categoria === cat).length
        : resultados.length;
      botao.querySelector(".contador").textContent = `(${total})`;
    });
  } catch {
    // Se falhar, os botões só ficam sem contador. A galeria mostra o erro.
  }
}


// ---------- JANELA DE DETALHES ----------
async function abrirDetalhes(nome) {
  try {
    // Pede o personagem pela rota de um só: /api/personagens/:nome
    const p = await buscarJSON(`/personagens/${encodeURIComponent(nome)}`);
    const urlJSON = `${location.origin}${API}/personagens/${p.nome}`;

    janela.dataset.categoria = p.categoria;

    const corpo = criar("div", "detalhes__corpo");

    const img = criar("img", "detalhes__imagem");
    img.src = p.imagem;
    img.alt = p.nomeCompleto;

    const texto = criar("div");
    texto.append(
      criar("span", "card__numero", `#${String(p.id).padStart(3, "0")}`),
      criar("h2", "detalhes__nome", p.nomeCompleto)
    );

    // Lista de definições: <dt> é o rótulo, <dd> é o valor.
    const lista = criar("dl", "detalhes__dados");
    const campos = [
      ["Categoria", NOMES_CATEGORIA[p.categoria] || p.categoria],
      ["Signo", p.signo],
      ["Casa", p.casa],
      ["Golpe", p.golpe],
    ];
    for (const [rotulo, valor] of campos) {
      lista.append(criar("dt", "", rotulo), criar("dd", "", valor));
    }

    // As duas formas de usar a imagem pela API.
    const links = criar("p", "detalhes__links");
    const linkJSON = criar("a", "", urlJSON);
    linkJSON.href = urlJSON;
    linkJSON.target = "_blank";
    const linkImg = criar("a", "", p.imagem);
    linkImg.href = p.imagem;
    linkImg.target = "_blank";
    links.append("JSON: ", linkJSON, criar("br"), "Imagem: ", linkImg);

    texto.append(lista, links);
    corpo.append(img, texto);
    conteudoJanela.replaceChildren(corpo);

    // showModal abre o <dialog> por cima da página.
    janela.showModal();
  } catch (e) {
    mostrarStatus(e.message, true);
  }
}

// Fecha ao clicar no X ou fora da janela (no fundo escurecido).
janela.addEventListener("click", (evento) => {
  if (evento.target === janela || evento.target.hasAttribute("data-fechar")) {
    janela.close();
  }
});


// ---------- EVENTOS DOS CONTROLES ----------

// Busca: espera 300ms depois da última tecla e recarrega a galeria.
campoBusca.addEventListener(
  "input",
  debounce(() => {
    estado.busca = campoBusca.value.trim();
    carregarGaleria();
  })
);

// Filtros: marca o botão clicado como ativo e recarrega.
botoesFiltro.forEach((botao) => {
  botao.addEventListener("click", () => {
    botoesFiltro.forEach((b) => {
      b.classList.remove("botao--ativo");
      b.setAttribute("aria-pressed", "false");
    });
    botao.classList.add("botao--ativo");
    botao.setAttribute("aria-pressed", "true");

    estado.categoria = botao.dataset.categoria;
    carregarGaleria();
  });
});


// ---------- INÍCIO ----------
carregarContadores();
carregarGaleria();
