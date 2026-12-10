"use client";
import { useState } from "react";

export function Restaurar() {
  const [estado, setEstado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setEnviando(true);
    setEstado(null);
    try {
      const resp = await fetch("/api/backup", { method: "POST", body: form });
      const json = (await resp.json()) as { ok?: boolean; erro?: string; resumo?: Record<string, number> };
      if (!resp.ok || !json.ok) throw new Error(json.erro ?? "Falha ao restaurar");
      setEstado({ tipo: "ok", texto: `Backup restaurado: ${Object.entries(json.resumo ?? {}).map(([t, n]) => `${t} ${n}`).join(", ")}.` });
    } catch (err) {
      setEstado({ tipo: "erro", texto: (err as Error).message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="campos campos--linha">
      <label>
        Arquivo de backup (.json)
        <input type="file" name="arquivo" accept="application/json,.json" required />
      </label>
      <label>
        Para confirmar, digite RESTAURAR
        <input name="confirmacao" required pattern="RESTAURAR" autoComplete="off" />
      </label>
      <button className="botao botao--perigo" disabled={enviando}>{enviando ? "Restaurando…" : "Restaurar backup"}</button>
      {estado && <p className={`alerta alerta--${estado.tipo}`} style={{ gridColumn: "1 / -1" }}>{estado.texto}</p>}
    </form>
  );
}
