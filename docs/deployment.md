# Deployment (AWS)

Production is a **serverless modular monolith**, provisioned by Terraform and deployed by GitHub Actions. Step-by-step runbook (bootstrap, GitHub settings, deploy, destroy, restore): [operations.md](operations.md). Costs: [cost-estimation.md](cost-estimation.md).

```
browser ──HTTPS──► CloudFront ─┬─ default     ──► S3 frontend bucket (OAC) + CloudFront Function (SPA → /index.html)
                               ├─ /api/*      ──► API Gateway HTTP API ($default catch-all) ──► Lambda alias "live"
                               └─ /uploads/*  ──► S3 media bucket (OAC)
browser ──presigned POST──► S3 media bucket (CORS: CloudFront origin only)

Lambda (private subnets, 2 AZs, no internet) ──3306/TLS──► Aurora Serverless v2 MySQL (0–2 ACU, auto-pause 300 s)
                                             └─443──► S3 gateway endpoint ──► media bucket
```

## Components

| Piece | Where | Notes |
| --- | --- | --- |
| API | Lambda `centaurikos-api` (`dist/lambda.mjs`, handler `lambda.handler`) | Node.js 26, arm64, 1024 MB, 29 s timeout, alias `live`. One function for every route. |
| DB init | Lambda `centaurikos-db-init` (`dist/init.mjs`, handler `init.handler`) | No trigger, no URL. Invoked by `deploy.sh`: app user, baseline schema, migrations, seed. 900 s timeout. |
| Database | Aurora MySQL 3.08+ (MySQL 8.0 compatible), `db.serverless`, one writer | Aurora Standard storage, encrypted, `require_secure_transport=ON`, backup retention 1 day, not public. |
| Frontend | S3 + CloudFront | Hashed `assets/` cached for a year; `index.html` revalidated and invalidated on deploy. |
| Uploads | S3 media bucket | Browser uploads directly (presigned POST, 10 min, 5 MB, content type locked). Served at `/uploads/*`. |
| Monitoring | CloudWatch dashboard `centaurikos<suffix>`, 4 alarms → SNS email | Logs kept 7 days. |

## Terraform layout

Two roots with separate state in one S3 bucket (`centaurikos-tfstate-<account><suffix>`, native lockfile, versioned):

- `infra/bootstrap` (persistent, applied once from a maintainer's machine): state and backup buckets, GitHub OIDC provider (reused if the account has one), deploy role, SSM secrets, alert topic, budget.
- `infra/application` (ephemeral, applied by `deploy.sh`, destroyed by `destroy.sh`): VPC, subnets, route table, S3 gateway endpoint, security groups, Aurora, buckets, CloudFront, HTTP API, both Lambdas and their roles, log groups, dashboard, alarms.

All resources carry `Project=CentauriKos`, `Environment=demo`, `ManagedBy=Terraform`. Providers are pinned (`aws ~> 6.75`) and `.terraform.lock.hcl` is committed for Linux, macOS and Windows.

`<suffix>` is `NAME_SUFFIX` (Terraform `name_suffix`): empty for the original stack, or something like `-jkt` so a second stack in another region can share the account. It is appended to the bucket, IAM role and policy names and the other account-wide names. See [operations.md](operations.md#stack-kedua-di-region-lain).

## Release ownership

Terraform owns that the Lambda functions exist and how they are configured (VPC, memory, timeout, roles). `scripts/deployment/deploy.sh` owns their **code**, their **environment variables** and the **`live` alias**. Terraform ignores those attributes, so an infrastructure apply never overwrites a release or its secrets. Every deploy publishes an immutable Lambda version; API Gateway calls the alias, so a rollback is one `update-alias` call.

## Secrets

| Secret | Stored | Reaches |
| --- | --- | --- |
| JWT secret, DB app password | SSM SecureString `/centaurikos/demo/*` | Lambda environment (set by `deploy.sh`) |
| DB master password | SSM | Aurora (Terraform write-only argument) and the init Lambda's invocation payload; never in Lambda configuration |
| Admin and demo passwords | SSM | Init Lambda payload; only hashes are stored in the database |

Secrets are generated with ephemeral resources and written with write-only arguments, so they are **not** in Terraform state or plan files. They are visible to anyone who can read the Lambda configuration (`lambda:GetFunctionConfiguration`) or the SSM parameters, which in practice means the account's administrators and the deploy role. The functions cannot call SSM at runtime: there is no NAT and no interface endpoint, so values are injected at deploy time. In CI every value read from SSM is masked.

## Application settings in Lambda

`APP_ORIGIN` (CloudFront URL), `DEMO_MODE=1`, `JWT_SECRET`, `DB_HOST`/`DB_PORT`/`DB_NAME`, `DB_USER=kost_app` (SELECT/INSERT/UPDATE/DELETE only, `REQUIRE SSL`), `DB_PASS`, `DB_CONNECTION_LIMIT=1`, `DB_SSL=1`, `STORAGE_DRIVER=s3`, `S3_BUCKET`, `NODE_OPTIONS=--enable-source-maps`. `DOKU_*` stays empty: payments use demo mode.

Inside Lambda the backend always connects with TLS (Amazon RDS CA bundled in the build), opens at most one connection, and **closes the pool after every invocation** so that a frozen Lambda never holds a connection that would keep Aurora awake. The first request after Aurora has paused takes about 15 s (resume); the connect timeout is 20 s and the API timeout 29 s.

## Networking limits

The VPC has no internet gateway and no NAT gateway. Lambda can reach Aurora and S3 (gateway endpoint, restricted to the media bucket), and nothing else. Consequences:

- DOKU QRIS stays in the code but cannot be called from this deployment; payments run in **demo mode** (simulated, clearly labelled in the UI).
- Any future feature that calls a public API (email, maps, payment providers) needs an infrastructure review first (NAT gateway or an interface endpoint has a monthly cost).

## Edge behaviour

- SPA routing is a CloudFront Function on the default behavior only. There is no distribution-wide error rewrite, so API responses (401, 403, 404, 422, 500) reach the browser unchanged as JSON.
- `/api/*`: caching disabled, all methods, every viewer header except `Host` forwarded (including `Authorization`).
- The HTTP API's own `execute-api` URL also stays reachable (turning it off requires a custom domain). The same throttling (stage defaults, 20 req/s, burst 40) and the app's JWT auth apply on both paths.

## Build artifacts

```bash
cd backend && npm ci && npm run build      # dist/lambda.mjs, dist/init.mjs (+ maps), dist/database/{regions,schema}.sql, migrations/
cd frontend && npm ci && npm run build     # frontend/dist
```

The bundles contain every dependency (AWS SDK, mysql2, the RDS CA profile, the demo fixture). The init function reads the SQL files next to itself; it never needs the repository.
