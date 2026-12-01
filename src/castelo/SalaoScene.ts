import Phaser from "phaser";
import type { Alvo, SalaEspecial } from "./model";
import { Sala } from "./Sala";

// Salão central (SPEC 9.3): altar com o "Sobre", uma porta por trilha, as portas da torre,
// da capela e da sala de troféus e, ao fundo, a galeria com o que não pertence a nenhuma
// trilha (metas gerais e certificações).
const PORTAIS: SalaEspecial[] = ["torre", "capela", "trofeus"];
export class SalaoScene extends Sala {
  constructor() {
    super("salao");
  }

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

    const portas = this.slotsDe("porta");
    let entrada = this.slotsDe("entrada")[0]?.x ?? 400;
    this.opts.data.alas.forEach((ala, i) => {
      const porta = portas[i];
      if (!porta) {
        if (import.meta.env.DEV) console.warn(`Castelo: sem porta no salão para a ala ${ala.nome}.`);
        return;
      }
      const luz = this.add.rectangle(porta.x, porta.y - 26, 18, 50, 0xffb347, 0.1).setDepth(1);
      luz.setBlendMode(Phaser.BlendModes.ADD);
      this.registrarAlvo(porta.x, 70, { tipo: "porta", ala });
      if (dados?.voltandoDe === ala.trilhaId) entrada = porta.x;
    });

    // Portas das salas especiais, com luz azulada para diferenciar das alas.
    const portais = this.slotsDe("portal");
    PORTAIS.forEach((sala, i) => {
      const porta = portais[i];
      if (!porta) return;
      const luz = this.add.rectangle(porta.x, porta.y - 26, 18, 50, 0x5b8def, 0.14).setDepth(1);
      luz.setBlendMode(Phaser.BlendModes.ADD);
      this.registrarAlvo(porta.x, 70, { tipo: "portal", sala });
      if (dados?.voltandoDe === sala) entrada = porta.x;
    });

    const { gerais } = this.opts.data;
    this.pendurarTecnologias(gerais.estandartes, "salão");
    this.erguerMetas(gerais.metas, "salão", 1);

    this.posicionarHeroi(entrada);
    this.opts.onLocal({ sala: "salao" });
  }

  protected atravessar(alvo: Alvo) {
    if (alvo.tipo === "porta") {
      this.opts.som.porta();
      this.scene.start("ala", { trilhaId: alvo.ala.trilhaId });
    } else if (alvo.tipo === "portal") {
      this.opts.som.porta();
      this.scene.start("especial", { sala: alvo.sala });
    }
  }
}
