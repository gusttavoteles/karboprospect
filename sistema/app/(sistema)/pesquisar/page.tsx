import { usaGoogle } from "@/lib/config";
import { FormPesquisa } from "./FormPesquisa";

export const metadata = { title: "Nova pesquisa" };

export default function Pesquisar() {
  return (
    <div className="pilha">
      <header className="cabeca">
        <div>
          <span className="etiqueta">Nova pesquisa</span>
          <h1>Buscar comércios no Google Maps</h1>
          <p>Escolha o nicho, a cidade e quantos comércios quer analisar.</p>
        </div>
      </header>
      {!usaGoogle() && (
        <p className="alerta alerta--aviso">
          Sem a chave do Google Places, a pesquisa gera comércios fictícios (marcados com “demo”) para você testar o sistema.
        </p>
      )}
      <div className="cartao">
        <FormPesquisa />
      </div>
      <div className="cartao">
        <h2>Como cada comércio é avaliado</h2>
        <ul className="lista-motivos">
          <li>Sem site no Google: +40 pontos. Só Instagram, Facebook ou link de bio: +30.</li>
          <li>Avaliações: 50 ou mais +25, de 20 a 49 +20, de 5 a 19 +10, de 1 a 4 +3.</li>
          <li>Nota: 4,5 ou mais +15, de 4,0 a 4,4 +10, de 3,5 a 3,9 +5.</li>
          <li>Telefone celular (provável WhatsApp): +20.</li>
          <li>Quente: 70 pontos ou mais. Morno: de 45 a 69. Frio: abaixo de 45.</li>
        </ul>
        <p className="ajuda" style={{ marginTop: 10 }}>Comércios que já estão no sistema não são duplicados. Telefones com opt-out continuam bloqueados.</p>
      </div>
    </div>
  );
}
