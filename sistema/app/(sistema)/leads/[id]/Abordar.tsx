"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { gerarMensagemAcao, registrarEnvio } from "@/lib/acoes";
import { linkWhatsapp } from "@/lib/telefone";

interface Props {
  comercioId: string;
  numero: string;
  abordagens: { id: string; nome: string }[];
}

export function Abordar({ comercioId, numero, abordagens }: Props) {
  const router = useRouter();
  const [escolha, setEscolha] = useState(""); // vazio = automático (A/B)
  const [msg, setMsg] = useState<{ texto: string; gerada_por: "claude" | "modelo"; abordagem_id: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [gerando, iniciarGeracao] = useTransition();
  const [enviando, iniciarEnvio] = useTransition();
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  function gerar() {
    setAviso(null);
    iniciarGeracao(async () => {
      const r = await gerarMensagemAcao(comercioId, escolha || undefined);
      if ("erro" in r && r.erro) return setAviso(r.erro);
      if (r.texto && r.abordagem_id && r.gerada_por) {
        setMsg({ texto: r.texto, gerada_por: r.gerada_por, abordagem_id: r.abordagem_id });
        setAviso(r.aviso ?? null);
      }
    });
  }

  function enviar() {
    if (!msg) return;
    // Abre o WhatsApp na hora do clique (senão o navegador bloqueia a janela)
    // e registra o envio no banco em seguida.
    const janela = window.open("about:blank", "_blank");
    iniciarEnvio(async () => {
      const r = await registrarEnvio({ comercio_id: comercioId, abordagem_id: msg.abordagem_id, mensagem: msg.texto, gerada_por: msg.gerada_por });
      if ("erro" in r && r.erro) {
        janela?.close();
        return setAviso(r.erro);
      }
      const link = linkWhatsapp(numero, msg.texto);
      if (janela) janela.location.href = link;
      else setWhatsapp(link);
      setMsg(null);
      router.refresh();
    });
  }

  return (
    <div className="campos">
      <label>
        Abordagem
        <select value={escolha} onChange={(e) => setEscolha(e.target.value)}>
          <option value="">Automática (distribui o teste A/B)</option>
          {abordagens.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </select>
      </label>
      <div className="acoes">
        <button className="botao botao--contorno" onClick={gerar} disabled={gerando} type="button">
          {gerando ? "Escrevendo…" : msg ? "Gerar outra" : "Gerar mensagem"}
        </button>
      </div>
      {aviso && <p className="alerta alerta--aviso">{aviso}</p>}
      {msg && (
        <>
          <label>
            Mensagem ({msg.gerada_por === "claude" ? "escrita pelo Claude" : "modelo de texto"}, pode editar)
            <textarea rows={9} value={msg.texto} onChange={(e) => setMsg({ ...msg, texto: e.target.value })} />
          </label>
          <div className="acoes">
            <button className="botao" onClick={enviar} disabled={enviando} type="button">
              {enviando ? "Abrindo…" : "Abrir no WhatsApp e registrar"}
            </button>
          </div>
          <p className="ajuda">O WhatsApp abre com a mensagem pronta. Você confere e aperta enviar.</p>
        </>
      )}
      {whatsapp && (
        <p className="alerta alerta--ok">
          Envio registrado. <a href={whatsapp} target="_blank" rel="noopener noreferrer">Abrir o WhatsApp</a>
        </p>
      )}
    </div>
  );
}
