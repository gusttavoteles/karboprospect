"use client";
import { useActionState } from "react";
import { pesquisar } from "@/lib/acoes";

const SUGESTOES = ["Barbearia", "Salão de beleza", "Clínica de estética", "Pet shop", "Academia", "Oficina mecânica", "Restaurante", "Dentista", "Estúdio de tatuagem", "Loja de roupas"];

export function FormPesquisa() {
  const [estado, acao, enviando] = useActionState(pesquisar, {});
  return (
    <form action={acao} className="campos">
      <div className="campos campos--linha">
        <label>
          Nicho
          <input name="nicho" list="nichos" placeholder="Ex.: Barbearia" required />
          <datalist id="nichos">{SUGESTOES.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
        <label>
          Cidade
          <input name="cidade" placeholder="Ex.: Goiânia, GO" required />
        </label>
        <label>
          Quantidade (até 60)
          <input name="quantidade" type="number" min={1} max={60} defaultValue={20} required />
        </label>
        <button className="botao" disabled={enviando}>{enviando ? "Pesquisando…" : "Pesquisar"}</button>
      </div>
      <p className="ajuda">A Google entrega no máximo 60 resultados por pesquisa. Para mais, pesquise por bairro (ex.: “Barbearia Setor Bueno, Goiânia”).</p>
      {estado.erro && <p className="alerta alerta--erro">{estado.erro}</p>}
    </form>
  );
}
