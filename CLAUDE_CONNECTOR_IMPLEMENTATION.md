# TEKVIX Claude Connector — implementation plan

## Product goal

Publish **TEKVIX** as a discoverable remote MCP connector in the Claude Connectors Directory. A customer should be able to search for “TEKVIX” in the directory, open its listing, and connect without manually entering a server URL.

This is a Claude-first integration. The MCP service should remain provider-neutral so other assistants can be supported later through their own connection and review processes.

## Current repository state (2026-11-30)

- Repository: `sotonnasa-glitch/me`
- Working branch: `feat/tekvix-chatgpt-app-mcp`
- Draft PR: [#16](https://github.com/sotonnasa-glitch/me/pull/16)
- Worker: `src/worker.ts`
- MCP endpoint path: `POST /mcp`
- Proposed public URL after a separate staging deployment: `https://tekvix.ir/mcp`
- The production branch must remain unchanged until the owner approves release.

### Implemented foundation

- Stateless Streamable HTTP MCP JSON-RPC endpoint.
- Service catalogue and service-details tools.
- Tool titles and MCP annotations.
- Smoke tests for initialize, notifications, tool listing, read-only service calls, and error responses.
- Cloudflare Worker routing for `/mcp`.

### Security restriction added in this branch

Until OAuth and owner-approved customer access are implemented and tested, the public MCP surface exposes **only**:

- `tekvix_list_services` — public, read-only catalogue.
- `tekvix_get_service_details` — public, read-only service information.

The following tools remain hidden from `tools/list` and are rejected by `tools/call`:

- `tekvix_submit_request`
- `tekvix_track_request`

This is intentional. The earlier unauthenticated write and tracking surface must not be published. Listing a tool as hidden is not a substitute for server-side authorization; the Worker rejects calls to hidden tools as well.

## Required work before a production directory submission

### 1. Restore and inspect the existing TEKVIX Supabase project

Project: `jwppdvxyeuqbdcljzybj`

Its status was checked on 2026-11-30 and is `INACTIVE`. Do not restore or create a database branch until the owner has reviewed any quoted cost. After it is active:

- Inspect the live schema and migrations; do not assume checked-in SQL matches hosted tables.
- Confirm the existing Auth configuration and allowed redirect URLs.
- Confirm a safe email sign-in method and email delivery configuration.
- Keep service-role credentials only in Worker secrets.

### 2. Implement trusted customer identity

The current website's customer email sign-in is a client-side simulation and is not an identity provider. It must not be used for authorization.

Use a verified Supabase Auth identity (or another trusted identity provider). A client-supplied email, form field, profile metadata, or request ID must never establish identity.

### 3. Implement owner-managed app access

Create a durable access record tied to a verified customer identity, with states:

- `pending`
- `approved`
- `rejected`
- `revoked`

Only the authenticated website administrator may change the state. Record who changed it and when. A revoked or unverifiable customer must be denied by default.

### 4. Implement OAuth 2.1 for the remote MCP connector

Before authenticated customer tools are exposed:

- Implement the MCP OAuth discovery and authorization flow required by the current MCP authorization specification.
- Use Authorization Code with PKCE (S256).
- Validate exact redirect URIs, client identity, resource/audience, expiry, and token scope.
- Validate the bearer token and re-check the customer's current approval state on every protected MCP call.
- Support revocation and fail closed when identity, database, or approval checks are unavailable.
- Do not use shared owner credentials for all customers.

The authorization server design must be reviewed against the current MCP and Anthropic connector documentation before implementation. Do not invent discovery metadata or advertise endpoints that do not exist.

### 5. Re-enable private customer tools only after authorization tests

Once OAuth and approval checks are working:

- Expose request submission only to approved authenticated customers.
- Expose request tracking only to the verified owner of that request, never by request ID alone.
- Keep private contact details out of tool results.
- Keep wallet, credits, balance, ledger, payment, and automatic charging completely out of scope.
- Submitting an inquiry must not start image, video, music, or speech generation.

### 6. Production hardening and staging

- Deploy to an isolated staging Worker, not production.
- Verify HTTPS and the actual public endpoint from outside Cloudflare.
- Add rate limiting suitable for public traffic and structured Worker logs/traces without logging user secrets or full conversation contents.
- Test pending, approved, rejected, revoked, expired, wrong-audience, wrong-client, invalid-PKCE, and database-unavailable cases.
- Verify the privacy and documentation URLs from a public browser.
- Run TypeScript, build, Worker smoke tests, and an external MCP inspector/client test.

### 7. Claude Connectors Directory submission

The current Anthropic submission documentation describes remote MCP connector submissions through the Claude developer portal. It requires a reachable HTTPS server and, among other items:

- Every tool has a title and an applicable `readOnlyHint` or `destructiveHint`.
- OAuth 2.0 for authenticated services.
- Clear setup and usage documentation.
- A privacy-policy URL, support contact, icon, listing copy, and use-case descriptions in the submission form.
- A test account when the reviewer needs to authenticate.

**Submission access:** Anthropic's submission instructions currently place the remote connector portal in organization admin settings and specify a Team or Enterprise organization. The submitter must have directory-management access; by default, this is an Owner or Primary Owner. Verify the live portal's current eligibility before purchasing or changing a plan.

A public listing is subject to Anthropic review. A successful build or a reachable MCP endpoint does not guarantee directory approval.

## Proposed listing copy

- Name: TEKVIX
- Tagline: Discover TEKVIX AI and digital services
- Description: TEKVIX helps people explore AI and digital services, including AI video, image, music, voice, dubbing, websites, and Telegram bots. The current public connector provides read-only service discovery and service details. Customer request submission and private account features will be enabled only after secure sign-in and owner approval are implemented.
- Documentation: `https://tekvix.ir/claude-connector.html`
- Privacy: `https://tekvix.ir/privacy-policy.html`
- Support: `https://t.me/Lawat_kar`
- Proposed listing slug: `tekvix` (availability must be checked in the portal; published slugs may be permanent).

Do not submit this listing until all URLs are publicly reachable and the server behavior matches this description.

## No-payment rule for this phase

No wallet, credits, balance, ledger, payment gateway, automatic charging, or generation charging is to be implemented in this phase. Hosting and any future AI-provider usage are separate costs and must be reviewed before enabling paid generation.

## Owner actions

The owner should not restore the paused Supabase project, buy a Claude organization plan, submit the listing, or deploy production until the next cost/release review. All code work remains isolated to the development branch.
