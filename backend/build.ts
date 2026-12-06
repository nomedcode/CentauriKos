import { cpSync, existsSync, rmSync } from 'node:fs'
import { build } from 'esbuild'

// One artifact, two Lambda handlers: lambda.handler (API) and init.handler (database initialization).
rmSync('dist', { recursive: true, force: true })

await build({
  entryPoints: { lambda: 'src/lambda.ts', init: 'src/init-lambda.ts' },
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node26',
  sourcemap: true,
  minify: false,
  // Some CommonJS dependencies (mysql2) call require(); give the ESM bundle a require function.
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
})

// The init handler reads the baseline schema and migrations next to itself (dist/database).
for (const path of ['regions.sql', 'schema.sql', 'migrations']) {
  if (existsSync(`database/${path}`)) {
    cpSync(`database/${path}`, `dist/database/${path}`, { recursive: true, force: true })
  }
}

console.log('Built dist/lambda.mjs, dist/init.mjs and dist/database/')
