# TEKVIX — proposed Claude Connectors Directory listing

This is proposed copy for the Anthropic submission form. Do not submit until the server and public pages are deployed and externally verified.

## Listing

- **Name:** TEKVIX
- **Tagline:** Discover TEKVIX AI and digital services
- **Description:** TEKVIX helps people explore AI and digital services, including AI video, image, music, voice, dubbing, websites, and Telegram bots. The current public connector provides read-only service discovery and service details. Customer request submission, private account access, order tracking, and generation features are not included in this release.
- **Documentation URL:** https://tekvix.ir/claude-connector.html
- **Privacy policy URL:** https://tekvix.ir/privacy-policy.html
- **Support contact:** https://t.me/Lawat_kar
- **Server URL (only after deployment):** https://tekvix.ir/mcp
- **Proposed slug:** tekvix (check availability before submission; treat published slugs as permanent)

## Tools included in the initial public listing

1. `tekvix_list_services` — read-only list of public services.
2. `tekvix_get_service_details` — read-only details for a public service.

## Explicitly not included

- No customer login or private account data.
- No request submission or order tracking.
- No image, video, music, voice, or dubbing generation.
- No wallet, credits, balance, payment, or automatic charging.

## Submission checklist

- [ ] Remote MCP server deployed on HTTPS and reachable from outside Cloudflare.
- [ ] `initialize`, `tools/list`, and read-only `tools/call` tested with a real MCP client.
- [ ] Every listed tool includes a title and applicable `readOnlyHint` / `destructiveHint`.
- [ ] Documentation and privacy policy URLs return public pages.
- [ ] Listing icon uploaded and verified.
- [ ] Support contact monitored.
- [ ] Anthropic directory submission permissions and organization-plan eligibility confirmed in the live portal.
- [ ] Owner has reviewed the exact listing copy and approved submission.
