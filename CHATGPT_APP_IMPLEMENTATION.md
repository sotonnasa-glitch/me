# TEKVIX ChatGPT App — Implementation Notes

## Current branch

`feat/tekvix-chatgpt-app-mcp`

This branch is based on `main`. The production branch is not changed by this work.

## Product rule: owner approval before ChatGPT access

TEKVIX access is controlled manually by the site owner.

1. A customer visits the TEKVIX website and submits a registration/access request.
2. The request appears in the website admin panel as **pending**.
3. The owner reviews the customer and explicitly approves or rejects the request from the website.
4. Only an approved customer can connect their TEKVIX account to the ChatGPT app and use customer-only tools.
5. The Worker checks approval on the server for every protected MCP call. Hiding buttons in the UI is not an access-control mechanism.
6. If access is revoked in the website, protected ChatGPT actions stop working on the next authorization check.

No customer receives automatic access merely by opening the ChatGPT app, creating a profile in the browser, or knowing an order/request ID.

## No wallet or payment in this phase

Wallets, credits, balances, charging, payment integrations, and credit ledgers are **out of scope for the initial release**. Do not add wallet fields, wallet UI, credit checks, or payment flows now.

The owner may approve a customer on the website without issuing credits. Any service price or commercial arrangement is handled separately by the owner. Generation must not be described as paid, prepaid, or credit-based in this phase.

## MCP endpoint added in v1

The Cloudflare Worker routes `POST /mcp` to a stateless JSON-RPC MCP endpoint using the Streamable HTTP request/response pattern.

The first version exposes only public or low-risk business workflows:

| Tool | Purpose | Effect |
|---|---|---|
| `tekvix_list_services` | List the public service catalogue | Read-only public information |
| `tekvix_get_service_details` | Read details for one service | Read-only public information |
| `tekvix_submit_request` | Submit an initial consultation/service request after explicit user intent | Creates an inquiry; does not charge or start generation |
| `tekvix_track_request` | Read limited status using a request ID | Read-only; no contact details |

These are integration foundations only. They do **not** yet grant an approved customer access to production/generation features.

The endpoint responds to MCP `initialize`, `ping`, `tools/list`, and `tools/call`. GET is not used for a legacy SSE stream; this endpoint is POST-only.

## Required work before customer access

1. **Real customer authentication on the website.** Replace the simulated browser-only email/Google sign-in with a trusted identity provider (preferably Supabase Auth after the project is restored and inspected).
2. **Website approval controls.** Add a durable customer access state such as `pending`, `approved`, or `rejected`, editable only by an authenticated site administrator. Keep an audit trail of approval/revocation.
3. **OAuth 2.1 for ChatGPT.** Bind the ChatGPT session to the same verified TEKVIX customer identity. Do not authorize using an email address or profile metadata supplied by the client.
4. **Server-side approval enforcement.** Validate the OAuth token and check the customer's current approval state on every protected MCP call. Deny pending, rejected, revoked, expired, or unverifiable sessions by default.
5. **Generation jobs and provider adapters.** Only after approval enforcement is tested, integrate image, video, music, speech/dubbing, and text providers, with job status and private output storage.
6. **MCP app UI resources.** Add customer-facing service forms, progress, and generated-file views. The UI must reflect server authorization but must never replace it.
7. **Staging tests and deployment.** Test registration, approve/reject/revoke, OAuth identity binding, unauthorized calls, and approved calls in an isolated staging deployment before launch.

## Important operational dependency

The request-submission and tracking tools need the existing Supabase-backed Worker configuration:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- the actual `orders` table and its verified columns

The connected Supabase project named `TEKVIX` was observed as `INACTIVE` during the initial review. Recheck its current status before using it. Inspect the live schema before applying any migration; do not assume the checked-in SQL exactly matches the hosted database.

## Security rules

- Never commit Supabase service-role/secret keys, Gemini keys, Telegram bot tokens, or OAuth client secrets.
- Keep service-role access on the Worker only.
- Public request creation is rate-limited per Worker isolate as a best-effort guard; add a Cloudflare Rate Limiting binding / Turnstile or another distributed abuse control before broad public launch.
- A submitted inquiry does not approve the customer, confirm a price, collect money, consume credits, or start production.
- Order tracking returns only the request ID, service, status, and timestamp. It must not search by phone number, email, or Telegram handle.
- Never trust user-editable profile metadata as authorization. Enforce ownership from a verified auth token and current server-side approval state.
- Default to deny when identity, approval status, or database checks are unavailable.

## Delivery sequence

1. Recheck and restore the TEKVIX Supabase project if needed; inspect the actual hosted schema first.
2. Implement trusted website customer authentication and the site-admin approval/rejection/revocation workflow.
3. Implement OAuth 2.1 and server-side approved-customer checks for ChatGPT.
4. Test that pending/rejected/revoked customers cannot call protected tools and approved customers can.
5. Integrate the selected generation providers and job queue; keep this independent of any wallet or payment system.
6. Add ChatGPT UI resources and deploy to isolated staging for end-to-end testing.
7. Publish only after owner review. Keep `main` unchanged until all checks pass.

## Connecting after deployment

The production connection URL is:

`https://tekvix.ir/mcp`

Do not connect this branch URL to a production workspace until the branch is deployed to an isolated staging Worker and its tools have been security-tested.
