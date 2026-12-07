# Local development image. Production runs dist/lambda.mjs on AWS Lambda (see docs/deployment.md).
FROM node:26-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

EXPOSE 8080
CMD ["sh", "-c", "npm run migrate && npm run seed && npm run dev"]
