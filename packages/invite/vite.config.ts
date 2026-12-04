import { defineConfig, normalizePath, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

// HTTPS in dev when the repo's mkcert certificates are present, matching the
// TV app and the other standalone prototypes.
const keyPath = path.resolve(__dirname, '../tv/certs/localhost+3-key.pem');
const certPath = path.resolve(__dirname, '../tv/certs/localhost+3.pem');
const httpsConfig =
  fs.existsSync(keyPath) && fs.existsSync(certPath)
    ? { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }
    : undefined;

// The Pages build drops this inside the TV demo's output, so the hub sits at
// /<base>/ and this prototype at /<base>/invite/ in one artifact.
const pagesOutDir = process.env.PAGES_OUT_DIR;
const hubDir = path.resolve(__dirname, '../../sites/party-presence/dist');
const votingDir = path.resolve(__dirname, '../../sites/party-voting/dist');

function partyHub(): Plugin {
  let buildDir: string;
  return {
    name: 'party-presence-hub',
    configResolved(config) {
      const out = path.resolve(config.root, config.build.outDir);
      buildDir = pagesOutDir ? path.resolve(out, '../party-presence') : path.join(out, 'party');
    },
    configureServer(server) {
      const prefix = `${server.config.base}party/`;
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (url.pathname.startsWith(prefix)) {
          const relative = url.pathname.slice(prefix.length) || 'index.html';
          req.url = `${server.config.base}@fs${encodeURI(normalizePath(hubDir))}/${relative}${url.search}`;
        }
        next();
      });
    },
    writeBundle() {
      fs.cpSync(hubDir, buildDir, { recursive: true });
      if (pagesOutDir) {
        fs.cpSync(votingDir, path.resolve(buildDir, '../party-voting'), { recursive: true });
      }
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), partyHub()],
  base: command === 'serve' ? '/invite/' : './',
  build: {
    outDir: pagesOutDir || 'dist',
    emptyOutDir: !pagesOutDir,
  },
  server: {
    port: 5178,
    host: true,
    https: httpsConfig,
  },
}));
