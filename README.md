# vaga-radar

> Monitor autônomo de vagas de desenvolvimento: encontra, filtra, ranqueia por IA, escreve a carta de apresentação e te avisa por e-mail e Telegram. Você só revisa e clica em "candidatar".
>
> Autonomous job-hunting agent for software roles — aggregates multiple boards, filters by your stack, scores fit with an LLM, drafts a tailored cover letter and pings you on e-mail/Telegram.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-22-339933?logo=nodedotjs&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/runs%20on-GitHub%20Actions-2088ff?logo=githubactions&logoColor=white)
![AI](https://img.shields.io/badge/AI-Gemini%20%7C%20Groq%20%7C%20Claude-ff6f00)

---

## Por que existe

Procurar emprego dev é repetitivo: abrir vários sites por dia, ler dezenas de vagas que não batem com o perfil e escrever carta na mão pra cada uma. O vaga-radar automatiza o funil até o ponto da decisão humana:

**coletar -> filtrar pela stack -> ranquear por fit (IA) -> escrever a carta -> notificar**

A última milha (revisar e enviar a candidatura) continua sendo sua, de propósito: é ToS-safe e tem taxa de resposta muito melhor do que spam automático.

## O que faz

- Agrega 8 fontes num formato só: GitHub Issues (repos de vagas BR), Gupy, RemoteOK, Programathor (RSS) e boards ATS públicos (Greenhouse, Lever, Ashby, Workable).
- Filtra pela sua stack e modalidade (descarta presencial, mobile e estágio/trainee) e ranqueia (pleno -> júnior -> resto; destaca quem cita salário).
- Triagem por IA: pontua o fit 0-100 de cada vaga com o seu perfil e remove duplicatas entre fontes.
- Carta de apresentação sob medida por vaga, em PT ou EN conforme o anúncio.
- Notifica por e-mail (digest) e Telegram (instantâneo).
- IA com camada gratuita: Google Gemini ou Groq por padrão (funciona sem gastar nada). Anthropic/Claude é opcional.
- Roda sozinho via GitHub Actions (cron) e lembra das vagas já vistas pra não repetir.

## Arquitetura

```
   GitHub | Gupy | RemoteOK         pipeline
   Programathor | Greenhouse   collect -> filter/rank -> triage(IA) -> cover letters
   Lever | Ashby | Workable  ---------------> dedup (seen) ---------------> e-mail
        (src/sources/)                                                     Telegram

   sources/registry.ts  ->  +1 linha = +1 fonte
   llm.ts               ->  provedor plugável: Gemini | Groq | Claude
```

Camadas com responsabilidade única, fáceis de estender:

```
src/
  index.ts        CLI (parse de args + dispatch)
  pipeline.ts     orquestracao: collect -> filter -> triage -> cartas -> notifica -> estado
  filter.ts       regras de stack/modalidade + ranking
  llm.ts          provedor de IA plugavel (Gemini, Groq, Anthropic)
  sources/
    registry.ts   lista de fontes (ponto de extensao)
    github.ts gupy.ts remoteok.ts programathor.ts
    greenhouse.ts lever.ts ashby.ts workable.ts
  triage.ts coverLetter.ts   IA
  email.ts telegram.ts        notificacao
  config.ts state.ts types.ts util.ts
```

## Decisões de engenharia

- Registry de fontes: adicionar um board novo é uma linha em `src/sources/registry.ts`; o pipeline não precisa saber quais fontes existem. Cada fonte roda em paralelo e uma que falha é isolada.
- Provedor de IA atrás de uma interface (`src/llm.ts`): trocar Gemini/Groq/Claude é mudar uma env var; a seleção é automática e prioriza a camada gratuita.
- Degradação graciosa: sem chave de IA pula triagem/cartas e ainda manda o digest; se a API cai, volta pro ranking heurístico.
- Mapeadores puros e testados: cada fonte expõe uma função pura `map*Job()` coberta por testes (`node:test`), parsing verificável sem rede.
- Sourcing responsável: só APIs/feeds públicos, read-only, com rate limit educado; sem scraping logado nem auto-submit.
- TypeScript estrito: `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`.

## Stack

TypeScript, Node 22, tsx, `node:test`, GitHub Actions, Nodemailer, IA (Gemini/Groq via REST, Anthropic SDK).

## Como rodar

```bash
npm install
cp .env.example .env     # preencha as variaveis (veja abaixo)
npm run preview          # gera e imprime cartas das melhores vagas (sem e-mail/estado)
npm run dry-run          # coleta + filtra, sem IA/e-mail/estado
npm start                # execucao real (triagem + cartas + e-mail/Telegram)
npm test                 # testes
npm run typecheck        # checagem de tipos
```

### CLI

```bash
npm run cli -- help                 # ajuda
npm run cli -- run [--dry]          # execucao completa (ou so coleta+filtro)
npm run cli -- preview --limit 3    # imprime cartas das 3 melhores (ignora estado)
npm run cli -- collect              # coleta de todas as fontes + contagem
npm run cli -- sources              # lista as fontes registradas
npm run cli -- notify:test          # testa o Telegram
```

## Configuração

### IA — pode ser de graça

A triagem e as cartas usam um provedor configurável. Não precisa pagar a API da Anthropic (que é separada do plano Max/Pro):

| Provedor | Custo | Chave |
|----------|-------|-------|
| Gemini (padrão) | grátis, sem cartão | https://aistudio.google.com/apikey |
| Groq | grátis | https://console.groq.com |
| Anthropic | pago | https://console.anthropic.com |

Com `LLM_PROVIDER` vazio a escolha é automática: prefere a camada grátis (Gemini -> Groq) e só usa Anthropic se for a única configurada. Sem nenhuma chave, o bot ainda manda o digest filtrado.

### E-mail (Gmail)

Use uma App Password (não a senha normal; exige verificação em 2 etapas): https://myaccount.google.com/apppasswords -> `GMAIL_USER` + `GMAIL_APP_PASSWORD`.

### Telegram (opcional)

Crie um bot no @BotFather, mande uma mensagem pra ele e pegue seu chat id em `https://api.telegram.org/bot<TOKEN>/getUpdates` -> `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`.

### Personalização (`src/config.ts`)

- `githubVagaRepos` — repos de vagas (formato `owner/repo`).
- `greenhouseCompanies` / `leverCompanies` / `ashbyCompanies` / `workableCompanies` — slugs de empresas ATS.
- `gupyTerms` — termos buscados no Gupy.
- `stackKeywords` / `excludeKeywords` — o que define vaga compatível e o que descartar.
- `profile` — seu resumo, usado nas cartas e na triagem.

## Produção (GitHub Actions)

1. Suba o repo no GitHub.
2. Settings -> Secrets and variables -> Actions: configure os secrets (`GEMINI_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, opcionalmente Telegram).
3. Aba Actions: habilite os workflows. O `job-monitor` roda no cron (15 min) ou via Run workflow.
4. O estado das vagas vistas fica em `data/seen.json`, commitado de volta pelo próprio Action.

## Roadmap

- [ ] Seed de empresas BR nos boards ATS.
- [ ] Rastreador de candidaturas + lembrete de follow-up.
- [ ] Currículo adaptado por vaga (palavras-chave ATS).
- [ ] Métricas: quais fontes/termos geram mais retorno.

---

Feito para acelerar a busca por vagas dev no Brasil (e remotas globais). A última milha — revisar e enviar — é sempre humana.
