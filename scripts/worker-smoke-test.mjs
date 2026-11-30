import assert from 'node:assert/strict';

const workerModule = await import('../src/worker.ts');
const worker = workerModule.default;
const publicMcpWorker = (await import('../src/mcp-public-worker.js')).default;
const dbOrders = new Map();
const analyticsRows = [];
const cmsContent = new Map();
const telegramMessages = [];
const geminiRequests = [];
const telegramToken = 'test-token-never-return-this';
const geminiApiKey = 'test-gemini-api-key-never-return-this';

const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'content-type': 'application/json' },
});

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl);
  const method = (init.method || 'GET').toUpperCase();

  if (url.hostname === 'jwppdvxyeuqbdcljzybj.supabase.co') {
    const headers = new Headers(init.headers);
    assert.equal(headers.get('apikey'), 'eyJ.test.legacy-service-role');
    assert.equal(headers.get('authorization'), 'Bearer eyJ.test.legacy-service-role',
      'Legacy service_role JWT must be supplied as the bearer token.');
  }

  if (url.hostname === 'jwppdvxyeuqbdcljzybj.supabase.co' && url.pathname === '/rest/v1/orders') {
    if (method === 'GET') {
      const idFilter = url.searchParams.get('id');
      if (idFilter?.startsWith('eq.')) {
        const row = dbOrders.get(idFilter.slice(3));
        return jsonResponse(row ? [row] : []);
      }
      return jsonResponse([...dbOrders.values()]);
    }
    if (method === 'POST') {
      const row = JSON.parse(init.body);
      if (dbOrders.has(row.id)) return jsonResponse({ code: '23505', message: 'duplicate key' }, 409);
      dbOrders.set(row.id, row);
      return jsonResponse([row], 201);
    }
  }

  if (url.hostname === 'jwppdvxyeuqbdcljzybj.supabase.co' && url.pathname === '/rest/v1/site_settings') {
    if (method === 'GET') {
      const settingKey = url.searchParams.get('setting_key');
      if (settingKey === 'eq.telegram_chat_id') return jsonResponse([{ value: { chatId: '123456' } }]);
      if (settingKey?.startsWith('eq.cms_')) {
        const value = cmsContent.get(settingKey.slice(3));
        return jsonResponse(value === undefined ? [] : [{ value }]);
      }
      return jsonResponse([]);
    }
    if (method === 'POST') {
      const row = JSON.parse(init.body);
      cmsContent.set(row.setting_key, row.value);
      return new Response(null, { status: 201 });
    }
  }

  if (url.hostname === 'jwppdvxyeuqbdcljzybj.supabase.co' && url.pathname === '/rest/v1/analytics_events' && method === 'POST') {
    analyticsRows.push(JSON.parse(init.body));
    return new Response(null, { status: 201 });
  }

  if (url.hostname === 'generativelanguage.googleapis.com' && url.pathname.endsWith(':generateContent')) {
    assert.equal(new Headers(init.headers).get('x-goog-api-key'), geminiApiKey);
    assert.equal(url.search, '', 'Gemini API keys must not appear in request URLs.');
    geminiRequests.push(JSON.parse(init.body));
    return jsonResponse({ candidates: [{ content: { parts: [{ text: 'پاسخ آزمایشی Gemini' }] } }] });
  }

  if (url.hostname === 'api.telegram.org' && url.pathname.endsWith('/getMe')) {
    return jsonResponse({ ok: true, result: { id: 123, is_bot: true, first_name: 'TEKVIX test', username: 'tekvix_test_bot' } });
  }
  if (url.hostname === 'api.telegram.org' && url.pathname.endsWith('/sendMessage')) {
    telegramMessages.push(JSON.parse(init.body));
    return jsonResponse({ ok: true, result: { message_id: telegramMessages.length } });
  }

  throw new Error('Unexpected network request in worker smoke test: ' + url.origin + url.pathname);
};

const env = {
  ASSETS: {
    async fetch() {
      return new Response('<main>static app</main>', { status: 200, headers: { 'content-type': 'text/html' } });
    },
  },
  SUPABASE_URL: 'https://jwppdvxyeuqbdcljzybj.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'eyJ.test.legacy-service-role',
  TELEGRAM_BOT_TOKEN: telegramToken,
  TELEGRAM_CHAT_ID: '123456',
  GEMINI_API_KEY: geminiApiKey,
};

const request = (url, init = {}) => new Request('https://tekvix.ir' + url, {
  ...init,
  headers: { 'cf-connecting-ip': '192.0.2.' + (Math.floor(Math.random() * 200) + 1), ...(init.headers || {}) },
});
const readJson = async (response) => response.json();
const base64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
async function adminCookie() {
  const now = Math.floor(Date.now() / 1000);
  const payload = base64Url(new TextEncoder().encode(JSON.stringify({ sub: 'admin', iat: now, exp: now + 3600 })));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode('TEKVIX_ADMIN_SESSION_V1:' + env.SUPABASE_SERVICE_ROLE_KEY),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return payload + '.' + base64Url(signature);
}

try {
  const health = await worker.fetch(request('/api/health'), env);
  const healthData = await readJson(health);
  assert.equal(health.status, 200);
  assert.equal(healthData.status, 'ok');
  assert.equal(healthData.supabaseConfigured, true);
  assert.equal(healthData.telegramConfigured, true);

  const orderId = 'ORD-1700000000123-A1B2C3D4E5F60718293A4B5C6D7E8F90';
  const payload = {
    id: orderId,
    createdAt: '2020-01-01T00:00:00.000Z',
    fullName: 'کاربر تست',
    telegramOrPhone: '@tekvix_test',
    serviceId: 'ai-website',
    serviceTitle: 'ساخت وب‌سایت',
    message: 'سفارش آزمایشی',
    status: 'completed',
    priceQuoted: '۰ تومان',
    isPromoEvent: false,
  };
  const createResponse = await worker.fetch(request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }), env);
  const createData = await readJson(createResponse);
  assert.equal(createResponse.status, 201);
  assert.equal(createData.success, true);
  assert.equal(createData.order.id, orderId);
  assert.equal(createData.order.status, 'new', 'Public order submissions must not set an admin status.');
  assert.notEqual(createData.order.createdAt, payload.createdAt, 'Creation time is server-generated.');

  const duplicate = await worker.fetch(request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }), env);
  assert.equal(duplicate.status, 409, 'Duplicate order IDs must be rejected.');

  const trackResponse = await worker.fetch(request('/api/orders/track/' + orderId), env);
  const trackData = await readJson(trackResponse);
  assert.equal(trackResponse.status, 200);
  assert.equal(trackData.orders[0].id, orderId);
  assert.equal(trackData.orders[0].contactMasked, '');

  const privateLookup = await worker.fetch(request('/api/orders/track/%40tekvix_test'), env);
  const privateLookupData = await readJson(privateLookup);
  assert.equal(privateLookupData.count, 0, 'Contact-based order lookups must not disclose customer orders.');

  const telegramResponse = await worker.fetch(request('/api/telegram/send-order', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ order: payload }),
  }), env);
  const telegramData = await readJson(telegramResponse);
  assert.equal(telegramResponse.status, 200);
  assert.equal(telegramData.telegramSent, true);
  assert.equal(telegramMessages.length, 1);
  assert.ok(telegramMessages[0].text.includes(orderId));
  assert.ok(!JSON.stringify(telegramData).includes(telegramToken), 'The bot token must never be returned to clients.');

  const analyticsResponse = await worker.fetch(request('/api/analytics/event', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      eventType: 'order_submitted',
      page: '/order',
      serviceId: 'ai-website',
      value: 0,
      metadata: { fullName: 'PRIVATE CUSTOMER', isPromo: true, password: 'DO_NOT_STORE', amount: 0 },
    }),
  }), env);
  assert.equal(analyticsResponse.status, 200);
  assert.equal(analyticsRows.length, 1);
  assert.equal(analyticsRows[0].path, '/order');
  assert.equal(analyticsRows[0].metadata.isPromo, true);
  assert.equal('fullName' in analyticsRows[0].metadata, false);
  assert.equal('password' in analyticsRows[0].metadata, false);

  const geminiResponse = await worker.fetch(request('/api/gemini/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'سلام',
      history: [{ role: 'user', text: 'سلام قبلی' }, { role: 'model', text: 'سلام!' }],
    }),
  }), env);
  const geminiData = await readJson(geminiResponse);
  assert.equal(geminiResponse.status, 200);
  assert.equal(geminiData.success, true);
  assert.equal(geminiData.text, 'پاسخ آزمایشی Gemini');
  assert.equal(geminiRequests.length, 1);
  assert.equal(geminiRequests[0].contents.length, 3);
  assert.equal(geminiRequests[0].systemInstruction.parts.length, 1);
  assert.ok(!JSON.stringify(geminiData).includes(geminiApiKey), 'Gemini API key must never be returned to clients.');

  const fallbackResponse = await worker.fetch(request('/api/gemini/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: 'قیمت طراحی سایت چقدر است؟' }),
  }), { ...env, GEMINI_API_KEY: '' });
  const fallbackData = await readJson(fallbackResponse);
  assert.equal(fallbackResponse.status, 200);
  assert.equal(fallbackData.success, true);
  assert.equal(fallbackData.isFallback, true);
  assert.ok(fallbackData.text.includes('۴,۵۰۰,۰۰۰'));

  const invalidGemini = await worker.fetch(request('/api/gemini/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: '' }),
  }), env);
  assert.equal(invalidGemini.status, 400);

  const cookie = await adminCookie();
  const telegramTestGet = await worker.fetch(request('/api/telegram/test-bot', {
    headers: { cookie: 'tekvix_admin=' + cookie },
  }), env);
  const telegramTestGetData = await readJson(telegramTestGet);
  assert.equal(telegramTestGet.status, 200);
  assert.equal(telegramTestGetData.success, true);
  assert.equal(telegramTestGetData.telegramSent, true);
  assert.equal(telegramMessages.length, 2);

  const telegramTestPost = await worker.fetch(request('/api/telegram/test-bot', {
    method: 'POST',
    headers: { cookie: 'tekvix_admin=' + cookie, 'content-type': 'application/json' },
    body: JSON.stringify({}),
  }), env);
  assert.equal(telegramTestPost.status, 200);
  assert.equal((await readJson(telegramTestPost)).success, true);
  assert.equal(telegramMessages.length, 3);

  const unauthorizedTelegramTest = await worker.fetch(request('/api/telegram/test-bot'), env);
  assert.equal(unauthorizedTelegramTest.status, 401, 'Telegram test endpoint must require admin authentication.');

  const unauthorizedCmsWrite = await worker.fetch(request('/api/admin/content/services', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content: [{ id: 'test' }] }),
  }), env);
  assert.equal(unauthorizedCmsWrite.status, 401, 'CMS writes must require admin authentication.');

  const cmsServices = [{ id: 'ai-website', title: 'Service persisted in Supabase', active: true }];
  const cmsWrite = await worker.fetch(request('/api/admin/content/services', {
    method: 'PUT',
    headers: { cookie: 'tekvix_admin=' + cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ content: cmsServices }),
  }), env);
  assert.equal(cmsWrite.status, 200);
  assert.equal((await readJson(cmsWrite)).success, true);

  const cmsBlogs = [
    { id: 'published-post', title: 'Visible post', published: true },
    { id: 'draft-post', title: 'Private draft', published: false },
  ];
  const cmsBlogWrite = await worker.fetch(request('/api/admin/content/blogPosts', {
    method: 'PUT',
    headers: { cookie: 'tekvix_admin=' + cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ content: cmsBlogs }),
  }), env);
  assert.equal(cmsBlogWrite.status, 200);

  const publicCmsResponse = await worker.fetch(request('/api/site-content'), env);
  const publicCms = await readJson(publicCmsResponse);
  assert.equal(publicCmsResponse.status, 200);
  assert.equal(publicCms.content.services[0].title, 'Service persisted in Supabase');
  assert.deepEqual(publicCms.content.blogPosts.map((post) => post.id), ['published-post']);
  assert.ok(!JSON.stringify(publicCms).includes('Private draft'), 'Public CMS response must not expose unpublished blog drafts.');

  const adminCmsResponse = await worker.fetch(request('/api/admin/content', {
    headers: { cookie: 'tekvix_admin=' + cookie },
  }), env);
  const adminCms = await readJson(adminCmsResponse);
  assert.equal(adminCmsResponse.status, 200);
  assert.equal(adminCms.content.blogPosts.length, 2, 'Admin CMS must retain drafts.');
  assert.equal(adminCms.content.blogPosts[1].published, false);

  const statusResponse = await worker.fetch(request('/api/telegram/status'), env);
  const statusData = await readJson(statusResponse);
  assert.equal(statusData.online, true);
  assert.equal(statusData.bot.username, 'tekvix_test_bot');

  const chatIdFallbackResponse = await worker.fetch(request('/api/telegram/send-consultation', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'fallback test', contactInfo: '@test', topic: 'test', message: 'stored chat id fallback' }),
  }), { ...env, TELEGRAM_CHAT_ID: '' });
  const chatIdFallbackData = await readJson(chatIdFallbackResponse);
  assert.equal(chatIdFallbackData.telegramSent, true, 'Telegram must use the server-only DB Chat ID fallback when the preview binding is absent.');
  assert.equal(telegramMessages.length, 4);

  const consultationResponse = await worker.fetch(request('/api/telegram/send-consultation', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'مشاوره تست', contactInfo: '@test_contact', topic: 'وب‌سایت', message: 'پیام تست' }),
  }), env);
  const consultationData = await readJson(consultationResponse);
  assert.equal(consultationData.telegramSent, true);
  assert.equal(telegramMessages.length, 5);


  // TEKVIX ChatGPT MCP protocol and tool regression checks.
  const mcpCall = (payload) => worker.fetch(request('/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(payload),
  }), env);

  const mcpModernCall = (payload) => {
    const params = payload.params || {};
    const name = typeof params.name === 'string' ? params.name : undefined;
    return worker.fetch(request('/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2026-07-28',
        'Mcp-Method': payload.method,
        ...(name ? { 'Mcp-Name': name } : {}),
      },
      body: JSON.stringify({
        ...payload,
        params: {
          ...params,
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientInfo': { name: 'tekvix-smoke-test', version: '1.0.0' },
            'io.modelcontextprotocol/clientCapabilities': {},
            ...(params._meta || {}),
          },
        },
      }),
    }), env);
  };

  const mcpInitialize = await mcpCall({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'tekvix-smoke-test', version: '1.0.0' },
    },
  });
  const mcpInitializeData = await readJson(mcpInitialize);
  assert.equal(mcpInitialize.status, 200);
  assert.equal(mcpInitializeData.result.protocolVersion, '2025-03-26');
  assert.equal(mcpInitializeData.result.serverInfo.name, 'tekvix-ai');

  const mcpInitializedNotification = await mcpCall({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
  });
  assert.equal(mcpInitializedNotification.status, 202);

  const mcpListTools = await mcpCall({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const mcpListToolsData = await readJson(mcpListTools);
  assert.equal(mcpListTools.status, 200);
  assert.deepEqual(
    mcpListToolsData.result.tools.map((tool) => tool.name),
    ['tekvix_open_page', 'tekvix_open_request_form', 'tekvix_open_tracking_form', 'tekvix_list_services', 'tekvix_get_service_details'],
    'Unauthenticated directory users must see only public read-only and navigation tools.',
  );
  for (const tool of mcpListToolsData.result.tools) {
    assert.equal(typeof tool.title, 'string', 'Every directory tool needs a title.');
    assert.equal(tool.annotations.readOnlyHint, true, 'Public directory tools must be read-only.');
    assert.equal(tool.annotations.destructiveHint, false);
  }

  const mcpServicesCall = await mcpCall({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'tekvix_list_services', arguments: {} },
  });
  const mcpServicesData = await readJson(mcpServicesCall);
  const mcpServicesResult = mcpServicesData.result.structuredContent;
  assert.equal(mcpServicesCall.status, 200);
  assert.equal(mcpServicesResult.services.length, 11);
  assert.ok(mcpServicesResult.services.some((service) => service.id === 'ai-video'));

  const mcpServiceDetails = await mcpCall({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'tekvix_get_service_details', arguments: { serviceId: 'image-creation' } },
  });
  const mcpServiceDetailsData = await readJson(mcpServiceDetails);
  assert.equal(mcpServiceDetailsData.result.structuredContent.id, 'image-creation');

  const mcpOpenPage = await mcpCall({
    jsonrpc: '2.0',
    id: 8,
    method: 'tools/call',
    params: { name: 'tekvix_open_page', arguments: { page: 'tools' } },
  });
  const mcpOpenPageData = await readJson(mcpOpenPage);
  assert.equal(mcpOpenPageData.result.structuredContent.url, 'https://tekvix.ir/tools');

  const mcpOpenRequest = await mcpCall({
    jsonrpc: '2.0',
    id: 9,
    method: 'tools/call',
    params: { name: 'tekvix_open_request_form', arguments: { serviceId: 'ai-video' } },
  });
  const mcpOpenRequestData = await readJson(mcpOpenRequest);
  assert.equal(mcpOpenRequestData.result.structuredContent.url, 'https://tekvix.ir/#services');
  assert.equal(mcpOpenRequestData.result.structuredContent.submitted, false);
  assert.equal(mcpOpenRequestData.result.structuredContent.generationStarted, false);

  const mcpOpenTracking = await mcpCall({
    jsonrpc: '2.0',
    id: 10,
    method: 'tools/call',
    params: { name: 'tekvix_open_tracking_form', arguments: { requestId: orderId } },
  });
  const mcpOpenTrackingData = await readJson(mcpOpenTracking);
  assert.equal(mcpOpenTrackingData.result.structuredContent.requestId, orderId);
  assert.equal(mcpOpenTrackingData.result.structuredContent.url, 'https://tekvix.ir/');

  const mcpInvalidServiceOpen = await mcpCall({
    jsonrpc: '2.0',
    id: 11,
    method: 'tools/call',
    params: { name: 'tekvix_open_request_form', arguments: { serviceId: 'not-a-service' } },
  });
  assert.equal((await readJson(mcpInvalidServiceOpen)).result.isError, true);

  // Write and private tracking tools must remain unavailable until OAuth
  // and site-owner approval are enforced by the Worker.
  const mcpSubmit = await mcpCall({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'tekvix_submit_request',
      arguments: {
        fullName: 'مشتری MCP تست',
        contact: '@tekvix_mcp_test',
        serviceId: 'ai-video',
        message: 'درخواست آزمایشی',
      },
    },
  });
  const mcpSubmitData = await readJson(mcpSubmit);
  assert.equal(mcpSubmit.status, 200);
  assert.equal(mcpSubmitData.error.code, -32602, 'Unauthenticated users must not submit requests.');

  const mcpTrack = await mcpCall({
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'tekvix_track_request',
      arguments: { requestId: 'ORD-1700000000123-A1B2C3D4E5F60718293A4B5C6D7E8F90' },
    },
  });
  const mcpTrackData = await readJson(mcpTrack);
  assert.equal(mcpTrack.status, 200);
  assert.equal(mcpTrackData.error.code, -32602, 'Private request tracking must remain unavailable without authentication.');

  const mcpUnknownTool = await mcpCall({
    jsonrpc: '2.0',
    id: 7,
    method: 'tools/call',
    params: { name: 'tekvix_admin_delete_all', arguments: {} },
  });
  const mcpUnknownToolData = await readJson(mcpUnknownTool);
  assert.equal(mcpUnknownTool.status, 200);
  assert.equal(mcpUnknownToolData.error.code, -32602, 'Unknown MCP tool names should return a JSON-RPC invalid-params error.');

  // Current 2026-07-28 MCP stateless discovery and HTTP metadata checks.
  const mcpDiscover = await mcpModernCall({
    jsonrpc: '2.0',
    id: 'discover-1',
    method: 'server/discover',
    params: {},
  });
  const mcpDiscoverData = await readJson(mcpDiscover);
  assert.equal(mcpDiscover.status, 200);
  assert.deepEqual(mcpDiscoverData.result.supportedVersions, ['2026-07-28', '2025-03-26']);
  assert.equal(mcpDiscoverData.result._meta['io.modelcontextprotocol/serverInfo'].name, 'tekvix-ai');

  const modernList = await mcpModernCall({ jsonrpc: '2.0', id: 20, method: 'tools/list', params: {} });
  const modernListData = await readJson(modernList);
  assert.equal(modernList.status, 200);
  assert.equal(modernListData.result.resultType, 'complete');
  assert.equal(modernListData.result.cacheScope, 'public');
  assert.ok(modernListData.result.ttlMs > 0);
  assert.equal(modernListData.result.tools.length, 5);

  const modernToolCall = await mcpModernCall({
    jsonrpc: '2.0',
    id: 21,
    method: 'tools/call',
    params: { name: 'tekvix_list_services', arguments: {} },
  });
  const modernToolCallData = await readJson(modernToolCall);
  assert.equal(modernToolCall.status, 200);
  assert.equal(modernToolCallData.result.resultType, 'complete');
  assert.equal(modernToolCallData.result.structuredContent.services.length, 11);

  const badVersionHeader = await worker.fetch(request('/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': '2026-07-28',
      'Mcp-Method': 'tools/list',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 22,
      method: 'tools/list',
      params: { _meta: { 'io.modelcontextprotocol/protocolVersion': '2025-03-26' } },
    }),
  }), env);
  assert.equal(badVersionHeader.status, 400);
  assert.equal((await readJson(badVersionHeader)).error.code, -32020);

  const badToolNameHeader = await worker.fetch(request('/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': '2026-07-28',
      'Mcp-Method': 'tools/call',
      'Mcp-Name': 'wrong_tool_name',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 23,
      method: 'tools/call',
      params: {
        name: 'tekvix_list_services',
        arguments: {},
        _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' },
      },
    }),
  }), env);
  assert.equal(badToolNameHeader.status, 400);
  assert.equal((await readJson(badToolNameHeader)).error.code, -32020);

  const forbiddenOrigin = await worker.fetch(request('/mcp', {
    method: 'POST',
    headers: {
      origin: 'https://evil.example',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 24, method: 'tools/list', params: {} }),
  }), env);
  assert.equal(forbiddenOrigin.status, 403);

  const mcpGet = await worker.fetch(request('/mcp', { method: 'GET' }), env);
  assert.equal(mcpGet.status, 405, 'MCP endpoint should use Streamable HTTP POST, not legacy GET/SSE.');

  const assetResponse = await worker.fetch(request('/'), env);
  assert.equal(assetResponse.status, 200);
  assert.ok((await assetResponse.text()).includes('static app'));

  const unimplementedApi = await worker.fetch(request('/api/legacy-not-migrated', { method: 'GET' }), env);
  assert.equal(unimplementedApi.status, 404, 'Unimplemented API routes must not return the SPA HTML with status 200.');
  assert.equal((await readJson(unimplementedApi)).success, false);

  // Standalone read-only MCP Worker intended for the dedicated /mcp route.
  const standaloneRequest = (payload, extraHeaders = {}) => {
    const params = payload.params || {};
    const toolName = typeof params.name === 'string' ? params.name : undefined;
    return new Request('https://tekvix-mcp.tekvixs-shop.workers.dev/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2026-07-28',
        'Mcp-Method': payload.method,
        ...(toolName ? { 'Mcp-Name': toolName } : {}),
        ...extraHeaders,
      },
      body: JSON.stringify({
        ...payload,
        params: {
          ...params,
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientInfo': { name: 'tekvix-smoke-test', version: '1.0.0' },
            'io.modelcontextprotocol/clientCapabilities': {},
            ...(params._meta || {}),
          },
        },
      }),
    });
  };

  const standaloneHealth = await publicMcpWorker.fetch(new Request('https://tekvix-mcp.tekvixs-shop.workers.dev/health'));
  const standaloneHealthData = await standaloneHealth.json();
  assert.equal(standaloneHealth.status, 200);
  assert.equal(standaloneHealthData.service, 'tekvix-ai');
  assert.equal(standaloneHealthData.toolCount, 5);
  const mountedHealth = await publicMcpWorker.fetch(new Request('https://tekvix.ir/mcp/health'));
  assert.equal(mountedHealth.status, 200);
  assert.equal((await mountedHealth.json()).ok, true);

  const standaloneDiscover = await publicMcpWorker.fetch(standaloneRequest({
    jsonrpc: '2.0', id: 100, method: 'server/discover', params: {},
  }));
  const standaloneDiscoverData = await standaloneDiscover.json();
  assert.equal(standaloneDiscover.status, 200);
  assert.equal(standaloneDiscoverData.result.resultType, 'complete');
  assert.ok(standaloneDiscoverData.result.supportedVersions.includes('2026-07-28'));

  const standaloneTools = await publicMcpWorker.fetch(standaloneRequest({
    jsonrpc: '2.0', id: 101, method: 'tools/list', params: {},
  }));
  const standaloneToolsData = await standaloneTools.json();
  assert.deepEqual(standaloneToolsData.result.tools.map((tool) => tool.name), [
    'tekvix_open_page',
    'tekvix_open_request_form',
    'tekvix_open_tracking_form',
    'tekvix_list_services',
    'tekvix_get_service_details',
  ]);

  const standaloneOpenRequest = await publicMcpWorker.fetch(standaloneRequest({
    jsonrpc: '2.0', id: 102, method: 'tools/call',
    params: { name: 'tekvix_open_request_form', arguments: { serviceId: 'ai-video' } },
  }));
  const standaloneOpenRequestData = await standaloneOpenRequest.json();
  assert.equal(standaloneOpenRequest.status, 200);
  assert.equal(standaloneOpenRequestData.result.structuredContent.url, 'https://tekvix.ir/#services');
  assert.equal(standaloneOpenRequestData.result.structuredContent.submitted, false);
  assert.equal(standaloneOpenRequestData.result.structuredContent.generationStarted, false);

  const standaloneOpenTracking = await publicMcpWorker.fetch(standaloneRequest({
    jsonrpc: '2.0', id: 103, method: 'tools/call',
    params: { name: 'tekvix_open_tracking_form', arguments: { requestId: orderId } },
  }));
  const standaloneOpenTrackingData = await standaloneOpenTracking.json();
  assert.equal(standaloneOpenTrackingData.result.structuredContent.requestId, orderId);

  const standalonePrivateTool = await publicMcpWorker.fetch(standaloneRequest({
    jsonrpc: '2.0', id: 104, method: 'tools/call',
    params: { name: 'tekvix_submit_request', arguments: {} },
  }));
  assert.equal((await standalonePrivateTool.json()).error.code, -32602);

  const standaloneBadOrigin = await publicMcpWorker.fetch(standaloneRequest(
    { jsonrpc: '2.0', id: 105, method: 'tools/list', params: {} },
    { origin: 'https://evil.example' },
  ));
  assert.equal(standaloneBadOrigin.status, 403);

  const standaloneGet = await publicMcpWorker.fetch(new Request('https://tekvix-mcp.tekvixs-shop.workers.dev/mcp'));
  assert.equal(standaloneGet.status, 405);

  console.log('✅ Cloudflare Worker API smoke tests passed (Supabase + Telegram mocked).');
} finally {
  globalThis.fetch = originalFetch;
}
