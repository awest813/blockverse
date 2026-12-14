import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Dev-only helper: the page can POST a data-URL to /__snap and it lands in
// .snapshots/ on disk. Used for automated visual verification in headless
// or hidden-tab environments. No effect on production builds.
function snapshotPlugin() {
  return {
    name: 'snapshot-endpoint',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method === 'POST' && req.url?.startsWith('/__snap')) {
          let body = '';
          req.on('data', (c) => { body += c; });
          req.on('end', () => {
            try {
              const name = new URL(req.url, 'http://x').searchParams.get('name') || 'snap';
              const b64 = body.replace(/^data:image\/\w+;base64,/, '');
              const dir = path.resolve('.snapshots');
              fs.mkdirSync(dir, { recursive: true });
              fs.writeFileSync(path.join(dir, `${name.replace(/[^\w-]/g, '')}.jpg`), Buffer.from(b64, 'base64'));
              res.end('ok');
            } catch (e) {
              res.statusCode = 500;
              res.end(String(e));
            }
          });
          return;
        }
        next();
      });
    },
  };
}

// Build-only: write dist/sw.js, the service worker that keeps the game
// playable offline (and lets it install as an app). It precaches every file
// of this build; its version is a hash of their contents, so a new deploy is
// a new worker that waits until the player chooses to update (title screen)
// or every window is closed. See src/core/pwa.js.
const SW_SKIP = new Set(['sw.js', 'licenses.md']);   // (og-image.jpg stays: the menus' backdrop before your first world)
function serviceWorkerPlugin() {
  let outDir;
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      const files = [];
      const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, e.name);
          if (e.isDirectory()) walk(full);
          else files.push(path.relative(outDir, full).split(path.sep).join('/'));
        }
      };
      walk(outDir);
      const keep = files.filter((f) => !SW_SKIP.has(f) && !f.startsWith('.')).sort();
      const hash = crypto.createHash('sha256');
      for (const f of keep) hash.update(f).update(fs.readFileSync(path.join(outDir, f)));
      const version = hash.digest('hex').slice(0, 12);
      const src = fs.readFileSync(path.resolve('src/sw-template.js'), 'utf8')
        .replace('__VERSION__', version)
        .replace('__FILES__', () => JSON.stringify(['./', ...keep.filter((f) => f !== 'index.html').map((f) => `./${f}`)]));
      fs.writeFileSync(path.join(outDir, 'sw.js'), src);
    },
  };
}

const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));

export default defineConfig({
  // the About screen shows these
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  // Relative base so the build works on GitHub Pages project sites.
  base: './',
  plugins: [snapshotPlugin(), serviceWorkerPlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // third-party licences (three.js's MIT notice) ship beside the game, at a
    // path Pages keeps (it drops dot-folders like the default .vite/)
    license: { fileName: 'licenses.md' },
    rolldownOptions: {
      output: {
        // three.js changes far less often than the game: its own file stays
        // cached across deploys
        codeSplitting: { groups: [{ name: 'three', test: /[\\/]node_modules[\\/]three[\\/]/ }] },
      },
    },
  },
  worker: {
    format: 'es',
  },
  server: {
    port: 5173,
  },
});
