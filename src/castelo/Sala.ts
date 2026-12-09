import Phaser from "phaser";
import type { CasteloOptions } from "./input";
import {
  abrePergaminho,
  distribuir,
  type Alvo,
  type EstadoEstandarte,
  type EstadoMeta,
  type EstandarteCastelo,
  type MetaCastelo,
} from "./model";
import { buildAndaime, buildEntulho, buildEstandarte } from "./pixels";

export const VIEW_W = 480;
export const VIEW_H = 270;

/** Cor chapada da parede: a mesma do fundo dos painéis do pack de arte. */
export const COR_PAREDE = 0x272638;

const SPEED = 110;
const JUMP_SPEED = 310; // com gravidade 760, alcança cerca de 63 px
const ALCANCE = 24; // distância horizontal para acionar um alvo

// Quadro de 82x60 nas folhas do personagem; o corpo ocupa o centro, com os pés na base.
const HEROI = { frameW: 82, frameH: 60, corpoW: 14, corpoH: 40, offsetX: 34, offsetY: 20 };

const QUADRO_PARADO = 1;

/** Duração do fade entre salas, em ms. */
const TRANSICAO_MS = 150;

// Peça usada para cada meta, em rodízio, com a altura do marcador "E".
// `restaurado` é a variante com as cores do site: vitral tricolor e chamas azuis (SPEC 9.2).
export interface Peca {
  key: string;
  restaurado: string;
  altura: number;
}

export const GARGULA: Peca = { key: "gargula", restaurado: "gargula", altura: 96 };

const PECAS: readonly Peca[] = [
  { key: "janela", restaurado: "janela-restaurado", altura: 150 },
  GARGULA,
  { key: "coluna", restaurado: "coluna-restaurado", altura: 150 },
  { key: "altar", restaurado: "altar-restaurado", altura: 124 },
];

// Quanto a peça escurece em cada estado (SPEC 9.3). Restaurada fica na cor original.
const TINTA: Record<EstadoMeta, number | null> = {
  ruina: 0x5a5a74,
  obra: 0xa9a9c4,
  restaurado: null,
};

type Keys = Record<"left" | "right" | "a" | "d" | "up" | "w" | "space" | "e" | "enter", Phaser.Input.Keyboard.Key>;

export interface Slot {
  x: number;
  y: number;
  ordem: number;
}

interface AlvoNaSala {
  x: number;
  /** Altura do marcador "E", em pixels acima do piso do alvo. */
  altura: number;
  /** y do piso onde o alvo está. O personagem só o aciona com os pés nesse piso. */
  piso: number;
  alvo: Alvo;
}

/** Carrega a arte e os mapas uma vez e abre o salão. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload() {
    this.load.setPath("/castelo/");
    this.load.image("tileset", "arte/tileset.png");
    for (const peca of [
      "janela",
      "coluna",
      "altar",
      "gargula",
      "tocha-parede",
      "janela-restaurado",
      "coluna-restaurado",
      "altar-restaurado",
    ]) {
      this.load.image(peca, `arte/${peca}.png`);
    }
    for (const pose of ["andando", "pulando", "caindo"]) {
      this.load.spritesheet(`heroi-${pose}`, `arte/heroi-${pose}.png`, {
        frameWidth: HEROI.frameW,
        frameHeight: HEROI.frameH,
      });
    }
    this.load.tilemapTiledJSON("mapa-salao", "mapas/salao.json");
    for (const mapa of ["ala", "torre", "capela", "trofeus"]) {
      this.load.tilemapTiledJSON(`mapa-${mapa}`, `mapas/${mapa}.json`);
    }
  }

  create() {
    this.anims.create({
      key: "heroi-andando",
      frames: this.anims.generateFrameNumbers("heroi-andando", { start: 0, end: 5 }),
      frameRate: 10,
      repeat: -1,
    });
    this.scene.start("salao");
  }
}

/** Base das salas: mapa do Tiled, personagem, controles e alvos acionáveis. */
export abstract class Sala extends Phaser.Scene {
  protected chaoY = 0;
  private heroi!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private keys?: Keys;
  private slots: Phaser.Types.Tilemaps.TiledObject[] = [];
  private alvos: AlvoNaSala[] = [];
  private emFoco: AlvoNaSala | null = null;
  private marcador!: Phaser.GameObjects.Text;
  private prevJump = false;
  private prevInteract = false;
  private estavaNoChao = true;
  private dadosDaCena: Record<string, unknown> = {};
  private saindo = false;

  // O Phaser chama init antes de create, com os dados passados a scene.start ou scene.restart.
  init(dados?: Record<string, unknown>) {
    this.dadosDaCena = dados ?? {};
  }

  /** Redesenha a sala com os dados atuais do castelo, mantendo o personagem onde está. */
  recriar() {
    this.scene.restart({ ...this.dadosDaCena, heroiX: this.heroi.x, heroiY: this.heroi.y });
  }

  /** Opções e dados do castelo, postos no registro do jogo em createGame. */
  protected get opts(): CasteloOptions {
    return this.registry.get("options") as CasteloOptions;
  }

  /** Monta o mapa e devolve a largura da sala em pixels. */
  protected montarMapa(key: string): number {
    this.alvos = [];
    this.emFoco = null;
    this.prevJump = false;
    this.prevInteract = true; // ignora o E que trouxe o personagem até aqui
    this.estavaNoChao = true;
    this.saindo = false;

    const map = this.make.tilemap({ key });
    const tiles = map.addTilesetImage("igreja", "tileset");
    if (!tiles) throw new Error("Tileset do castelo não carregou.");
    map.createLayer("fundo", tiles);
    const solido = map.createLayer("solido", tiles);
    if (!solido) throw new Error(`Mapa ${key} sem a camada "solido".`);
    solido.setCollisionByExclusion([-1]);
    solido.setDepth(5);
    this.slots = map.getObjectLayer("slots")?.objects ?? [];
    this.chaoY = this.slotsDe("entrada")[0]?.y ?? 224;

    this.physics.world.setBounds(0, 0, map.widthInPixels, VIEW_H);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, VIEW_H);
    this.cameras.main.setBackgroundColor(COR_PAREDE);
    // Entrada com fade curto. Não vale quando a sala só foi redesenhada no lugar (dados novos),
    // nem com prefers-reduced-motion (SPEC 9.4, regra 5).
    if (!this.opts.reducedMotion && typeof this.dadosDaCena.heroiX !== "number") {
      this.cameras.main.fadeIn(TRANSICAO_MS, 39, 38, 56);
    }

    this.heroi = this.physics.add.sprite(0, 0, "heroi-andando", QUADRO_PARADO);
    this.heroi.setDepth(20).setCollideWorldBounds(true);
    this.heroi.body.setSize(HEROI.corpoW, HEROI.corpoH).setOffset(HEROI.offsetX, HEROI.offsetY);
    this.physics.add.collider(this.heroi, solido);
    this.cameras.main.startFollow(this.heroi, true, 0.15, 0.15);

    this.marcador = this.add
      .text(0, 0, "E", {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#f6f8fc",
        backgroundColor: "#0b3d91",
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(60)
      .setVisible(false);

    // addKeys captura as teclas: seta e espaço não rolam a página enquanto o jogo tem o teclado.
    this.keys = this.input.keyboard?.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
    }) as Keys | undefined;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.opts.onFoco(null));
    return map.widthInPixels;
  }

  /** Slots de um tipo, na ordem definida no mapa. */
  protected slotsDe(tipo: string): Slot[] {
    return this.slots
      .filter((o) => o.type === tipo)
      .map((o) => {
        const props = (o.properties ?? []) as { name: string; value: unknown }[];
        const ordem = Number(props.find((p) => p.name === "ordem")?.value ?? 0);
        return { x: o.x ?? 0, y: o.y ?? 0, ordem };
      })
      .sort((a, b) => a.ordem - b.ordem);
  }

  protected posicionarHeroi(x: number) {
    // Sala recriada (dados novos): o personagem volta exatamente para onde estava.
    const { heroiX, heroiY } = this.dadosDaCena;
    if (typeof heroiX === "number" && typeof heroiY === "number") {
      this.heroi.setPosition(heroiX, heroiY);
    } else {
      this.heroi.setPosition(x, this.chaoY - HEROI.frameH / 2);
    }
    this.heroi.setVelocity(0, 0);
  }

  protected registrarAlvo(x: number, altura: number, alvo: Alvo, piso = this.chaoY) {
    this.alvos.push({ x, altura, alvo, piso });
  }

  /** Tochas de parede decorativas nos slots "tocha". */
  protected acenderTochas() {
    for (const slot of this.slotsDe("tocha")) {
      this.add.image(slot.x, slot.y, "tocha-parede").setOrigin(0.5, 1).setDepth(1);
      this.brilho(slot.x, slot.y - 96, 34);
    }
  }

  /** Halo de luz quente. Pisca de leve, a não ser com prefers-reduced-motion (SPEC 9.4). */
  protected brilho(x: number, y: number, raio: number) {
    const halo = this.add.circle(x, y, raio, 0xffb347, 0.14).setDepth(2);
    halo.setBlendMode(Phaser.BlendModes.ADD);
    if (!this.opts.reducedMotion) {
      this.tweens.add({
        targets: halo,
        alpha: 0.08,
        duration: 380 + Math.round(x) % 160,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
    return halo;
  }

  // SPEC 9.4, regra 4: o que não couber nos slots fica fora da cena, com aviso em desenvolvimento.
  private avisarExcedentes(tipo: string, quantos: number, sala: string) {
    if (quantos > 0 && import.meta.env.DEV) console.warn(`Castelo: ${quantos} ${tipo} sem slot em ${sala}.`);
  }

  /** Pendura um estandarte por item nos slots "estandarte". */
  protected pendurarEstandartes(itens: { estado: EstadoEstandarte; alvo: Alvo }[], sala: string) {
    const slots = this.slotsDe("estandarte");
    const { colocados, excedentes } = distribuir(itens, slots.length);
    this.avisarExcedentes("estandartes", excedentes.length, sala);
    colocados.forEach((item, i) => {
      const { x, y } = slots[i];
      this.add.image(x, y, buildEstandarte(this, item.estado)).setOrigin(0.5, 0).setScale(2).setDepth(1);
      this.registrarAlvo(x, this.chaoY - y + 4, item.alvo);
    });
  }

  /**
   * Ergue uma peça por item nos slots de `tipoSlot`, no estado de restauração de cada um.
   * `rodizio` desloca a ordem das peças, para as salas não começarem todas pela janela.
   * O y do slot é o piso da peça: serve para slots em cima de plataformas.
   */
  protected erguerPecas(
    itens: { estado: EstadoMeta; alvo: Alvo }[],
    sala: string,
    { rodizio = 0, tipoSlot = "meta", pecas = PECAS as readonly Peca[] } = {},
  ) {
    const slots = this.slotsDe(tipoSlot);
    const { colocados, excedentes } = distribuir(itens, slots.length);
    this.avisarExcedentes("peças", excedentes.length, sala);
    const andaime = buildAndaime(this);
    const entulho = buildEntulho(this);
    colocados.forEach((item, i) => {
      const { x, y } = slots[i];
      const peca = pecas[(i + rodizio) % pecas.length];
      const textura = item.estado === "restaurado" ? peca.restaurado : peca.key;
      const imagem = this.add.image(x, y, textura).setOrigin(0.5, 1).setDepth(1);
      const tinta = TINTA[item.estado];
      if (tinta !== null) imagem.setTint(tinta);

      if (item.estado === "ruina") {
        this.add.image(x - 26, y, entulho).setOrigin(0.5, 1).setDepth(3);
        this.add.image(x + 30, y, entulho).setOrigin(0.5, 1).setFlipX(true).setDepth(3);
      } else if (item.estado === "obra") {
        this.add.image(x + 34, y, andaime).setOrigin(0.5, 1).setDepth(3);
      } else {
        this.brilho(x, y - peca.altura / 2, 56);
        this.add.image(x, y - peca.altura - 6, buildEstandarte(this, "inteiro")).setOrigin(0.5, 0).setDepth(3);
      }
      this.registrarAlvo(x, peca.altura + 10, item.alvo, y);
    });
  }

  /** Metas de uma trilha (ou gerais) como peças restauráveis. */
  protected erguerMetas(metas: MetaCastelo[], sala: string, rodizio = 0) {
    this.erguerPecas(
      metas.map((meta) => ({ estado: meta.estado, alvo: { tipo: "meta" as const, meta } })),
      sala,
      { rodizio },
    );
  }

  /** Tecnologias de uma trilha (ou gerais) como estandartes. */
  protected pendurarTecnologias(estandartes: EstandarteCastelo[], sala: string) {
    this.pendurarEstandartes(
      estandartes.map((estandarte) => ({ estado: estandarte.estado, alvo: { tipo: "estandarte" as const, estandarte } })),
      sala,
    );
  }

  /** Troca de sala com fade curto; direta com prefers-reduced-motion. */
  protected trocarDeSala(key: string, dados: Record<string, unknown>) {
    if (this.saindo) return;
    this.opts.som.porta();
    if (this.opts.reducedMotion) {
      this.scene.start(key, dados);
      return;
    }
    this.saindo = true; // o personagem para e não aciona mais nada até a outra sala abrir
    this.heroi.setVelocity(0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(key, dados));
    this.cameras.main.fadeOut(TRANSICAO_MS, 39, 38, 56);
  }

  /** Chamado quando o alvo acionado não abre pergaminho (porta, saída). */
  protected abstract atravessar(alvo: Alvo): void;

  update() {
    if (this.saindo) return;
    const k = this.keys;
    const t = this.opts.input;
    const left = t.left || !!k?.left.isDown || !!k?.a.isDown;
    const right = t.right || !!k?.right.isDown || !!k?.d.isDown;
    const jumpHeld = t.jump || !!k?.space.isDown || !!k?.up.isDown || !!k?.w.isDown;
    const interactHeld = t.interact || !!k?.e.isDown || !!k?.enter.isDown;

    // Pulo e interação disparam na borda de subida: um toque, uma ação.
    const jumpPressed = jumpHeld && !this.prevJump;
    const interactPressed = interactHeld && !this.prevInteract;
    this.prevJump = jumpHeld;
    this.prevInteract = interactHeld;

    const body = this.heroi.body;
    const noChao = body.blocked.down || body.touching.down;

    if (left === right) {
      this.heroi.setVelocityX(0);
    } else {
      this.heroi.setVelocityX(left ? -SPEED : SPEED);
      this.heroi.setFlipX(left);
    }
    if (jumpPressed && noChao) {
      this.heroi.setVelocityY(-JUMP_SPEED);
      this.opts.som.pulo();
    }
    if (noChao && !this.estavaNoChao) this.opts.som.pouso();
    this.estavaNoChao = noChao;

    if (!noChao) {
      this.heroi.anims.stop();
      this.heroi.setTexture(body.velocity.y < 0 ? "heroi-pulando" : "heroi-caindo", 0);
    } else if (body.velocity.x !== 0) {
      this.heroi.anims.play("heroi-andando", true);
      this.opts.som.passo();
    } else {
      // A pose parada do pack é de luta; um quadro ereto da caminhada serve melhor.
      this.heroi.anims.stop();
      this.heroi.setTexture("heroi-andando", QUADRO_PARADO);
    }

    // Alvo mais próximo dentro do alcance, só com os pés no chão.
    let perto: AlvoNaSala | null = null;
    if (noChao) {
      let menor = ALCANCE;
      const pes = body.bottom;
      for (const a of this.alvos) {
        if (Math.abs(a.piso - pes) > 6) continue; // alvo em outro piso (plataforma acima ou abaixo)
        const d = Math.abs(a.x - this.heroi.x);
        if (d < menor) {
          menor = d;
          perto = a;
        }
      }
    }
    if (perto !== this.emFoco) {
      this.emFoco = perto;
      this.opts.onFoco(perto?.alvo ?? null);
    }
    this.marcador.setVisible(!!perto);
    if (perto) {
      this.marcador.setPosition(perto.x, perto.piso - perto.altura);
      if (interactPressed) {
        if (abrePergaminho(perto.alvo)) this.opts.onAbrir(perto.alvo);
        else this.atravessar(perto.alvo);
      }
    }
  }
}
