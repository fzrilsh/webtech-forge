# Stage 1: Build Go Runner
FROM golang:1.25-alpine AS runner-builder
WORKDIR /build
COPY workers/eval-react/runner/go.mod workers/eval-react/runner/go.sum* ./
COPY workers/eval-react/runner/main.go ./
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/eval-react-runner .

# Stage 2: Pre-warmed Node 22 + React 19 + Vitest + RTL + MSW
FROM node:22-alpine

RUN deluser --remove-home node 2>/dev/null || true \
    && addgroup -g 1000 app \
    && adduser -D -u 1000 -G app app

WORKDIR /opt/react-base
COPY workers/eval-react/react-base/package.json workers/eval-react/react-base/vitest.config.ts workers/eval-react/react-base/setupTests.ts ./
RUN npm install --no-audit --no-fund && npm cache clean --force

COPY content /app/content
COPY --from=runner-builder /out/eval-react-runner /usr/local/bin/eval-react-runner
RUN chown -R app:app /opt/react-base /app/content /usr/local/bin/eval-react-runner

USER app
ENTRYPOINT ["/usr/local/bin/eval-react-runner"]
