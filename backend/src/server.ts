import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { relative } from 'node:path'
import { env } from '#/config/env.ts'
import { localUploadRoutes } from '#/modules/uploads/local-upload.routes.ts'
import { createApp } from './app.ts'

/**
 * Local development server. In production the same app runs on Lambda (src/lambda.ts),
 * uploads go to S3 and /uploads/* is served by CloudFront.
 */
const app = createApp()

if (env.STORAGE_DRIVER === 'local') {
  app.route('/api/uploads/local', localUploadRoutes)
  app.use(
    '/uploads/*',
    serveStatic({
      root: relative(process.cwd(), env.UPLOADS_DIR),
      rewriteRequestPath: (path) => path.replace(/^\/uploads/, ''),
    }),
  )
}

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`)
})
