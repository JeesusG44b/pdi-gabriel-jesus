import { Github, Linkedin } from "lucide-react";
import { profile } from "@/data/profile";

// Fecho da home: depois de ver quem sou e o que faço, o visitante precisa de um próximo passo.
export function ContatoSection() {
  return (
    <section aria-labelledby="contato-titulo" className="py-10">
      <div className="rounded-3xl border border-border bg-card p-6 md:p-10">
        <span className="text-xs font-semibold uppercase tracking-widest text-primary-deep">Contato</span>
        <h2 id="contato-titulo" className="mt-3 text-2xl font-bold text-foreground md:text-3xl">
          Quer conversar sobre integrações, cloud ou IA aplicada?
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Respondo pelo LinkedIn. O código deste site e dos meus estudos está no GitHub.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full gradient-primary px-5 font-medium text-white shadow-soft transition-opacity duration-150 hover:opacity-90"
          >
            <Linkedin className="h-4 w-4" aria-hidden="true" />
            Falar comigo no LinkedIn
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-medium transition hover:bg-secondary"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            Ver meu GitHub
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
