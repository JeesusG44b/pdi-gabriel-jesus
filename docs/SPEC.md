# Especificação: site do PDI do Gabriel Jesus

Versão 1.0 · 15/10/2026 · fonte das decisões: sessão de grilling de 15/10/2026

## 1. Objetivo

Publicar o PDI do Gabriel como site público, editável só por ele, que mostra:

- a trajetória SE Pleno → SE Sênior → Solutions Architect (sem gestão);
- 5 trilhas de estudo com bloco semanal fixo;
- as disciplinas da graduação (Engenharia da Computação, UNOPAR) mapeadas nas trilhas, com domínio e fase;
- metas por ciclo trimestral (Ciclo 1 = out a dez/2026, com os projetos P1 a P5 em versão pública);
- certificações AWS (CLF-C02 em jan/2027, SAA-C03 no 2º semestre de 2027).

Referência visual e de navegação: o site de referência do template (pdi-template), que é a instância publicada do template.

## 2. Decisões fechadas

| Tema | Decisão |
|---|---|
| Base | Fork de `pdi-template` (autor e origem no README) |
| Hospedagem | Cloudflare Workers + D1, subdomínio `*.workers.dev`, domínio próprio depois |
| Repositório | GitHub pessoal do Gabriel, público |
| Idioma | PT-BR. Versão EN fica para o Ciclo 2 (não construir i18n agora) |
| Visual | Tricolor azul, vermelho e branco. Fjalla One nos títulos, IBM Plex Sans no corpo, IBM Plex Mono em números |
| Régua de progresso | Domínio por item: `domino`, `estudando`, `preciso-estudar` |
| Card de disciplina | Completo: trilha, ementa curta, onde aparece no trabalho, 1 recurso, 1 entregável, domínio, tag de fase |
| Remover disciplina | Arquivar com motivo. Some do público, fica no admin, pode ser restaurada |
| Disciplinas fora das trilhas | Cadastradas já arquivadas, com motivo |
| Dependência acadêmica | Visível só no admin |
| Contadores do Sobre | Dias até o fim do ciclo atual + tempo até a formatura |
| Seções | Sobre, Objetivo, Metas, Roadmap, Contribuições, Soft Skills, Eventos |
| Negócio e Comunicação | Não são trilhas. Aparecem como Soft Skills |

## 3. Rotas e seções

| Rota | Conteúdo | Mudança sobre o template |
|---|---|---|
| `/` Sobre | Hero (nome, cargo, stack, bio, GitHub, LinkedIn), card lateral (empresa, área, curso, ciclo atual com datas, 2 contadores, última atualização), grade semanal das 5 trilhas, Eventos | Troca `InternshipTimer` por `CycleCountdown` + `GraduationCountdown`; adiciona `WeeklyGrid` |
| `/objetivo-carreira` | 3 etapas de carreira + metas em andamento | Só conteúdo |
| `/metas` | Metas filtráveis por ciclo (abas: Ciclo atual, Próximo, Todas) e por status; contadores total, em progresso, concluídas | Filtro por ciclo; categoria vira trilha |
| `/roadmap` | Resumo (quantos itens em cada domínio, somando tecnologias e disciplinas ativas). Um bloco por trilha: nome, dia e horas, chips de tecnologias, cards de disciplinas. Filtros: trilha e fase. Admin: botão "Arquivadas (n)" | Principal mudança: disciplinas dentro das trilhas |
| `/contribuicoes` | Cards de contribuição | Categorias novas |
| `/soft-skills` | "Já pratico" e "Em desenvolvimento" | Só conteúdo |
| `/admin/login` | Login por senha | Sem mudança |

Ordem do menu: Sobre, Objetivo, Metas, Roadmap, Contribuições, Soft Skills.

## 4. Modelo de dados

### 4.1 Migration `0005_pdi_gabriel.sql`

```sql
CREATE TABLE trilhas (
  id TEXT PRIMARY KEY,                 -- cloud | dados | automacao | ia | ingles
  nome TEXT NOT NULL,
  icon TEXT NOT NULL,                  -- nome de ícone lucide
  dia_semana TEXT NOT NULL,            -- segunda..sexta
  horas_semana REAL NOT NULL,
  foco TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE ciclos (
  id TEXT PRIMARY KEY,                 -- ciclo-1, ciclo-2
  nome TEXT NOT NULL,
  inicio TEXT NOT NULL,                -- YYYY-MM-DD
  fim TEXT NOT NULL,                   -- YYYY-MM-DD
  foco TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('planejado','atual','concluido')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE disciplinas (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  semestre INTEGER NOT NULL CHECK (semestre BETWEEN 1 AND 10),
  fase TEXT NOT NULL CHECK (fase IN ('cursada','cursando','futura')),
  trilha_id TEXT REFERENCES trilhas(id),   -- NULL quando arquivada sem trilha
  ementa_resumo TEXT NOT NULL DEFAULT '',
  ementa_fonte TEXT NOT NULL DEFAULT 'generica', -- generica | plano-de-ensino
  aplicacao_trabalho TEXT NOT NULL DEFAULT '',
  recurso_titulo TEXT NOT NULL DEFAULT '',
  recurso_url TEXT,
  entregavel TEXT NOT NULL DEFAULT '',
  dominio TEXT NOT NULL CHECK (dominio IN ('domino','estudando','preciso-estudar')),
  arquivada INTEGER NOT NULL DEFAULT 0 CHECK (arquivada IN (0,1)),
  motivo_arquivamento TEXT,
  visibilidade TEXT NOT NULL DEFAULT 'publica' CHECK (visibilidade IN ('publica','admin')),
  nota_admin TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (arquivada = 0 OR (motivo_arquivamento IS NOT NULL AND length(trim(motivo_arquivamento)) >= 3))
);

CREATE INDEX idx_disciplinas_publico ON disciplinas (arquivada, visibilidade, trilha_id);

ALTER TABLE goals ADD COLUMN ciclo_id TEXT;
ALTER TABLE goals ADD COLUMN trilha_id TEXT;
ALTER TABLE goals ADD COLUMN visibilidade TEXT NOT NULL DEFAULT 'publica';
```

`roadmap_areas` continua como está. Convenção: `roadmap_areas.id` = `trilhas.id`, mais uma área `certificacoes`.

Este DDL foi testado em SQLite 3 sobre as migrations 0001 e 0003 do template, com as 24 disciplinas dos seeds e o CHECK de motivo rejeitando arquivamento sem motivo. Não confirmei no D1 em si. O agente `schema-api` aplica a migration no D1 local antes de seguir.

### 4.2 Seeds

`seeds/*.json` é a fonte de verdade do conteúdo inicial. O agente `seed-builder` gera `migrations/0006_seed_gabriel.sql` a partir deles e esvazia o conteúdo da autora em `0002_seed.sql` e `0004_seed_events_career.sql` (mantém os arquivos, troca os INSERTs por um comentário). Campos que começam com `_` nos JSON são notas para humanos e não vão para o banco.

| Arquivo | Tabela |
|---|---|
| `profile.json` | `src/data/profile.ts` (não é tabela) |
| `trilhas.json` | `trilhas` |
| `ciclos.json` | `ciclos` |
| `disciplinas.json` | `disciplinas` |
| `roadmap.json` | `roadmap_areas` |
| `metas.json` | `goals` |
| `carreira.json` | `career_steps`, `career_goals` |
| `contribuicoes.json` | `contributions` |
| `soft-skills.json` | `soft_skills` |
| `eventos.json` | `events` (vazio no início) |

## 5. Server functions

Padrão do template: `createServerFn`, zod em `inputValidator`, `adminMiddleware` em mutation.

1. Exportar de `src/api/auth.ts` um `isAdminRequest(): Promise<boolean>` que reutiliza `verifySession`. Leituras usam isso para decidir o filtro.
2. `src/api/disciplinas.ts`
   - `listDisciplinas()`: visitante recebe só `arquivada = 0 AND visibilidade = 'publica'`, e o objeto devolvido não contém `nota_admin` nem `motivo_arquivamento`. Admin recebe tudo.
   - `upsertDisciplina(data)`: admin. Zod com `refine`: se `arquivada` for true, `motivo_arquivamento` precisa ter 3 ou mais caracteres.
   - `arquivarDisciplina({ id, motivo })` e `restaurarDisciplina({ id })`: admin.
3. `src/api/trilhas.ts` e `src/api/ciclos.ts`: list público, upsert e delete admin.
4. `src/api/goals.ts`: aceitar `ciclo_id`, `trilha_id`, `visibilidade`; mesmo filtro de visibilidade do item 2.
5. Testes obrigatórios (`*.test.ts`, no estilo dos testes existentes):
   - lista pública não traz disciplina arquivada nem `visibilidade = 'admin'`;
   - lista pública não traz `nota_admin` nem `motivo_arquivamento`;
   - arquivar sem motivo é rejeitado;
   - mutation sem sessão é rejeitada.

## 6. Interface

### 6.1 Tokens de design

Substituir os tokens do `:root` e do `.dark` em `src/styles.css`. Manter os nomes que o template já usa (`--primary`, `--accent`, `--success`...) para não quebrar componentes, mudando só os valores.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--background` | `#F6F8FC` | `#0A1220` | Fundo da página |
| `--card` | `#FFFFFF` | `#111C2E` | Cards |
| `--foreground` | `#0D1B2E` | `#E8EEF7` | Texto |
| `--muted-foreground` | `#4A5A70` | `#9AA9BF` | Texto secundário |
| `--border` | `#D9E1EC` | `#22314A` | Bordas |
| `--primary` (azul) | `#0B3D91` | `#5B8DEF` | Botões, links, nav ativo |
| `--primary-deep` | `#072A66` | `#8FB3FF` | Números dos contadores |
| `--accent` (vermelho) | `#C8102E` | `#FF5A6E` | Destaques, CTA secundário |
| `--success` (domino) | `#1B7F4A` | `#4CC38A` | Domínio "domino" |
| `--warning` (estudando) | `#9A6700` | `#E3B341` | Domínio "estudando" |
| `--destructive` (preciso estudar) | `#C8102E` | `#FF5A6E` | Domínio "preciso-estudar" |
| `--gradient-primary` | `linear-gradient(135deg, #0B3D91 0%, #3A5FB0 50%, #C8102E 100%)` | igual com as cores escuras | Nome no hero e botões principais |

O template usa `oklch`; pode converter os hex acima para `oklch` se preferir, desde que o valor visual seja o mesmo.

Faixa tricolor: barra de 4 px no topo do `Navbar` com três faixas iguais (azul, branco, vermelho). No modo escuro, a faixa branca vira `#E8EEF7`.

Domínio no chip e no card: cor de fundo suave + texto na cor forte + ícone (check, livro, alerta). A cor nunca é o único sinal: o rótulo aparece escrito ("Domino", "Estudando", "Preciso estudar").

Contraste mínimo WCAG AA (4,5:1 para texto normal) em todas as combinações acima. O `qa-verifier` confere.

### 6.2 Tipografia

- Títulos (`h1` a `h3`, nome no hero, títulos de seção): Fjalla One.
- Corpo, labels, botões: IBM Plex Sans 400/500/600.
- Contadores, datas, horas, porcentagens: IBM Plex Mono 500, `font-variant-numeric: tabular-nums`.
- Carregar via Google Fonts com `display=swap`.

### 6.3 Componentes novos ou alterados

| Componente | Comportamento |
|---|---|
| `CycleCountdown` | Lê o ciclo com `status = 'atual'`. Mostra nome do ciclo, datas e "faltam N dias". Atualiza a cada 60 s, como o timer atual |
| `GraduationCountdown` | Lê `profile.graduationDate`. Mostra meses e dias até a formatura. Se `profile.graduationDateConfirmed` for false, mostra "data prevista" abaixo |
| `WeeklyGrid` | 5 colunas (seg a sex) com trilha, horas e foco. Em tela < 640 px vira lista |
| `TrilhaBlock` | Cabeçalho da trilha + chips de tecnologia + grade de `DisciplinaCard` |
| `DisciplinaCard` | Nome, semestre, tag de fase, chip de domínio, ementa curta, "No trabalho:", "Recurso:" (link se houver URL), "Entregável:". Lápis de edição só para admin |
| `DisciplinaModal` | Edita todos os campos. Checkbox "Arquivar" abre campo de motivo obrigatório |
| `ArquivadasDrawer` | Admin. Lista arquivadas e `visibilidade = 'admin'`, com motivo e botão "Restaurar" |
| `GoalCard` | Mostra a trilha e o ciclo como tags |

### 6.4 Layout

- Largura máxima de conteúdo 1152 px (`max-w-6xl`, como hoje), gutter de 16 px no mobile.
- Sem scroll horizontal em 375 px.
- Modo escuro: manter o toggle do template.

## 7. Limpeza do template

- Remover `public/images/*` da autora. Foto de perfil nova: `public/images/profile.jpg` (o Gabriel fornece; até lá, avatar com iniciais "GJ").
- Trocar `head` de todas as rotas: título no formato "Sobre · PDI Gabriel Jesus", descrição própria.
- README novo com: o que é, stack, como rodar, como fazer deploy, crédito ao template original com link.
- Template não tem LICENSE. Antes de tornar o repositório público, o Gabriel decide como tratar (ver `prompts/KICKOFF.md`, Fase 5).

## 8. Critérios de aceite

- [ ] `npm ci` sem `--legacy-peer-deps` termina com exit 0
- [ ] `npm run build` termina com exit 0
- [ ] `npm test` passa, incluindo os 4 testes novos da seção 5
- [ ] `npm run dev` sobe com D1 local migrado e mostra o conteúdo dos seeds
- [ ] Visitante não autenticado: nenhuma disciplina arquivada ou de admin no HTML nem na resposta das server functions (conferir no DevTools, aba Network)
- [ ] Admin consegue arquivar com motivo, ver em "Arquivadas" e restaurar
- [ ] Nenhuma ocorrência de texto, imagem ou nome da autora do template (`grep -ri "julia\|krisnarane\|itaú" src public migrations` vazio, exceto o crédito no README)
- [ ] Nenhuma ocorrência de `#FF009B`, `#192D37` ou nomes internos da empresa listados no `CLAUDE.md`
- [ ] Contraste AA nos pares de cor da seção 6.1, nos dois temas
- [ ] Layout sem scroll horizontal em 375 px e correto em 1440 px
- [ ] `.dev.vars`, `.env` e `.wrangler/` no `.gitignore` e fora do histórico do git

## 9. Modo Castelo

Decidido em sessão de brainstorm em 24/11/2026. Nada desta seção está implementado. É uma feature posterior às seções 1 a 8 e não altera nenhuma delas.

### 9.1 Objetivo

Uma segunda forma de percorrer o mesmo PDI: o visitante controla um personagem em um castelo gótico de exploração lateral, em pixel art 16-bit. O castelo começa em ruínas e se restaura conforme as metas e os domínios avançam, de modo que o estado do castelo é o estado do PDI. Personagem, arte, mapa e nomes são originais ou de licença aberta. Nenhum jogo existente é recriado.

### 9.2 Decisões fechadas

| Tema | Decisão |
|---|---|
| Lugar | Rota `/castelo` neste repositório. Item "Castelo" no menu do cabeçalho. A home e as demais rotas não mudam |
| Visibilidade | Pública, como o resto do site. Valem todas as regras de conteúdo do `CLAUDE.md` |
| Dados | As server functions de leitura já existentes em `src/api/`. Nenhuma consulta própria, nenhuma tabela nova, nenhuma migration |
| Escrita | O visitante só lê. O admin troca o status de uma meta pelo painel (regra 14 da seção 9.4) |
| Mecânica | Exploração leve: andar, pular, atravessar portas, interagir. Sem combate, sem vida, sem morte, sem save |
| Dispositivo | Desktop primeiro (teclado). No toque, botões na tela: esquerda, direita, pular, interagir |
| Modo tradicional | As rotas atuais. Dentro do castelo, um botão "Ver como página" leva à rota equivalente ao lugar onde o personagem está |
| Engine | Phaser 4 (fixado em 4.2.1), carregado só no navegador e só na rota `/castelo` (import dinâmico). Salas em JSON do Tiled, em `public/castelo/mapas/`. Enquanto forem simples, são geradas por `scripts/castelo/gerar-mapas.mjs`; os arquivos abrem no editor Tiled |
| Arte | Tilesets e sprites de licença aberta (CC0 ou equivalente), com a origem e a licença de cada pack em `public/castelo/CREDITOS.md` |
| Paleta | Base escura de pedra e noite. As cores tricolores da seção 6.1 aparecem só no que está restaurado: vitrais, estandartes, tochas |
| Avatar | O Gabriel em pixel art: o personagem do Church Pack redesenhado por `scripts/castelo/gerar-arte.py` (cabelo curto, barba, camiseta preta, jeans, tênis). Animações: andando, pulando, caindo; parado usa um quadro da caminhada |
| Painéis | HTML por cima do canvas, com Fjalla One e IBM Plex Sans. O "pergaminho" é um painel lateral (`Sheet`) de 448 px, tela cheia no celular. Texto selecionável e links reais |
| Áudio | Zumbido ambiente e efeitos (passo, pulo, porta, pergaminho) sintetizados com Web Audio, sem arquivo de áudio. Desligados por padrão, com o botão "Ligar som". Nada toca sem ação do visitante |

Dependência nova autorizada por esta seção: `phaser`. Confirmado na documentação oficial em 24/11/2026: a versão estável é a 4.2.1 (a decisão original dizia Phaser 3; a API usada aqui é a mesma), e o import dinâmico fica dentro de `createClientOnlyFn` do TanStack Start, que remove o corpo da função do bundle do servidor.

### 9.3 Mapeamento do PDI para o castelo

| Lugar | Conteúdo | Fonte |
|---|---|---|
| Salão central | Sobre, rotina semanal e ciclo atual no altar. Cinco portas, uma por trilha. Ao fundo, a galeria geral: metas sem trilha e tecnologias de áreas do roadmap que não são trilha (ex.: Certificações) | `src/data/profile.ts`, `listTrilhas`, `listCiclos` |
| Ala (uma por trilha) | Metas, tecnologias e disciplinas da trilha | `listGoals`, `listRoadmap`, `listDisciplinas` |
| Torre | Objetivo de carreira. Três degraus, um por etapa, cada um 48 px acima do anterior; uma estátua por etapa. Etapas antes da atual: restauradas; a atual: em obra, com as metas de carreira no painel; as seguintes: em ruína | `listCareer` |
| Capela | Soft skills, um estandarte cada: inteiro para "já pratico", remendado para "em desenvolvimento" | `listSoftSkills` |
| Sala de troféus | Contribuições, uma peça cada, no estado do seu status (Planejado, Em andamento, Concluído) | `listContributions` |

Objetos dentro de uma ala:

| Dado | Objeto | Estados |
|---|---|---|
| Meta | Peça central restaurável (vitral, gárgula, coluna, altar) | Planejado: escura, com entulho. Em progresso: meia-luz, com andaime. Concluído: cor original, luz, flâmula tricolor, vitral em azul, branco e vermelho e chamas azuis |
| Tecnologia | Estandarte | preciso-estudar: rasgado e sem cor. estudando: remendado. domino: inteiro, com cor tricolor |
| Disciplina | Tomo em estante | cursada, cursando, futura, pela lombada. A estante é um alvo só: o painel lista todas as disciplinas da trilha |

A iluminação geral de cada ala é proporcional à fração de metas concluídas da trilha. Uma ala sem metas concluídas fica na penumbra, nunca ilegível.

Interagir com qualquer objeto abre o pergaminho com os mesmos campos que o card da rota tradicional mostra. Meta: título, descrição, trilha, ciclo, prazo, prioridade, status, progresso.

### 9.4 Regras

1. O castelo nunca recebe dado que a rota tradicional não receberia. Itens com `visibilidade = 'admin'` ou `arquivada = 1` não chegam ao cliente, porque a leitura passa pelas mesmas server functions.
2. O bundle do servidor (Worker) não inclui o Phaser nem os assets do jogo. Quem não abre `/castelo` não baixa a engine.
3. `/castelo` responde com HTML útil antes do jogo carregar: título, uma frase de explicação, os controles e o link "Ver como página". Sem JavaScript ou sem WebGL e canvas, esse HTML é o que fica.
4. O número de objetos de uma sala vem dos dados, não do mapa. O mapa do Tiled define posições (slots); meta, tecnologia ou disciplina nova ocupa o próximo slot livre sem redesenhar a sala. Slots esgotados: os itens excedentes aparecem só no pergaminho da sala, com aviso em console de desenvolvimento.
5. Com `prefers-reduced-motion`, sem tremor de câmera, sem piscar de tocha e sem transição animada entre salas.
6. O pergaminho é navegável por teclado, prende o foco enquanto aberto, fecha com Esc e devolve o controle ao jogo.
7. Texto de interface em PT-BR, sem travessão, como no resto do site.
8. O jogo só captura o teclado com o foco nele ou em lugar nenhum. Com o foco em um link, botão ou painel, Enter, espaço e setas valem para a página.
9. Sob o canvas há uma legenda em texto (`aria-live`) com o lugar atual e o objeto à frente, incluindo o status por escrito. Nada no castelo depende só de cor ou de imagem.
10. Um objeto em cima de uma plataforma só é acionado com o personagem naquele piso, não de baixo dele.
11. Tela de entrada: na primeira visita, uma camada sobre o jogo explica a ideia e os controles, com "Entrar no castelo" e "Entrar com som". A escolha fica em `localStorage`; sem armazenamento, a entrada volta a cada visita.
12. Mapa do castelo: abaixo do jogo, um botão por destino do salão (altar, alas, torre, capela, troféus, galeria) leva o personagem até a porta, sem andar o salão inteiro. O destino do lugar atual vem marcado. Cada porta tem uma placa com o nome da sala.
13. Convite na home: um cartão logo abaixo do hero leva a `/castelo`. É um link comum, com uma imagem estática do vitral; a home continua sem carregar o Phaser.
14. Troca de status pelo castelo: com a sessão de admin, o painel de uma meta mostra "Mudar status" com os três status. A troca é reversível, então acontece na hora, sem confirmação, e o painel oferece "Desfazer". A sala é redesenhada com o status novo, com o personagem no mesmo lugar. Para visitante o controle não existe, e a server function `setGoalStatus` passa pelo `adminMiddleware`.
15. Crônica do castelo: cada mudança de status de meta, pelo castelo ou pelo admin, grava uma linha em `goal_status_log` (migration `0008`) com título, status anterior, status novo e data. Meta nova só entra se já nasce fora de "Planejado". Uma mudança que desfaz a anterior em até 2 minutos apaga a linha, para o "Desfazer" não deixar um vai e volta. Visitante só recebe linhas de metas públicas, pela visibilidade copiada na linha e pela atual da meta. Um atril com livro, à esquerda do altar, abre a lista das 50 mais recentes.
16. Sala restaurada: ala com pelo menos uma meta e todas concluídas ganha bandeirolas tricolores junto ao teto, a legenda diz "sala restaurada" e a porta dela no salão brilha mais.
17. Transição entre salas: fade de 150 ms ao sair e ao entrar. Direta com `prefers-reduced-motion`. Não vale quando a sala só é redesenhada no lugar.

### 9.5 Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| C1 | Sala de teste: personagem provisório desenhado em código anda, pula e colide. Phaser carregando só em `/castelo`. Os packs de arte entram na C2 | Controles respondem no teclado e no toque; `npm run build` passa; home sem Phaser na aba Network |
| C2 | Salão central e ala Cloud AWS com dados reais: metas, estandartes e tomos nos três estados; pergaminho; "Ver como página". Arte do Gothicvania Church Pack (CC0), personagem do pack sem customização | Mudar o status de uma meta no admin muda o objeto na próxima visita |
| C3 | Avatar customizado, paleta tricolor nos restaurados, áudio com botão | Revisão visual do Gabriel |
| C4 | Demais alas (Dados e SQL, Automação e integrações, IA aplicada, Inglês profissional) e a galeria geral do salão | Toda meta pública do site tem um objeto no castelo, inclusive as sem trilha |
| C5 | Torre, capela e sala de troféus, com portas próprias no salão. Eventos entram no painel do altar | Todo conteúdo das rotas tradicionais tem lugar no castelo |

Fora de escopo, para decidir depois: editar status de meta pelo pergaminho quando logado como admin (reaproveitando as mutations que já passam por `adminMiddleware`), histórico de restaurações com data, combate, áreas trancadas por pré-requisito.

### 9.6 Critérios de aceite (C1 e C2)

- [ ] `npm run build` e `npm test` passam
- [ ] Home e demais rotas não requisitam Phaser nem assets de `/castelo` (aba Network)
- [ ] `/castelo` com JavaScript desligado mostra título, explicação e link para as rotas tradicionais
- [ ] Teclado: setas ou A/D movem, espaço pula, E ou Enter interage, Esc fecha o pergaminho
- [ ] Toque: os quatro botões funcionam em 375 px sem scroll da página
- [ ] As 3 metas da trilha Cloud AWS aparecem com o estado visual do seu status atual
- [ ] Visitante não autenticado: nenhuma disciplina arquivada ou de admin na resposta das server functions chamadas pelo castelo
- [ ] Pergaminho com foco preso, Esc para fechar e contraste AA
- [ ] `public/castelo/CREDITOS.md` lista cada pack usado, com autor, link e licença
- [ ] Nenhum nome, personagem, sprite, música ou mapa de jogo comercial existente

## 10. Segurança

Decidido em 01/12/2026, depois de uma revisão da autenticação do admin e dos cabeçalhos do site publicado.

### 10.1 Cabeçalhos

Toda resposta gerada pelo Worker sai com os cabeçalhos de `src/lib/security-headers.ts`, aplicados em `src/server.ts`, inclusive a página de erro. Os arquivos estáticos não passam pelo Worker: os deles ficam em `public/_headers`.

| Cabeçalho | Valor |
|---|---|
| `Content-Security-Policy` | Só origens que o site usa: o próprio site, Google Fonts, imagens `https:`, `data:` e `blob:`. `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`, só em HTTPS |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Câmera, microfone, localização, pagamento e USB desligados |
| `Cross-Origin-Opener-Policy` | `same-origin` |

Scripts: `script-src 'self' 'nonce-…'`, com um nonce novo a cada requisição. O nonce é gerado em `src/server.ts`, vai no contexto da requisição e chega ao router por `ssr.nonce` (`src/router.tsx`), que marca os scripts inline que gera; o script do tema em `__root.tsx` recebe o mesmo valor. Script inline sem o nonce não roda. Em desenvolvimento a política fica com `'unsafe-inline'`, porque o Vite injeta scripts inline próprios.

Limitação conhecida: `style-src` leva `'unsafe-inline'`, porque atributos `style` do React, do Phaser e do Radix não aceitam nonce.

Qualquer origem nova (fonte, imagem, script, API) precisa entrar na política, ou o navegador bloqueia.

### 10.2 Login do admin

- **Limite de tentativas:** 5 senhas erradas em 15 minutos bloqueiam novas tentativas daquele endereço até a janela passar (`src/api/loginLimit.ts`). Login certo zera a contagem.
- **Onde fica:** tabela `login_attempts` no D1 (migration `0007`). A chave é um HMAC do IP (`CF-Connecting-IP`) com o `SESSION_SECRET`; o endereço em si não é gravado. Linhas fora da janela são apagadas a cada nova falha.
- **Falha aberta:** se a consulta ao limite der erro (migration não aplicada, por exemplo), o login segue só com a senha e o erro vai para o log.
- **Senha:** no máximo 200 caracteres na entrada.
- **Sessão:** 7 dias. O token não pode ser revogado individualmente; trocar o `SESSION_SECRET` derruba todas as sessões.

### 10.3 Deploy

Antes de publicar uma versão com esta seção: aplicar a migration `0007` no D1 de produção (`wrangler d1 migrations apply pdi-gabriel-jesus --remote`). Sem ela o login funciona, mas sem limite de tentativas.

### 10.4 Dependências

`zod` está na versão 4 desde 08/12/2026, o que fechou o alerta GHSA-mrhx-c7xc-m3w5. As server functions usam `.validator()`, que substituiu o `.inputValidator()` obsoleto. `npm audit --omit=dev` não aponta vulnerabilidade.

### 10.5 Pendências

- Cloudflare Access na frente de `/admin`: não dá para fazer no domínio `workers.dev`. Pela documentação da Cloudflare (lida em 08/12/2026), ali o Access protege a URL inteira do Worker, o que fecharia o site público; proteger só um caminho exige um domínio próprio na conta. Fica para quando o site tiver domínio próprio.
- `@cloudflare/vite-plugin` 2.x: fica na 1.x por enquanto. Pelo changelog (lido em 09/12/2026), a 2.0 não lê mais o `wrangler.jsonc`: a configuração passa para um `cloudflare.config.ts`, migrada com `npx cf migrate`. Isso muda o deploy e o comando das migrations, então pede uma tarefa própria, com teste do deploy em um Worker de ensaio antes de tocar na produção.

### 10.6 Verificação automática

Desde 09/12/2026, `.github/workflows/ci.yml` roda em todo pull request e em todo push no `main`: `npm ci`, tipos, testes, build e `npm audit --omit=dev --audit-level=high`. O workflow só lê o repositório e não publica nada; o deploy continua manual.

## 11. Portfólio

Decidido em 08/12/2026, a partir de uma avaliação do site pelo teste dos 30 segundos: quem chega precisa saber quem é, o que faz, qual é o melhor trabalho e como falar.

- **Link do projeto:** cada contribuição pode ter um `link` (migration `0009`), só `https`. Aparece como "Ver projeto" no cartão de `/contribuicoes` e no painel do troféu no castelo. O campo fica no formulário do admin, com validação ao sair do campo.
- **Prévia de compartilhamento:** metadados Open Graph e `twitter:card` no layout raiz, com a imagem `public/images/og.png` (1200x630), gerada por `scripts/gerar-og.py`. A URL absoluta vem de `siteUrl`, em `src/data/profile.ts`; se o site mudar de domínio, é ali que se troca.
- **Contato:** a home termina com a seção "Contato", com "Falar comigo no LinkedIn" e "Ver meu GitHub". Nenhum e-mail é publicado.
- **Última atualização:** o rodapé e o hero mostram mês e ano da mudança de conteúdo mais recente (edição de meta, edição de disciplina ou mudança de status da crônica), lida do banco no layout raiz. `profile.lastUpdate` é só a reserva para banco vazio.
- **Eventos:** sem evento cadastrado, a seção some da home para visitantes. O admin continua vendo, para cadastrar o primeiro.
- **Estudo de caso do castelo:** a rota `/projetos/castelo` conta como o Modo Castelo foi feito (desafio, papel, decisões, números, segurança), com o vitral antes e depois. É HTML estático renderizado no servidor, sem carregar o jogo. Leva a ela: o convite da home e a página `/castelo`.
- **Chamada do hero:** o botão principal do hero é interno, "Ver meu trabalho", para `/contribuicoes`. GitHub e LinkedIn ficam como secundários.
- **Prévia própria do castelo:** `/castelo` e `/projetos/castelo` usam `public/images/og-castelo.png`, gerada pelo mesmo `scripts/gerar-og.py`.
- **Movimento reduzido no site:** com `prefers-reduced-motion: reduce`, `src/styles.css` zera animações e transições de todas as páginas e desliga o aumento no hover. O castelo já tratava isso dentro do jogo (9.4, regra 5).
