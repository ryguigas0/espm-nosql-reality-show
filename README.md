# Aplicação de Reality Show - ESPM NoSQL

Este projeto é uma aplicação web para gerenciar um reality show, construída com Node.js, Express e MongoDB. Ele fornece uma API RESTful para gerenciar programas, participantes e votação, juntamente com uma interface web simples para votar e visualizar os resultados.

## Tecnologias Principais

- **Backend:** Node.js, Express.js
- **Banco de Dados:** MongoDB Community Server
- **Containerização:** Docker, Docker Compose
- **GUI para o Banco de Dados:** Mongo Express
- **Frontend:** HTML, CSS, JavaScript
- **Gráficos:** D3.js

## Como Executar o Projeto

### Pré-requisitos

- Docker e Docker Compose
- Node.js e npm

### 1. Clone o Repositório

```bash
git clone https://github.com/ryguigas0/espm-nosql-reality-show.git
cd espm-nosql-reality-show
```

### 2. Configure as Variáveis de Ambiente

Copie o arquivo de ambiente de exemplo:

```bash
cp .env.example .env
```

Os valores padrão no arquivo `.env` são configurados para funcionar com o Docker Compose. Nenhuma alteração é necessária, a menos que você tenha conflitos de porta.

### 3. Inicie o Ambiente do Banco de Dados

Execute o seguinte comando para iniciar o banco de dados MongoDB e a interface gráfica Mongo Express em segundo plano:

```bash
docker-compose up -d
```

- O MongoDB estará acessível na porta `27017`.
- O Mongo Express estará acessível em `http://localhost:8081` (usuário: `user`, senha: `password`).

### 4. Popule o Banco de Dados

Execute o script `seed` para popular o banco de dados com os dados iniciais (reality shows, participantes e prêmios):

```bash
node seed/seed.js
```

### 5. Inicie o Servidor da Aplicação

Execute o seguinte comando para iniciar o servidor Node.js:

```bash
node src/server.js
```

O servidor será iniciado em `http://localhost:3000`.

### 6. Acesse a Aplicação

Abra seu navegador e navegue para `http://localhost:3000`. Você verá a página principal com links para:

- **Votar em um Participante:** Uma página para registrar votos em participantes de diferentes reality shows.
- **Ver Resultados da Votação:** Uma página para visualizar a contagem de votos atual em um gráfico de barras.

## Como Testar as Rotas do Backend

Você pode testar os endpoints da API usando qualquer cliente de API como Insomnia, Postman ou `curl`.

Uma coleção do Insomnia é fornecida no arquivo `insomnia_collection.json`. Você pode importá-la diretamente no Insomnia.

### Configuração do Ambiente

- **URL Base:** `http://localhost:3000/api`

### Endpoints Disponíveis

#### `GET /premios`
Retorna uma lista de todos os reality shows, incluindo seus participantes e os prêmios que eles ganharam.

#### `GET /idade/:nome_reality`
Retorna o participante mais novo e o mais velho de um determinado reality show.
- **Exemplo:** `GET /api/idade/Big%20Brother%20Brasil`

#### `GET /maior/:valor`
Retorna os reality shows e emissoras onde um prêmio foi concedido com um valor maior ou igual a `:valor`.
- **Exemplo:** `GET /api/maior/50000`

#### `GET /total`
Retorna o número total de prêmios distribuídos por cada reality show.

#### `GET /audiencia`
Retorna a soma dos pontos de audiência de cada emissora.

#### `GET /votos/:reality_id`
Retorna a contagem de votos atual para todos os participantes de um reality show específico.
- **Nota:** Você deve substituir `:reality_id` por um `_id` real da coleção `reality_shows`.

#### `POST /votar/:reality_id/:participante_id`
Incrementa a contagem de votos de um participante específico.
- **Nota:** Você deve substituir `:reality_id` e `:participante_id` por `_id`s reais.
