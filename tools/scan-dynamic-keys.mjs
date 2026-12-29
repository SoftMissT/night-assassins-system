#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const DEFAULT_ROOT = path.resolve("legacy/night-assassins-csb-automation/scripts");

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") args.root = argv[++i];
    else if (arg === "--output") args.output = argv[++i];
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`Argumento desconhecido: ${arg}`);
  }
  return args;
}

function scanContent(content, file = "<memória>") {
  const findings = [];
  const patterns = [
    ["props-bracket", /(?:system\.)?props\s*\[[^\]\n]+\]/g],
    ["template-property", /`[^`\n]*\$\{[^}]+\}[^`\n]*`/g],
    ["known-suffix", /[A-Za-zÀ-ÿ0-9_$]+(?:_display|_resumo|_json|_estado)\b/g],
  ];

  for (const [kind, pattern] of patterns) {
    for (const match of content.matchAll(pattern)) {
      const start = match.index ?? 0;
      const line = content.slice(0, start).split("\n").length;
      findings.push({ file, line, kind, match: match[0] });
    }
  }
  return findings;
}

async function listSourceFiles(root) {
  const files = [];
  async function visit(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(full);
      else if (/\.(?:mjs|js|cjs)$/.test(entry.name)) files.push(full);
    }
  }
  await visit(root);
  return files.sort();
}

async function scanDirectory(root) {
  const findings = [];
  for (const file of await listSourceFiles(root)) {
    const content = await fs.readFile(file, "utf8");
    const relative = path.relative(process.cwd(), file).split(path.sep).join("/");
    findings.push(...scanContent(content, relative));
  }
  return findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.kind.localeCompare(b.kind) || a.match.localeCompare(b.match));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Uso: node tools/scan-dynamic-keys.mjs [--root diretório] [--output arquivo]");
    return;
  }
  const root = path.resolve(args.root ?? DEFAULT_ROOT);
  const findings = await scanDirectory(root);
  const output = path.resolve(args.output ?? "docs/contract/dynamic-keys.json");
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(output, `${JSON.stringify({ source: path.relative(process.cwd(), root).split(path.sep).join("/"), findings }, null, 2)}\n`, "utf8");
  console.log(`achados: ${findings.length}`);
}

if (import.meta.url === `file://${process.argv[1].replaceAll("\\", "/")}`) {
  await main();
}

export { scanContent, scanDirectory };
