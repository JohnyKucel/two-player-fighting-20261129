// Night Market Duel — entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with the kit's buildDossier.
// The grader runs `node /bot/main.ts` with MAKEFUN_OUTPUT_DIR=/output;
// outside the grader MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(root, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing from this repository');
}
if (!existsSync(join(root, 'screenshots'))) {
  throw new Error('screenshots/ is missing from this repository');
}

mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true, dereference: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true, dereference: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Night Market Duel: wrote ${dossier.length} byte dossier.json to ${outDir}`);
