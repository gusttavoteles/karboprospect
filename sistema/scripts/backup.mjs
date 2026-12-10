// npm run backup
// Salva todos os dados em backups/karbo-backup-AAAA-MM-DD-HH-MM-SS.json
// e mantém só os 30 backups mais recentes nessa pasta.
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import { ARQUIVO_LOCAL, TABELAS, carregarAmbiente } from "./comum.mjs";

const MANTER = 30;
const banco = carregarAmbiente();
const tabelas = {};

if (banco.tipo === "supabase") {
  for (const t of TABELAS) {
    const linhas = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await banco.cliente.from(t).select("*").order("created_at").range(de, de + 999);
      if (error) throw new Error(`${t}: ${error.message}`);
      linhas.push(...data);
      if (data.length < 1000) break;
    }
    tabelas[t] = linhas;
  }
} else {
  if (!existsSync(ARQUIVO_LOCAL)) {
    console.error(`Nada para salvar: ${ARQUIVO_LOCAL} ainda não existe.`);
    process.exit(1);
  }
  const local = JSON.parse(readFileSync(ARQUIVO_LOCAL, "utf8"));
  for (const t of TABELAS) tabelas[t] = local[t] ?? [];
}

const agora = new Date().toISOString();
const backup = {
  sistema: "karbo-prospec",
  versao: 1,
  gerado_em: agora,
  banco: banco.tipo === "supabase" ? "Supabase" : "Arquivo local (demonstração)",
  totais: Object.fromEntries(TABELAS.map((t) => [t, tabelas[t].length])),
  tabelas,
};

mkdirSync("backups", { recursive: true });
const nome = `backups/karbo-backup-${agora.slice(0, 19).replace(/[:T]/g, "-")}.json`;
writeFileSync(nome, JSON.stringify(backup, null, 2));
console.log(`Backup salvo em ${nome}`);
console.log(Object.entries(backup.totais).map(([t, n]) => `  ${t}: ${n}`).join("\n"));

const antigos = readdirSync("backups").filter((f) => f.startsWith("karbo-backup-") && f.endsWith(".json")).sort();
for (const f of antigos.slice(0, Math.max(0, antigos.length - MANTER))) {
  unlinkSync(`backups/${f}`);
  console.log(`Removido backup antigo: ${f}`);
}
