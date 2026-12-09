# Release and operations

## Data and traffic

Learner gameplay and scoring run in the browser. Build output contains the site assets and a single Worker module. The hosted asset responses advertise cache lifetimes, and gameplay does not need a database or an account. The resource API stores submissions, decisions and short-lived rate-limit records in a private object bucket. The Node release uses local disk and runs the same request handler.

The anonymous intake applies a five-per-hour submission limit per network address. The quota store uses a salted hourly digest in place of a raw address. Attachments and request bodies have size caps. Access to the queue and attachment downloads requires a reviewer key. Downloads use a binary attachment response. Approval does not change public content.

## Configuration

- `PORT` controls the local listening port. The default is `4173` on `127.0.0.1`.
- `ARENA_DATA_DIR` chooses the local data directory. The default is `.arena/local`.
- Offline profiles are enabled by the default loopback server. User records, streak dates and discussions are stored under the local data directory. Use a dedicated data directory to run separate local installations.
- `ARENA_BIND` optionally changes the bind address, and `ARENA_ORIGIN` sets its public HTTPS origin behind a reverse proxy. The disk-backed runnable release is for local usage or a single instance. Serve it behind TLS if exposing it to a wider network.
- `ARENA_REVIEW_DIGEST` accepts the lowercase SHA-256 digest of a random key for a hosted Worker or Node process. Distribute the key privately. Never commit it. Running locally without this variable generates the key into the ignored data directory.
- OpenAI Sites uses the `BUCKET` R2 binding in `.openai/hosting.json`. If runtime secret management is unavailable, build with `ARENA_SITE_KEY_FILE` pointing to an ignored file holding a random reviewer key. The build embeds its digest and excludes the key itself. Rotate by building with a new key. Protect the local copy and restrict staff access.
- Set `ARENA_SITE_ENABLE_IDENTITY=1` only when building for OpenAI Sites dispatch. Hosted sign-in uses the platform identity. An ordinary Node server does not trust incoming identity headers.
- To enable Google login, configure a Google OAuth **Web application** client with the exact browser origin and production audience. Pass the public ID through `ARENA_GOOGLE_CLIENT_ID` for Node or `ARENA_GOOGLE_CLIENT_FILE` for Sites builds. Set a separately generated random value via `ARENA_SESSION_KEY` or `ARENA_SESSION_KEY_FILE`. The Google client secret is unnecessary for the Identity Services ID-token flow. Keep the session key private.
- The public privacy page is available at `/privacy.html`. Google’s identity-only flow requests no Gmail scopes.

## Release checks

1. Run the core, API and browser suites. Run the Worker build.
2. Check the production home page from a fresh anonymous context. Start an episode and load the resource locker. Check `GET /api/health` and verify that an anonymous caller cannot read the queue.
3. Use a synthetic text file for an intake and reviewer check. Remove live test material under the operator's data-retention policy.
4. To roll back, deploy the previous verified Worker artifact. Review decisions and uploaded objects remain in storage.

## Operating at larger scale

The launch architecture keeps learner traffic independent of resource uploads. Capacity at one million users has yet to be measured. At public operating scale, record traffic profiles and use provider dashboards to measure cache hit rate, latency, error rate, storage growth and intake limits. Set an object lifecycle or an equivalent operator-managed retention procedure for the `quota/` prefix and an editorial retention period for submissions. Decide the retention period with the team before making an associated public promise. Use a gateway or platform rate limit for distributed abuse and per-editor identity before expanding access beyond a small editorial team.
