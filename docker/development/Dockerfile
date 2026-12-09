FROM postgres:16-alpine AS database
COPY init-databases.sh /docker-entrypoint-initdb.d/10-retailshop.sh

FROM node:22.23.5-bookworm-slim AS node
RUN npm install --global pnpm@11.18.0

FROM ubuntu:24.04 AS development
COPY --from=node /usr/local/ /usr/local/
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      build-essential ca-certificates curl git postgresql-client python3 ripgrep \
    && pnpm dlx playwright@1.62.1 install-deps chromium \
    && rm -rf /var/lib/apt/lists/* \
    && install -d -o ubuntu -g ubuntu /workspace /home/ubuntu/.cache
USER ubuntu
WORKDIR /workspace
CMD ["sleep", "infinity"]
