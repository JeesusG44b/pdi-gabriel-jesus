// Som do castelo, sintetizado no navegador com Web Audio (SPEC 9.2). Não há arquivo de áudio.
// Começa desligado: o AudioContext só é criado quando o visitante liga o som pelo botão,
// então nada toca sem ação dele e nenhuma regra de autoplay é contornada.
// Sem dependência do Phaser: o React cria e as cenas só chamam os efeitos.

type Onda = OscillatorType;

export class SomCastelo {
  private ctx: AudioContext | null = null;
  private mestre: GainNode | null = null;
  private ambiente: { parar: () => void } | null = null;
  private ultimoPasso = 0;

  get ligado(): boolean {
    return this.ctx !== null;
  }

  /** Chamar a partir de um clique. Devolve false se o navegador não tiver Web Audio. */
  ligar(): boolean {
    if (this.ctx) return true;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return false;
    this.ctx = new Ctx();
    this.mestre = this.ctx.createGain();
    this.mestre.gain.value = 0.22;
    this.mestre.connect(this.ctx.destination);
    this.ambiente = this.tocarAmbiente();
    document.addEventListener("visibilitychange", this.aoMudarVisibilidade);
    return true;
  }

  desligar() {
    document.removeEventListener("visibilitychange", this.aoMudarVisibilidade);
    this.ambiente?.parar();
    this.ambiente = null;
    void this.ctx?.close();
    this.ctx = null;
    this.mestre = null;
  }

  // Aba em segundo plano não fica zumbindo.
  private aoMudarVisibilidade = () => {
    if (!this.ctx) return;
    if (document.hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  };

  /** Uma nota curta com ataque rápido e queda exponencial; a frequência pode deslizar. */
  private nota(onda: Onda, de: number, ate: number, duracao: number, volume: number, atraso = 0) {
    if (!this.ctx || !this.mestre) return;
    const t = this.ctx.currentTime + atraso;
    const osc = this.ctx.createOscillator();
    const ganho = this.ctx.createGain();
    osc.type = onda;
    osc.frequency.setValueAtTime(de, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, ate), t + duracao);
    ganho.gain.setValueAtTime(0.0001, t);
    ganho.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    osc.connect(ganho).connect(this.mestre);
    osc.start(t);
    osc.stop(t + duracao + 0.02);
  }

  /** Estalo de ruído filtrado: serve de passo e de madeira. */
  private ruido(duracao: number, corte: number, volume: number) {
    if (!this.ctx || !this.mestre) return;
    const frames = Math.floor(this.ctx.sampleRate * duracao);
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const fonte = this.ctx.createBufferSource();
    fonte.buffer = buffer;
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = corte;
    const ganho = this.ctx.createGain();
    ganho.gain.value = volume;
    fonte.connect(filtro).connect(ganho).connect(this.mestre);
    fonte.start();
  }

  /** Zumbido grave e lento de salão de pedra: duas ondas quase na mesma nota, batendo devagar. */
  private tocarAmbiente() {
    const ctx = this.ctx!;
    const saida = ctx.createGain();
    saida.gain.value = 0.0001;
    saida.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2.5);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 320;
    filtro.connect(saida).connect(this.mestre!);
    const oscs = [55, 55.6, 82.4].map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? "triangle" : "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.25 : 0.5;
      osc.connect(g).connect(filtro);
      osc.start();
      return osc;
    });
    return { parar: () => oscs.forEach((o) => o.stop()) };
  }

  /** Passo no chão de pedra. A cena chama a cada quadro andando; aqui limita o ritmo. */
  passo() {
    if (!this.ctx) return;
    const agora = this.ctx.currentTime;
    if (agora - this.ultimoPasso < 0.3) return;
    this.ultimoPasso = agora;
    this.ruido(0.05, 900, 0.35);
  }

  pulo() {
    this.nota("triangle", 240, 480, 0.12, 0.3);
  }

  pouso() {
    this.nota("sine", 120, 55, 0.09, 0.5);
    this.ruido(0.06, 500, 0.3);
  }

  /** Abrir um pergaminho: duas notas suaves subindo. */
  pergaminho() {
    this.nota("triangle", 660, 660, 0.18, 0.22);
    this.nota("triangle", 990, 990, 0.25, 0.18, 0.09);
  }

  /** Atravessar uma porta: madeira pesada. */
  porta() {
    this.ruido(0.25, 300, 0.6);
    this.nota("sine", 90, 60, 0.3, 0.4);
  }
}
