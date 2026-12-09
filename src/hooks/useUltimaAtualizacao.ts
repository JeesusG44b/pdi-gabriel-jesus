import { useLoaderData } from "@tanstack/react-router";
import { formatarMesEAno } from "@/api/atualizacao";
import { profile } from "@/data/profile";

/** Mês e ano da última mudança real de conteúdo; sem dado no banco, cai no texto fixo do perfil. */
export function useUltimaAtualizacao(): string {
  const { ultimaAtualizacao } = useLoaderData({ from: "__root__" }) as { ultimaAtualizacao: number | null };
  return ultimaAtualizacao ? formatarMesEAno(ultimaAtualizacao) : profile.lastUpdate;
}
