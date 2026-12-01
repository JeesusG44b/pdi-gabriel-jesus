# Créditos de arte e áudio do Castelo

Regra (SPEC 9.2): todo pack usado no castelo aparece aqui com autor, link e licença.

## Gothicvania Church Pack

- Autor: Luis Zuno (ansimuz)
- Link: https://ansimuz.itch.io/gothicvania-church-pack
- Licença: Creative Commons Zero (CC0), conforme o `public-license.pdf` que acompanha o pacote baixado em 24/11/2026.
- Arquivos em `public/castelo/arte/`:
  - `tileset.png`: cópia sem alteração de `Assets/ENVIRONMENT/tileset.png`.
  - `janela.png`, `coluna.png`, `altar.png`, `gargula.png`, `tocha-parede.png`: recortes de `Assets/ENVIRONMENT/backgrounds.png`, um painel por arquivo, com a cor de fundo chapada (`#272638`) trocada por transparência e as margens vazias aparadas.
  - `heroi-andando.png`, `heroi-pulando.png`, `heroi-caindo.png`: o personagem do pack (`Assets/SPRITES/player/`) redesenhado como o avatar do Gabriel por `scripts/castelo/gerar-arte.py`: cabelo curto, barba, camiseta preta, jeans e tênis no lugar do monge careca de manto vermelho. As folhas originais, sem alteração, ficam em `scripts/castelo/originais/`.
  - `janela-restaurado.png`, `coluna-restaurado.png`, `altar-restaurado.png`: as mesmas peças com o vidro em azul, branco e vermelho e as chamas em azul, geradas pelo mesmo script.
- Não usados: música, efeitos sonoros, inimigos, golpes e a pose parada do personagem (é uma pose de luta).

## Áudio

Nenhum arquivo de áudio. Passos, pulo, porta, pergaminho e o zumbido ambiente são sintetizados no navegador com Web Audio, em `src/castelo/som.ts`.

## Desenhado em código

Estandartes, estante de tomos, andaimes e marcadores são desenhados em `src/castelo/pixels.ts`, sem asset externo.
