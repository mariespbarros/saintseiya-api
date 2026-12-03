# Saint Seiya API

API e galeria em pixel art dos **Cavaleiros do Zodíaco**, no estilo da PokéAPI: você chama pelo nome ou pelo número e recebe os dados do cavaleiro e a imagem dele.

> Projeto de fã, sem fins lucrativos. Veja os [créditos](#créditos).

---

## Estrutura de pastas

```
saintseiya-api/
├── server.js              # o servidor: rotas da API, imagens e site
├── package.json           # nome do projeto, comandos e dependências
├── .gitignore             # deixa a node_modules fora do GitHub
├── README.md              # este arquivo
├── data/
│   └── personagens.json   # os dados dos cavaleiros (o "banco de dados")
├── images/
│   └── shaka.png ...      # uma imagem por cavaleiro: <nome>.png
└── public/                # o site (front-end)
    ├── index.html         # estrutura da página
    ├── css/
    │   └── style.css      # visual pixel art
    └── js/
        └── app.js         # busca, filtros e galeria (consome a API)
```

---

## Como rodar localmente

Você precisa do **Node.js 18 ou mais novo** ([nodejs.org](https://nodejs.org), versão LTS).

```bash
# 1. Entre na pasta do projeto
cd saintseiya-api

# 2. Instale as dependências (cria a pasta node_modules)
npm install

# 3. Ligue o servidor
npm start
```

Abra **http://localhost:3000** no navegador.

Para parar o servidor, use **Ctrl+C** no terminal. Enquanto estiver editando o código, use `npm run dev`: o servidor reinicia sozinho a cada alteração.

---

## Rotas

| Método | Rota | O que devolve |
|---|---|---|
| GET | `/api` | lista das rotas disponíveis |
| GET | `/api/personagens` | todos os personagens |
| GET | `/api/personagens?categoria=ouro` | só uma categoria (`bronze`, `prata` ou `ouro`) |
| GET | `/api/personagens?busca=virgem` | busca no nome, signo, casa e golpe |
| GET | `/api/personagens/:idOuNome` | um personagem, pelo número ou pelo nome |
| GET | `/imagem/:idOuNome` | **o arquivo da imagem** (PNG) |

O nome aceita maiúsculas, acentos e espaços: `Shaka`, `shaka`, `Máscara da Morte` e `mascara-da-morte` funcionam.

### Exemplos

**Um personagem**

```
GET /api/personagens/shaka
```

```json
{
  "id": 6,
  "nome": "shaka",
  "nomeCompleto": "Shaka de Virgem",
  "categoria": "ouro",
  "signo": "Virgem",
  "casa": "6ª Casa",
  "golpe": "Tesouro do Céu",
  "imagem": "http://localhost:3000/imagem/shaka"
}
```

**Lista filtrada**

```
GET /api/personagens?categoria=ouro&busca=escorpiao
```

```json
{
  "total": 1,
  "resultados": [
    { "id": 8, "nome": "milo", "nomeCompleto": "Milo de Escorpião", "...": "..." }
  ]
}
```

### As duas formas de usar a imagem

**1. URL no JSON**: para quem consome os dados.

```js
const resposta = await fetch("http://localhost:3000/api/personagens/shaka");
const shaka = await resposta.json();
document.querySelector("img").src = shaka.imagem;
```

**2. Rota `/imagem`**: para quem só quer a imagem, sem JavaScript.

```html
<img src="http://localhost:3000/imagem/shaka" alt="Shaka de Virgem">
<img src="http://localhost:3000/imagem/6" alt="Shaka de Virgem">
```

### Erros

Os erros vêm sempre neste formato:

```json
{ "erro": "Personagem \"seiya\" não encontrado.", "status": 404 }
```

| Status | Quando |
|---|---|
| 400 | categoria inválida em `?categoria=` |
| 404 | personagem não existe, imagem não existe ou rota não existe |
| 500 | erro inesperado no servidor |

### CORS

A API envia `Access-Control-Allow-Origin: *`, então qualquer site pode consumi-la com `fetch`.

---

## Como adicionar um personagem

1. Coloque a imagem em `images/`, com o nome em minúsculas, sem acento e com hífens. Exemplo: `images/seiya.png`.
2. Adicione o personagem em `data/personagens.json`, com o mesmo `nome` do arquivo:

```json
{ "id": 13, "nome": "seiya", "nomeCompleto": "Seiya de Pégaso", "categoria": "bronze", "signo": "—", "casa": "—", "golpe": "Meteoro de Pégaso" }
```

3. Reinicie o servidor. O filtro **Bronze** do site passa a mostrar o novo cavaleiro.

Se o personagem estiver no JSON mas a imagem não existir, a rota `/imagem` devolve 404.

---

## Publicar na internet (Render)

1. Suba o projeto para o GitHub, sem a pasta `node_modules`.
2. No [render.com](https://render.com), crie um **Web Service** ligado ao repositório.
3. Use **Build Command** `npm install` e **Start Command** `npm start`.

Os links de imagem no JSON passam a usar o endereço público automaticamente.

---

## Créditos

**Saint Seiya (Os Cavaleiros do Zodíaco)** foi criado por **Masami Kurumada**. Os direitos da obra e dos personagens pertencem à **Shueisha** e à **Toei Animation**.

Este é um **projeto de fã, sem fins lucrativos**, e não tem nenhuma ligação oficial com Masami Kurumada, a Shueisha, a Toei Animation ou outros detentores dos direitos.
