# Website container

Static site served by Caddy on plain HTTP :8080, non-root (uid 65532), read-only root filesystem friendly.
TLS (and so the HSTS header being meaningful) comes from the reverse proxy in front.

## Build

    docker build -f deploy/Dockerfile -t embermesh-website:dev .

`npm ci` runs with `--ignore-scripts`; none of the dependencies needs an install script.

## Run locally

    docker run --rm --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges \
      -p 127.0.0.1:8080:8080 embermesh-website:dev
    curl -sI http://127.0.0.1:8080/

## Deploy (owner)

1. CI publishes `ghcr.io/embermesh-rs/website`; take the digest from the job summary
   (or `docker buildx imagetools inspect ghcr.io/embermesh-rs/website:<tag>`). Deploy by digest, not by tag.
2. In `deploy/stack.yml` replace `sha256:REPLACE` with that digest, and `REPLACE_WITH_PROXY_NETWORK` with your proxy's overlay network.
3. Add your ingress labels (commented Traefik example included) for embermesh.dev.
4. `docker stack deploy -c deploy/stack.yml website`

### Swarm caveats (checked on a single-node swarm)

- `docker stack deploy` prints `Ignoring unsupported options: security_opt`. `no-new-privileges` is
  therefore **not** applied in Swarm (the task shows `NoNewPrivs: 0`). It still applies with `docker compose` / `docker run`.
  The other hardening is applied: read-only root, uid 65532, `cap_drop: ALL` (CapEff is zero).
- The short `tmpfs:` list is dropped silently, with no warning, which leaves `/tmp` read-only. The stack
  uses the long `volumes: - type: tmpfs` form instead. Its `size` must be an integer in bytes (`16m` is rejected).

## Repository settings

Every push to `main` or `dev` (and every `v*` tag) publishes an image to GHCR after CI passes. Enable branch
protection on `main` and `dev` (required reviews and the `check` status) so that only reviewed code can be published.

## Behaviour

- Only GET and HEAD; anything else returns 405. Unknown paths return `404.html` with status 404. No directory listing.
- `/assets/*` (content-hashed) is cached for one year, immutable. `/screens/*` and `/fonts/*` are not
  content-hashed, so they get `max-age=86400, must-revalidate`. Everything else is `no-cache`.
- Security headers (CSP, Permissions-Policy, HSTS without preload, COOP, CORP, nosniff, Referrer-Policy)
  are set in `Caddyfile`, also on the 404 page and on every other error response (e.g. 405).
- Base images are pinned by digest in `Dockerfile`; update tag and digest together.
