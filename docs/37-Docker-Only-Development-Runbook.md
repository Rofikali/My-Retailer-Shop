# Docker-only development and verification

Owner environment: Windows 11 runs Docker Desktop in Linux-container mode. Use a dedicated Ubuntu 24.04 LTS development container, a PostgreSQL 16 Linux sidecar, private project network and dedicated named volumes. No Windows-native repository/toolchain execution; Windows UI may start Docker Desktop, open a container terminal/attach the agent, or view localhost browser. GitHub Actions remains separate remote Linux verification, not local execution. No assumption that the Astra client supports container attachment: verify it, or stop and report the missing capability.

## Open the Ubuntu checkout in VS Code

The VS Code Dev Container uses the Compose development service and its named Linux workspace volume. The Windows checkout supplies the Dev Container configuration. VS Code opens source from `/workspace/My-Retailer-Shop` inside Ubuntu, so Git branches and edits there are independent of files in the Windows checkout.

1. Install the VS Code **Dev Containers** extension and start Docker Desktop in Linux-container mode.
2. Open the repository folder in VS Code.
3. Choose **Dev Containers: Reopen in Container** from the Command Palette.
4. VS Code starts or attaches to the Compose services and opens `/workspace/My-Retailer-Shop`.
5. Use the integrated terminal for Git and development commands. Sign in to GitHub in VS Code if prompted so its container credential integration can authenticate Git operations.

For a fresh Linux workspace volume, run **Dev Containers: Clone Repository in Container Volume** and enter the repository URL. The workspace must be cloned into the Compose `workspace` named volume before reopening with this Compose configuration.

## Start the development environment

Use `compose.development.yaml` from the Linux checkout with an authorized Compose controller. Its development image provides Ubuntu 24.04, Node 22, pnpm 11.18.0, PostgreSQL client tools and Chromium system dependencies. The database image initializes separate owners for the development and integration databases on first startup.

Generate local credentials once in the private Linux environment used by the controller. Keep this file with the database volume across restarts. The hexadecimal passwords can be embedded in the development URLs without escaping.

```sh
(
  set -euC
  umask 077
  mkdir -p "$HOME/.config/retailshop"
  for key in ADMIN_PASSWORD DEV_PASSWORD TEST_PASSWORD SESSION_SECRET SEED_PASSWORD; do
    printf 'RETAILSHOP_%s=%s\n' "$key" "$(openssl rand -hex 32)"
  done > "$HOME/.config/retailshop/development.env"
)
```

From the approved orchestration context, start the project and attach to the development shell. The controller needs access to the Linux build context and the generated environment file. Keep the Docker socket outside the development container.

```sh
docker compose --env-file "$HOME/.config/retailshop/development.env" -f compose.development.yaml up --build -d
docker compose --env-file "$HOME/.config/retailshop/development.env" -f compose.development.yaml exec dev bash
```

The development service provides the database URLs, seed credentials and session secret. PostgreSQL listens only on the internal network. Workspace, home and database state each use a named volume. The app port is bound to host loopback.

GitHub authentication must be scoped to this repository and operations approved, injected through supported secret mechanism, not copied from host home or printed/committed. Do not pass production credentials or customer data to dev containers. Do not send secrets or real data to public PRs. Astra installation/launch procedure is tool-specific; verify official supported execution path rather than invent commands.

## In-container preflight

Run these commands only in the dedicated Ubuntu development container terminal, not PowerShell, Windows CMD or ordinary host WSL shell. OS check alone cannot prove container isolation; confirm container identity/mounts and orchestration metadata through approved Docker Desktop controls.

```bash
set -eu
uname -s
cat /etc/os-release
id
pwd
test "$(uname -s)" = Linux
test -f /etc/os-release
. /etc/os-release
test "$ID" = ubuntu
test "$VERSION_ID" = 24.04
test "$(id -u)" -ne 0
test ! -S /var/run/docker.sock
case "$PWD" in /mnt/[a-z]/*|/run/desktop/mnt/host/*) exit 1;; esac
git --version
node --version
pnpm --version
```

Verify workspace volume (not a host bind), agent execution context, no unexpected host mounts and DB service DNS. Record environment evidence without secrets. Use /workspace as a Linux named volume; if fresh, clone only within it. Do not overwrite existing work.

```bash
cd /workspace
if [ ! -d My-Retailer-Shop/.git ]; then
  git clone https://github.com/Rofikali/My-Retailer-Shop.git
fi
cd My-Retailer-Shop
git status --short
git remote -v
git fetch origin main
git rev-parse origin/main
```

If worktree dirty, preserve it and use separate worktree/branch after inspection. Never reset --hard or git clean on user work. Fetch approved PR branch before work when needed.

## Database and verification (inside development container)

Existing .env.example uses localhost; for a PostgreSQL sidecar set DATABASE_URL to the private service hostname (e.g. postgres) and TEST_DATABASE_URL to a dedicated retailshop_test database with separate test-only credentials. Use securely injected secrets or an untracked chmod 600 .env; generate session secret inside container; never copy production DB URL. Ensure distinct dev and test DB names and verify host/name safely before migration. Do not run db:generate merely to initialize; apply existing committed migrations. Ensure PostgreSQL is healthy and test DB exists; existing init SQL only runs on fresh volume. Confirm seed is synthetic and no real records.

```bash
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run test
pnpm run db:migrate
pnpm run db:seed
pnpm run test:integration
pnpm run build
pnpm exec playwright install chromium
pnpm run test:e2e
```

System browser dependencies belong in dev image, not Windows. Review playwright.config.ts before E2E; test server and database must be disposable and isolated. Start dev server inside container with loopback-only host publication when needed; do not expose to LAN/internet. Verify production container build via approved isolated builder or record blocked; GitHub four CI jobs must still pass. Capture actual exit codes; stop on failures, diagnose, fix and rerun impacted checks. Do not loosen assertions, bypass checks or substitute fake tests.

## Backup and cleanup

Use pg_dump and restore to a new disposable DB inside Linux; encrypt/protect backup artifacts, compare counts/GL totals, record evidence. Never test restore over original database. Stop only project-owned containers through authorized orchestration. Preserve workspace and data volumes by default; do not run docker system prune, compose down -v, volume rm, broad kill/purge or host filesystem commands. Disposable test cleanup only with explicit verified scope. Production deploy, migration, spend, real data, destructive actions and secrets rotation need separate owner approval.
