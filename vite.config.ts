import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

const iconManifest = JSON.parse(readFileSync(new URL('./src/file-icon-themes/manifest.json', import.meta.url), 'utf8'));
if (!/^[0-9a-f]{40}$/.test(iconManifest.revision)) throw new Error('Pin file icon resources to a full published commit.');
for (const theme of ['material', 'atom']) {
  const data = readFileSync(new URL('./src/file-icon-themes/' + theme + '.json', import.meta.url));
  if (data.length !== iconManifest.themes[theme].bytes || createHash('sha256').update(data).digest('hex') !== iconManifest.themes[theme].sha256) throw new Error('File icon resources changed; publish and run scripts/pin-file-icons.mjs before building.');
}

const fileIconLicenses = readFileSync(new URL('./src/file-icon-themes/LICENSES.txt', import.meta.url), 'utf8')
  + '\n\nLucide\n' + readFileSync(new URL('./node_modules/lucide/LICENSE', import.meta.url), 'utf8');

export default defineConfig({
  plugins: [monkey({
    entry: 'src/main.ts',
    userscript: {
      name: 'OpsGitTrees',
      namespace: 'OpsGitTrees',
      author: 'maxzhang666',
      homepageURL: 'https://github.com/maxzhang666/OpsGitTrees',
      version: '0.1.5',
      description: { '': 'Lightweight GitHub repository tree and path navigation', 'zh-CN': '轻量的 GitHub 仓库文件树与路径导航' },
      icon: 'https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/icon.png',
      match: ['https://github.com/*'],
      connect: ['api.github.com', 'cdn.jsdelivr.net'],
      noframes: true,
      'inject-into': 'content',
      sandbox: 'DOM',
      'run-at': 'document-idle',
    },
    build: { fileName: 'opsgittrees.user.js' },
    server: { open: false },
  })],
  build: {
    target: 'es2022', minify: false,
    rolldownOptions: { output: { postBanner: '/*\nFile icon theme licenses\n\n' + fileIconLicenses + '\n*/' } },
  },
});
