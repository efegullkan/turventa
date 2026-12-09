# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through GitHub's
[private vulnerability reporting](https://github.com/efegullkan/turventa/security/advisories/new) instead.
I aim to acknowledge reports within 72 hours.

## Secrets

- No credentials, API keys or connection strings are stored in this repository.
- Configuration is read from environment variables. `.env` is git-ignored, and only `.env.example`
  (placeholder values) is committed.
- The demo login documented in the README exists only in a local database created by `npm run seed`.
  The seeders refuse to run with `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` is set explicitly.
- If a secret is ever committed by mistake, rotate it at the provider first, then remove it from history.

## Built-in protections

| Concern | Mitigation |
| --- | --- |
| Cross-tenant data access | Every query is scoped by `acenta_id`, with a dedicated isolation test suite |
| Stale or revoked sessions | Role, permissions and account status are re-checked on every request; `tokenVersion` revokes old tokens |
| Weak signing secret | The API refuses to start in production with a short or placeholder `JWT_SECRET` |
| Brute force and spam | Per-endpoint rate limits (login, register, password reset, booking, reviews, uploads...) |
| Malicious uploads | Magic-byte validation, no SVG, server-generated file names, size limits and per-agency quotas |
| Token theft from the database | Reset and verification tokens are stored as SHA-256 hashes, single-use and short-lived |
| Race conditions | Row locks on seat capacity and discount usage |
| XSS through user content | `sanitize-html` on stored text, React escaping, `helmet` headers |
| Privilege escalation | Platform admins can be created only from a trusted shell, never over HTTP |
