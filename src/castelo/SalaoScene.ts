import Phaser from "phaser";
import { alaRestaurada, destinoDaAla, destinoDaSala, type Alvo, type SalaEspecial } from "./model";
import { ATRIL_H, buildAtril } from "./pixels";
import { Sala } from "./Sala";

// Salão central (SPEC 9.3): altar com o "Sobre", uma porta por trilha, as portas da torre,
// da capela e da sala de troféus e, ao fundo, a galeria com o que não pertence a nenhuma
// trilha (metas gerais e certificações).
const PORTAIS: { sala: SalaEspecial; placa: string }[] = [
  { sala: "torre", placa: "Torre" },
  { sala: "capela", placa: "Capela" },
  { sala: "trofeus", placa: "Troféus" },
];

export class SalaoScene extends Sala {
  constructor() {
    super("salao");
  }

  /**
   * `voltandoDe` é um destino do mapa (ver destinosDoCastelo): o personagem aparece em frente
   * à porta de onde saiu, ou no ponto escolhido no mapa.
   */
  create(dados: { voltandoDe?: string }) {
    this.montarMapa("mapa-salao");
    this.acenderTochas();

    for (const slot of this.slotsDe("coluna")) {
      this.add.image(slot.x, slot.y, "coluna").setOrigin(0.5, 1).setDepth(1);
    }

    const [sobre] = this.slotsDe("sobre");
    if (sobre) {
      this.add.image(sobre.x, sobre.y, "altar").setOrigin(0.5, 1).setDepth(1);
      this.brilho(sobre.x, sobre.y - 60, 44);
      this.registrarAlvo(sobre.x, 124, { tipo: "sobre" });
    }

    const [cronica] = this.slotsDe("cronica");
    if (cronica) {
      this.add.image(cronica.x, cronica.y, buildAtril(this)).setOrigin(0.5, 1).setScale(2).setDepth(1);
      this.registrarAlvo(cronica.x, ATRIL_H * 2 + 8, { tipo: "cronica" });
    }

    const portas = this.slotsDe("porta");
    let entrada = this.slotsDe("entrada")[0]?.x ?? 400;
    this.opts.data.alas.forEach((ala, i) => {
      const porta = portas[i];
      if (!porta) {
        if (import.meta.env.DEV) console.warn(`Castelo: sem porta no salão para a ala ${ala.nome}.`);
        return;
      }
      // Porta de ala totalmente restaurada brilha mais.
      const luz = this.add
        .rectangle(porta.x, porta.y - 26, 18, 50, 0xffb347, alaRestaurada(ala) ? 0.32 : 0.1)
        .setDepth(1);
      luz.setBlendMode(Phaser.BlendModes.ADD);
      this.placa(porta.x, porta.y, ala.nome);
      this.registrarAlvo(porta.x, 70, { tipo: "porta", ala });
      if (dados?.voltandoDe === destinoDaAla(ala.trilhaId)) entrada = porta.x;
    });

    // Portas das salas especiais, com luz azulada para diferenciar das alas.
    const portais = this.slotsDe("portal");
    PORTAIS.forEach(({ sala, placa }, i) => {
      const porta = portais[i];
      if (!porta) return;
      const luz = this.add.rectangle(porta.x, porta.y - 26, 18, 50, 0x5b8def, 0.14).setDepth(1);
      luz.setBlendMode(Phaser.BlendModes.ADD);
      this.placa(porta.x, porta.y, placa);
      this.registrarAlvo(porta.x, 70, { tipo: "portal", sala });
      if (dados?.voltandoDe === destinoDaSala(sala)) entrada = porta.x;
    });

    const { gerais } = this.opts.data;
    this.pendurarTecnologias(gerais.estandartes, "salão");
    this.erguerMetas(gerais.metas, "salão", 1);

    if (dados?.voltandoDe === "galeria") entrada = this.slotsDe("estandarte")[0]?.x ?? entrada;
    if (dados?.voltandoDe === "cronica" && cronica) entrada = cronica.x;

    this.posicionarHeroi(entrada);
    this.opts.onLocal({ sala: "salao" });
  }

  /** Placa com o nome da sala, acima da porta e do marcador "E". */
  private placa(x: number, y: number, texto: string) {
    this.add
      .text(x, y - 86, texto, {
        fontFamily: "monospace",
        fontSize: "8px",
        color: "#e8eef7",
        backgroundColor: "#14131f",
        padding: { x: 3, y: 2 },
        align: "center",
        wordWrap: { width: 92 },
      })
      .setOrigin(0.5, 1)
      .setDepth(4);
  }

  protected atravessar(alvo: Alvo) {
    if (alvo.tipo === "porta") this.trocarDeSala("ala", { trilhaId: alvo.ala.trilhaId });
    else if (alvo.tipo === "portal") this.trocarDeSala("especial", { sala: alvo.sala });
  }
}
