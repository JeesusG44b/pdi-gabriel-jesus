import { destinoDaSala, type Alvo, type SalaEspecial } from "./model";
import { GARGULA, Sala } from "./Sala";

// Salas que não são de trilha (SPEC 9.3):
// - torre: uma estátua por etapa da carreira, cada uma em um degrau mais alto;
// - capela: um estandarte por soft skill;
// - troféus: uma peça por contribuição.
export class EspecialScene extends Sala {
  private sala!: SalaEspecial;

  constructor() {
    super("especial");
  }

  create(dados: { sala: SalaEspecial }) {
    this.sala = dados.sala;
    const { torre, capela, trofeus } = this.opts.data;
    this.montarMapa(`mapa-${this.sala}`);
    this.acenderTochas();

    const [saida] = this.slotsDe("saida");
    if (saida) this.registrarAlvo(saida.x, 70, { tipo: "saida" });

    if (this.sala === "torre") {
      // Só estátuas: cabem nos degraus sem passar do teto.
      this.erguerPecas(
        torre.etapas.map((etapa) => ({ estado: etapa.estado, alvo: { tipo: "etapa" as const, etapa } })),
        "torre",
        { tipoSlot: "etapa", pecas: [GARGULA] },
      );
    } else if (this.sala === "capela") {
      for (const slot of this.slotsDe("vitral")) {
        this.add.image(slot.x, slot.y, "janela-restaurado").setOrigin(0.5, 1).setDepth(1);
      }
      this.pendurarEstandartes(
        capela.map((softskill) => ({ estado: softskill.estado, alvo: { tipo: "softskill" as const, softskill } })),
        "capela",
      );
    } else {
      this.erguerPecas(
        trofeus.map((trofeu) => ({ estado: trofeu.estado, alvo: { tipo: "trofeu" as const, trofeu } })),
        "sala de troféus",
        { rodizio: 2 },
      );
    }

    this.posicionarHeroi(this.slotsDe("entrada")[0]?.x ?? 96);
    this.opts.onLocal({ sala: this.sala });
  }

  protected atravessar(alvo: Alvo) {
    if (alvo.tipo !== "saida") return;
    this.opts.som.porta();
    this.scene.start("salao", { voltandoDe: destinoDaSala(this.sala) });
  }
}
