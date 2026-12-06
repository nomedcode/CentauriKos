# Deployment (AWS Lambda + Aurora + S3)

The backend is one Lambda function. The frontend is a static build. CloudFront puts both behind one domain, so the browser never needs CORS for the API.

```
CloudFront (https://kos.example.com)
├── /api/*      → Lambda function URL or API Gateway HTTP API (backend)
├── /uploads/*  → S3 bucket (uploaded images, key prefix "uploads/")
└── default     → S3 bucket or other static hosting (frontend/dist)
```

## 1. Build the backend

```bash
cd backend
npm ci
npm run typecheck && npm test
npm run build              # → dist/lambda.mjs (+ source map)
```

- **Runtime:** Node.js 26.x. **Handler:** `lambda.handler`. **Architecture:** arm64 or x86_64; the bundle is pure JavaScript.
- Upload `dist/lambda.mjs` as the function code (zip it, or use your IaC tool). It bundles every dependency, including the AWS SDK.
- Suggested settings: 512–1024 MB memory, 15–30 s timeout (DOKU calls time out after 20 s).
- `src/lambda.ts` uses `hono/aws-lambda`, which accepts API Gateway (REST and HTTP API), Function URL and ALB events.
- Set `NODE_OPTIONS=--enable-source-maps` for readable stack traces.

## 2. Database (Aurora Serverless v2, MySQL 8 compatible)

1. Create the cluster in private subnets. Put the Lambda function in the same VPC, with a security group allowed on port 3306.
2. Create the schema once, from a machine that can reach the cluster:

   ```bash
   mysql -h <endpoint> -u <user> -p <db> < backend/database/regions.sql
   mysql -h <endpoint> -u <user> -p <db> < backend/database/schema.sql
   ```

3. Create the admin (and demo data if `DEMO_MODE=1`) by running the seed locally against the cluster, e.g. through a bastion or SSM tunnel:

   ```bash
   cd backend
   DB_HOST=<endpoint> DB_PORT=3306 DB_NAME=... DB_USER=... DB_PASS=... DB_SSL=1 \
   JWT_SECRET=... STORAGE_DRIVER=s3 S3_BUCKET=... AWS_REGION=... \
   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed
   ```

4. Connections:
   - Each Lambda instance keeps its own pool. Set `DB_CONNECTION_LIMIT=1` or `2`.
   - Use **RDS Proxy** in front of Aurora when traffic grows. The app uses client-side parameter binding (no server-side prepared statements), so connections are not pinned.
   - `DB_SSL=1` enables TLS with the bundled Amazon RDS CA.
   - Each connection runs `SET time_zone = '+00:00'` (the app is UTC only; Aurora's default is UTC too). The cluster time zone doesn't affect the app.
   - If the cluster can scale to 0 ACU, the first request after idle can take a few seconds. The connect timeout is 20 s.

Schema changes have no migration tool: apply the same `ALTER` you put in `schema.sql` (see [setup.md](setup.md#database)).

## 3. Uploads bucket (S3)

1. Create a private bucket. CloudFront reads it through Origin Access Control.
2. Add CORS so browsers can POST uploads directly:

   ```json
   [
     {
       "AllowedOrigins": ["https://kos.example.com"],
       "AllowedMethods": ["POST"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

3. Give the Lambda role `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on `arn:aws:s3:::<bucket>/uploads/*`. Presigned POSTs are signed with the role's credentials.
4. Set `STORAGE_DRIVER=s3`, `S3_BUCKET=<bucket>`. `AWS_REGION` is provided by Lambda.

Browsers upload straight to S3, so image size isn't limited by Lambda's 6 MB request limit. The API only checks the first bytes of each file.

## 4. CloudFront

| Behavior | Origin | Notes |
| --- | --- | --- |
| `/api/*` | Lambda function URL / API Gateway | Caching disabled. Forward all query strings and the `Authorization` and `Content-Type` headers (origin request policy `AllViewerExceptHostHeader` works). Allow all HTTP methods. |
| `/uploads/*` | Uploads bucket (OAC) | Cache freely: file names are random and never reused. |
| default | Frontend bucket | SPA: return `/index.html` for 403/404 so client routes like `/console/owner/properties` work. |

## 5. Environment variables (Lambda)

| Variable | Value |
| --- | --- |
| `APP_ORIGIN` | `https://kos.example.com` |
| `JWT_SECRET` | 32+ random characters (`openssl rand -hex 32`). Keep it in Secrets Manager or SSM, not in code. Changing it signs everyone out. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Aurora writer or RDS Proxy endpoint |
| `DB_CONNECTION_LIMIT` | `1` or `2` |
| `DB_SSL` | `1` |
| `STORAGE_DRIVER`, `S3_BUCKET` | `s3`, bucket name |
| `DEMO_MODE` | empty in production |
| `DOKU_MODE`, `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, `DOKU_PRIVATE_KEY`, `DOKU_MERCHANT_ID`, `DOKU_TERMINAL_ID`, `DOKU_POSTAL_CODE` | DOKU SNAP credentials (see `.env.example`) |
| `DOKU_NOTIFICATION_URL` | Optional; defaults to `APP_ORIGIN/api/payments/doku-notify`. Register this URL with DOKU. |

`ADMIN_EMAIL`/`ADMIN_PASSWORD` are only used by `npm run seed`. The app checks the environment on cold start and fails with a clear message if something required is missing.

## 6. Frontend

```bash
cd frontend && npm ci && npm run build   # → frontend/dist
```

Upload `dist/` to the frontend bucket. The app calls relative URLs (`/api/...`, `/uploads/...`), so it needs no configuration as long as CloudFront serves everything from one domain.

## Checklist after deploying

- `GET https://kos.example.com/api/config` returns JSON.
- Sign in as the admin and open the dashboard.
- As an owner, upload a kos photo. It should show up under `/uploads/properties/...`.
- Run a DOKU sandbox payment and confirm the booking becomes **Lunas**, through the callback or polling.
