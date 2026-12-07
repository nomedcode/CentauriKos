import { handle } from 'hono/aws-lambda'
import { closePool } from '#/db/pool.ts'
import { createApp } from './app.ts'

const handleRequest = handle(createApp())

/**
 * AWS Lambda entry point (API Gateway HTTP API, Function URL or ALB).
 * The pool is closed after every invocation: a frozen Lambda would otherwise keep
 * idle connections open and Aurora Serverless v2 could never auto-pause.
 */
export const handler: typeof handleRequest = async (event, context) => {
  try {
    return await handleRequest(event, context)
  } finally {
    await closePool()
  }
}
