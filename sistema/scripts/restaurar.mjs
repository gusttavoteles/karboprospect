// npm run restaurar -- backups/karbo-backup-....json --confirmar
// ATENÇÃO: apaga os dados atuais e grava os do arquivo.
// Antes de restaurar, o script faz um backup automático do estado atual.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { ARQUIVO_LOCAL, TABELAS, carregarAmbiente } from "./comum.mjs";

const [arquivo, ...flags] = process.argv.slice(2);
if (!arquivo || !flags.includes("--confirmar")) {
  console.error("Uso: npm run restaurar -- <arquivo.json> --confirmar");
  process.exit(1);
}
const backup = JSON.parse(readFileSync(arquivo, "utf8"));
if (backup.sistema !== "karbo-prospec" || backup.versao !== 1) {
  console.error("Arquivo não é um backup válido do Karbo Prospec (versão 1).");
  process.exit(1);
}

console.log("Fazendo backup de segurança do estado atual antes de restaurar…");
try {
  execFileSync(process.execPath, ["scripts/backup.mjs"], { stdio: "inherit" });
} catch {
  console.log("(Nada para salvar antes, seguindo.)");
}

const banco = carregarAmbiente();
const ordem = ["pesquisas", "abordagens", "comercios", "contatos", "vendas", "opt_outs", "registro"];
if (banco.tipo === "supabase") {
  for (const t of [...ordem].reverse()) {
    const { error } = await banco.cliente.from(t).delete().not("id", "is", null);
    if (error) throw new Error(`limpando ${t}: ${error.message}`);
  }
  for (const t of ordem) {
    const linhas = backup.tabelas[t] ?? [];
    for (let i = 0; i < linhas.length; i += 500) {
      const { error } = await banco.cliente.from(t).insert(linhas.slice(i, i + 500));
      if (error) throw new Error(`gravando ${t}: ${error.message}`);
    }
  }
} else {
  mkdirSync("data", { recursive: true });
  writeFileSync(ARQUIVO_LOCAL, JSON.stringify(Object.fromEntries(TABELAS.map((t) => [t, backup.tabelas[t] ?? []])), null, 2));
}
console.log(`Restaurado de ${arquivo} (gerado em ${backup.gerado_em}).`);
console.log(Object.entries(backup.totais ?? {}).map(([t, n]) => `  ${t}: ${n}`).join("\n"));
