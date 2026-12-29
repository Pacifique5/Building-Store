# Deploy Murakaza Neza Building Store

The shop runs on one Ubuntu server as four Docker containers:

- `traefik` — public HTTP and HTTPS, Let's Encrypt certificates
- `frontend` — Next.js shop
- `backend` — NestJS API
- `db` — PostgreSQL

GitHub is the source of truth. A push to `main` runs `.github/workflows/deploy.yml`, which signs in to the server and runs `deploy/deploy.sh`.

The shop address is `https://102.202.208.58`.

## What was prepared in the repository

- `backend/Dockerfile` builds the NestJS API and runs Prisma migrations on start
- `frontend/Dockerfile` builds the Next.js shop
- `docker-compose.yml` starts Traefik, the frontend, the backend, and PostgreSQL
- `deploy/traefik/traefik.yml` turns on HTTPS and the Let's Encrypt short-lived certificate for the server IP
- `deploy/setup-server.sh` installs Docker, the firewall, Fail2ban, swap, and the first deployment
- `deploy/deploy.sh` pulls `main` from GitHub and rebuilds the containers
- `.env.example` lists the server settings. The real `.env` stays only on the server

## Server access

```powershell
ssh build-store-admin@102.202.208.58
```

## First install on the server

These commands need sudo. They install the tools, clone the GitHub repository, create the server secrets, and start the containers.

```bash
ssh build-store-admin@102.202.208.58
sudo apt-get update
sudo apt-get install -y git
sudo git clone https://github.com/Pacifique5/Building-Store.git /opt/building-store
sudo bash /opt/building-store/deploy/setup-server.sh
```

If the repository is already cloned:

```bash
sudo bash /opt/building-store/deploy/setup-server.sh
```

The setup script prints the shop username and password the first time it creates `/opt/building-store/.env`. Keep that file private.

## GitHub deployment secrets

In the GitHub repository, open Settings → Secrets and variables → Actions, and add:

- `SERVER_HOST` = `102.202.208.58`
- `SERVER_USER` = `build-store-admin`
- `SERVER_SSH_KEY` = the private deploy key that can sign in as `build-store-admin`

After those secrets exist, every push to `main` redeploys the shop. The workflow signs in over SSH and runs `bash /opt/building-store/deploy/deploy.sh`.

Manual redeploy on the server:

```bash
bash /opt/building-store/deploy/deploy.sh
```

## Useful checks

```bash
cd /opt/building-store
docker compose ps
docker compose logs -f traefik
docker compose logs -f backend
docker compose logs -f frontend
```

## Certificates

Traefik listens on ports 80 and 443. Port 80 answers the Let's Encrypt challenge and then redirects to HTTPS. Because the shop is opened by IP address, Traefik requests a Let's Encrypt short-lived IP certificate and renews it automatically. That same certificate is also the default certificate, because a browser opening an IP address often sends no server name.

## Firewall and ports

`deploy/setup-server.sh` already opens the ports on the server firewall:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 222/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 60124/udp
sudo ufw status
```

TCP 80 and 443 are the shop. TCP 22 and 222 are SSH. UDP 60124 is the Strettch Cloud web console. On this host, Strettch Cloud has no separate cloud firewall: opening the ports with `ufw` is enough.

## Sudo for build-store-admin

`build-store-admin` is already in the `sudo` group. `sudo` asks for that user's password.

To let that account run administrative commands without a password, sign in as root and run:

```bash
echo 'build-store-admin ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/build-store-admin
chmod 440 /etc/sudoers.d/build-store-admin
visudo -cf /etc/sudoers.d/build-store-admin
```

GitHub deploys do not need sudo. They sign in as `build-store-admin` and use Docker.

## Data

PostgreSQL data lives in the Docker volume `building-store_pgdata`. Rebuilding the containers keeps that volume. Do not run `docker compose down -v` unless the shop data should be deleted.
