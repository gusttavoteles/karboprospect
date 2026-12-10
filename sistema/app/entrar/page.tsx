"use client";
import { useActionState } from "react";
import { entrar } from "./acao";

export default function Entrar() {
  const [estado, acao, enviando] = useActionState(entrar, {});
  return (
    <div className="entrar">
      <form action={acao} className="cartao entrar__cartao">
        <img src="/karbo-logo.svg" alt="Karbo System" width={120} height={52} />
        <h1>Karbo Prospec</h1>
        <label>
          Senha
          <input type="password" name="senha" autoFocus required />
        </label>
        {estado.erro && <p className="alerta alerta--erro">{estado.erro}</p>}
        <button className="botao" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}
