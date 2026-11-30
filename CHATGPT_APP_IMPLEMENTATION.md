# TEKVIX ChatGPT App — Implementation Notes

## Current branch

`feat/tekvix-chatgpt-app-mcp`

This branch is based on `main`. The production branch is not changed by this work.

## MCP endpoint added in v1

The Cloudflare Worker now routes `POST /mcp` to a stateless JSON-RPC MCP endpoint using the Streamable HTTP request/response pattern.

The first version deliberately exposes only public or low-risk business workflows:

| Tool | Purpose | Effect |
|---|---|---|
| `tekvix_list_services` | List the public service catalogue | Read-only |
| `tekvix_get_service_details` | Read details for one service | Read-only |
| `tekvix_submit_request` | Submit an initial consultation/service request after the user explicitly asks | Creates an order/request record; does not charge or start generation |
| `tekvix_track_request` | Read the status of an order using its request ID | Read-only; returns no contact details |

The endpoint responds to MCP `initialize`, `ping`, `tools/list`, and `tools/call`. GET is not used for a legacy SSE stream; this endpoint is POST-only.

### Important operational dependency

The request-submission and tracking tools need the existing Supabase-backed Worker configuration to be available:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- the existing `orders` table and its columns

The current connected Supabase project named `TEKVIX` was observed as `INACTIVE` during the initial review. Until it is restored and its schema/secrets are verified, the request and tracking tools return a clear unavailable error. The MCP service catalogue and service-details tools do not require the database.

## What is not enabled yet

This branch is an integration foundation, not a completed full production app. The following must be built and verified before they can be exposed as ChatGPT tools:

1. **Real customer authentication** — the current website profile modal simulates email/Google sign-in in the browser. It is not a trusted identity provider and must not be used to authorize private account actions.
2. **OAuth 2.1 for ChatGPT** — needed to bind a ChatGPT user's session to their TEKVIX account and authorize account-specific actions.
3. **Wallet and immutable credit ledger** — server-side balance checks, atomic debit/refund operations, idempotency keys, and an auditable transaction log.
4. **Generation jobs and provider adapters** — separate integrations for image, video, music, speech/dubbing, and text; queueing, status polling, output storage, and failure refunds.
5. **MCP app UI resources** — an interactive ChatGPT view for account balance, generation forms, job progress, and generated files.
6. **Payment integration** — a confirmed payment provider, webhook signature verification, reconciliation, and credit issuance.
7. **Production tests and deployment** — Worker build/type-check, MCP protocol tests, authentication tests, wallet concurrency tests, and an isolated staging deployment.

Do not expose private profile/history/balance tools or paid generation tools until OAuth and the credit ledger are implemented and tested.

## Security rules

- Never commit Supabase service-role/secret keys, Gemini keys, Telegram bot tokens, payment secrets, or OAuth client secrets.
- Keep service-role access on the Worker only.
- Public request creation is rate-limited per Worker isolate as a best-effort guard; add a Cloudflare Rate Limiting binding / Turnstile or another distributed abuse control before broad public launch.
- A submitted request is a consultation/order inquiry only. It does not confirm a price, collect money, consume credits, or start production.
- Order tracking returns only the request ID, service, status, and timestamp. It must not search by phone number, email, or Telegram handle.
- Never trust user-editable profile metadata as authorization. Enforce ownership from a verified auth token on the server and RLS/database policies.

## Suggested delivery sequence

1. Restore and verify the TEKVIX Supabase project; inspect the actual production schema before applying migrations.
2. Implement Supabase Auth or another trusted identity provider, then OAuth 2.1 for ChatGPT.
3. Add wallet tables and atomic database functions/RPCs; test concurrent debits and refunds.
4. Add generation providers and a durable job queue; connect R2 (or another private object store) for outputs.
5. Add MCP account, wallet, generation, and history tools behind OAuth scopes.
6. Add the ChatGPT UI resource and test on an eligible ChatGPT web workspace.
7. Stage, verify, then publish. Keep `main` unchanged until all checks pass.

## Connecting after deployment

The production connection URL will be:

`https://tekvix.ir/mcp`

Do not connect this branch URL to a production workspace until the branch is deployed to an isolated staging Worker and its tools have been security-tested.
