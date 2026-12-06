import { build } from 'esbuild'

await build({
  entryPoints: ['src/lambda.ts'],
  outfile: 'dist/lambda.mjs',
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

console.log('Built dist/lambda.mjs')
