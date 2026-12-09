import { alaRestaurada, destinoDaAla, type AlaCastelo, type Alvo } from "./model";
import { buildBandeirolas, buildEstante, ESTANTE_H } from "./pixels";
import { Sala, VIEW_H, VIEW_W } from "./Sala";

// Ala de uma trilha (SPEC 9.3): estandartes das tecnologias, peças das metas e estante de tomos.
// O mapa é o mesmo para todas as alas; os dados preenchem os slots (SPEC 9.4, regra 4).
export class AlaScene extends Sala {
  private ala!: AlaCastelo;

  constructor() {
    super("ala");
  }

  create(dados: { trilhaId: string }) {
    const indice = this.opts.data.alas.findIndex((a) => a.trilhaId === dados.trilhaId);
    const ala = this.opts.data.alas[indice];
    if (!ala) {
      this.scene.start("salao");
      return;
    }
    this.ala = ala;
    this.montarMapa("mapa-ala");
    this.acenderTochas();

    const [saida] = this.slotsDe("saida");
    if (saida) this.registrarAlvo(saida.x, 70, { tipo: "saida" });

    const sala = `ala ${ala.nome}`;
    this.pendurarTecnologias(ala.estandartes, sala);
    // Cada ala começa o rodízio em uma peça diferente.
    this.erguerMetas(ala.metas, sala, indice);
    this.montarEstante();

    // Sala totalmente restaurada: bandeirolas tricolores de ponta a ponta, junto ao teto.
    if (alaRestaurada(ala)) {
      const largura = this.physics.world.bounds.width;
      this.add.tileSprite(0, 8, largura, 12, buildBandeirolas(this)).setOrigin(0).setScale(2).setDepth(4);
    }

    // Iluminação proporcional às metas concluídas. Nunca chega a esconder a sala.
    const penumbra = 0.3 * (1 - ala.fracaoConcluida);
    this.add
      .rectangle(0, 0, VIEW_W, VIEW_H, 0x05040a, penumbra)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(50);

    this.posicionarHeroi(this.slotsDe("entrada")[0]?.x ?? 96);
    this.opts.onLocal({ sala: "ala", trilhaId: ala.trilhaId, nome: ala.nome });
  }

  // Ala sem disciplinas não mostra estante vazia.
  private montarEstante() {
    const [slot] = this.slotsDe("estante");
    if (!slot || this.ala.tomos.length === 0) return;
    const key = buildEstante(this, `estante-${this.ala.trilhaId}`, this.ala.tomos);
    this.add.image(slot.x, slot.y, key).setOrigin(0.5, 1).setScale(2).setDepth(1);
    this.registrarAlvo(slot.x, ESTANTE_H * 2 + 8, { tipo: "estante", ala: this.ala });
  }

  protected atravessar(alvo: Alvo) {
    if (alvo.tipo === "saida") this.trocarDeSala("salao", { voltandoDe: destinoDaAla(this.ala.trilhaId) });
  }
}
