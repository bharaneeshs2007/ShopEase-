import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.join(rootDir, 'frontend');
const distDir = path.join(frontendDir, 'dist');
const uploadsSrc = path.join(rootDir, 'backend', 'uploads');
const uploadsDest = path.join(distDir, 'uploads');

function run(command, cwd) {
  console.log(`[vercel-build] Running "${command}" in ${cwd}`);
  execSync(command, { cwd, stdio: 'inherit' });
}

if (!fs.existsSync(path.join(frontendDir, 'node_modules', '.bin', 'vite'))) {
  run('npm install --include=dev --no-audit --no-fund', frontendDir);
}

run('npm run build', frontendDir);

if (fs.existsSync(uploadsSrc)) {
  fs.mkdirSync(uploadsDest, { recursive: true });
  fs.cpSync(uploadsSrc, uploadsDest, {
    recursive: true,
    filter: (src) => path.basename(src) !== '.gitkeep',
  });
  console.log(`[vercel-build] Copied static media assets to ${uploadsDest}`);
}
