import { handle } from 'hono/aws-lambda'
import { createApp } from './app.ts'

/** AWS Lambda entry point (API Gateway HTTP API, Function URL or ALB). */
export const handler = handle(createApp())
