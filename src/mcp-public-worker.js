const MCP_VERSION = "2026-07-28";
const LEGACY_VERSION = "2025-03-26";
const SERVER_INFO = { name: "tekvix-ai", version: "0.2.0" };
const SERVICES = [
  { id: "ai-website", title: "ساخت وب‌سایت با هوش مصنوعی", category: "توسعه وب", description: "طراحی و پیاده‌سازی وب‌سایت‌های شرکتی، فروشگاهی و صفحات فرود." },
  { id: "image-creation", title: "خلق تصاویر و طراحی گرافیکی", category: "تصویر و گرافیک", description: "خلق تصاویر تبلیغاتی، آرت‌ورک، لوگو، بنر و پوستر." },
  { id: "ai-video", title: "تولید ویدیو با هوش مصنوعی", category: "ویدیو و انیمیشن", description: "ساخت تیزر، ویدیوهای معرفی محصول و انیمیشن کوتاه." },
  { id: "ai-music", title: "ساخت موزیک و ترانه با AI", category: "صدا و موسیقی", description: "ساخت موسیقی اختصاصی و قطعه‌های پس‌زمینه." },
  { id: "voice-narration", title: "دوبله، نریشن و تبدیل صدا", category: "صدا و موسیقی", description: "تولید نریشن، گویندگی و دوبله." },
  { id: "text-content", title: "تولید متن و محتوای اختصاصی", category: "محتوا و نگارش", description: "نگارش مقاله، متن تبلیغاتی، سناریو و محتوای متنی." },
  { id: "social-content", title: "تولید محتوا برای شبکه‌های اجتماعی", category: "سوشال مدیا", description: "طراحی بسته‌های محتوایی برای شبکه‌های اجتماعی." },
  { id: "telegram-bot", title: "ساخت ربات تلگرام پیشرفته", category: "اتوماسیون و ربات", description: "طراحی ربات فروشگاهی، پشتیبانی و اتوماسیون تلگرام." },
  { id: "ad-design", title: "طراحی تبلیغات هدفمند دیجیتال", category: "تبلیغات و کمپین", description: "طراحی بنر و محتوای کمپین‌های دیجیتال." },
  { id: "poster-banner", title: "طراحی پوستر، بنر و کاور", category: "طراحی و چاپ", description: "طراحی پوستر رویداد، کاور موسیقی و بنر." },
  { id: "custom-ai", title: "توسعه راهکارهای سفارشی هوش مصنوعی", category: "راهکارهای اختصاصی", description: "طراحی و یکپارچه‌سازی راهکارهای اختصاصی هوش مصنوعی." },
];

const tools = [
  {
    name: "tekvix_open_page",
    title: "بازکردن بخش عمومی سایت تکویکس",
    description: "نشانی یکی از بخش‌های عمومی سایت را برمی‌گرداند تا دستیار بتواند آن را در مرورگر کاربر باز کند. فقط مسیرهای از پیش تعیین‌شده مجاز هستند و هیچ داده‌ای ارسال نمی‌شود.",
    inputSchema: { type: "object", properties: { page: { type: "string", enum: ["home", "services", "tools", "blog", "contact", "faq"] } }, required: ["page"], additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "tekvix_open_request_form",
    title: "بازکردن فرم درخواست یک خدمت",
    description: "صفحه خدمات را باز می‌کند تا مرورگر بتواند کارت خدمت انتخاب‌شده و دکمه درخواست همان کارت را بزند. این ابزار فقط راهنمایی و بازکردن صفحه است؛ فرم را ارسال نمی‌کند.",
    inputSchema: { type: "object", properties: { serviceId: { type: "string" } }, required: ["serviceId"], additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "tekvix_open_tracking_form",
    title: "بازکردن فرم رهگیری درخواست",
    description: "صفحه اصلی را باز می‌کند و دستورالعمل کلیک روی دکمه پیگیری سفارش و واردکردن کد را به دستیار می‌دهد. داده سفارش را مستقیماً برنمی‌گرداند.",
    inputSchema: { type: "object", properties: { requestId: { type: "string" } }, required: ["requestId"], additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "tekvix_list_services",
    title: "فهرست خدمات تکویکس",
    description: "فهرست خدمات عمومی تکویکس را همراه با شناسه و توضیح کوتاه برمی‌گرداند.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "tekvix_get_service_details",
    title: "جزئیات یک خدمت تکویکس",
    description: "برای شناسه خدمت، عنوان، دسته و شرح عمومی آن را برمی‌گرداند.",
    inputSchema: { type: "object", properties: { serviceId: { type: "string" } }, required: ["serviceId"], additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function rpcError(id, code, message, status = 200, data) {
  return json({ jsonrpc: "2.0", id: id ?? null, error: { code, message, ...(data === undefined ? {} : { data }) } }, status);
}

function textResult(text, structuredContent, isError = false) {
  return {
    resultType: "complete",
    content: [{ type: "text", text }],
    ...(structuredContent === undefined ? {} : { structuredContent }),
    ...(isError ? { isError: true } : {}),
  };
}

function readText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function allowedOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const allowed = new Set([
      "tekvix.ir", "www.tekvix.ir",
      "chatgpt.com", "www.chatgpt.com",
      "claude.ai", "www.claude.ai",
      "perplexity.ai", "www.perplexity.ai",
    ]);
    return parsed.protocol === "https:" && allowed.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function toolCall(name, args) {
  if (name === "tekvix_list_services") {
    const result = { services: SERVICES };
    return textResult(JSON.stringify(result), result);
  }

  if (name === "tekvix_get_service_details") {
    const serviceId = readText(args.serviceId, 80);
    const service = SERVICES.find((item) => item.id === serviceId);
    if (!service) return textResult("خدمت موردنظر در فهرست عمومی تکویکس پیدا نشد.", undefined, true);
    return textResult(JSON.stringify(service), service);
  }

  if (name === "tekvix_open_page") {
    const page = readText(args.page, 30).toLowerCase();
    const pages = {
      home: { title: "صفحه اصلی تکویکس", url: "https://tekvix.ir/" },
      services: { title: "خدمات تکویکس", url: "https://tekvix.ir/#services" },
      tools: { title: "ابزارهای هوش مصنوعی", url: "https://tekvix.ir/tools" },
      blog: { title: "مجله و مطالب تکویکس", url: "https://tekvix.ir/#blog" },
      contact: { title: "ارتباط با تکویکس", url: "https://tekvix.ir/#contact" },
      faq: { title: "پرسش‌های متداول تکویکس", url: "https://tekvix.ir/#faq" },
    };
    const selected = pages[page];
    if (!selected) return textResult("این بخش عمومی در فهرست مسیرهای مجاز نیست.", undefined, true);
    const result = { page, ...selected, instruction: "این نشانی را در مرورگر کاربر باز کن. هیچ فرم یا سفارشی ارسال نمی‌شود." };
    return textResult(JSON.stringify(result), result);
  }

  if (name === "tekvix_open_request_form") {
    const serviceId = readText(args.serviceId, 80);
    const service = SERVICES.find((item) => item.id === serviceId);
    if (!service) return textResult("شناسه خدمت معتبر نیست؛ ابتدا فهرست خدمات تکویکس را بررسی کن.", undefined, true);
    const result = {
      serviceId: service.id,
      service: service.title,
      url: "https://tekvix.ir/#services",
      instruction: "این صفحه را در مرورگر کاربر باز کن، کارت خدمت «" + service.title + "» را در بخش خدمات پیدا کن و دکمه ثبت درخواست یا مشاوره همان کارت را بزن. فقط فرم را باز کن؛ آن را ارسال نکن تا کاربر اطلاعات را بررسی و صریحاً تأیید کند.",
      submitted: false,
      generationStarted: false,
      paymentTaken: false,
    };
    return textResult(JSON.stringify(result), result);
  }

  if (name === "tekvix_open_tracking_form") {
    const requestId = readText(args.requestId, 80).toUpperCase();
    if (!/^ORD-\\d{4,20}(?:-(?:\\d{1,6}|[A-F0-9]{32}))?$/.test(requestId)) {
      return textResult("کد رهگیری معتبر نیست. کد کامل ORD-... را وارد کن.", undefined, true);
    }
    const result = {
      requestId,
      url: "https://tekvix.ir/",
      instruction: "این صفحه را در مرورگر کاربر باز کن، دکمه «پیگیری سفارش» در نوار بالای سایت را بزن، کد رهگیری واردشده را در کادر فرم قرار بده و فقط وضعیت را جست‌وجو کن. هیچ اطلاعات تماس یا داده خصوصی دیگری را درخواست نکن.",
      privateDataReturned: false,
    };
    return textResult(JSON.stringify(result), result);
  }

  return textResult("ابزار درخواستی شناخته نشد.", undefined, true);
}

function legacyReply(request, env) {
  return handleMcp(request, env);
}

async function handleMcp(request) {
  if (request.method === "GET") return new Response("MCP endpoint supports POST only.", { status: 405, headers: { allow: "POST" } });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST" } });
  if (!allowedOrigin(request)) return new Response("Forbidden origin", { status: 403, headers: { "cache-control": "no-store" } });

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 32000) return rpcError(null, -32600, "Request body is too large.", 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 32000) return rpcError(null, -32600, "Request body is too large.", 413);
    body = JSON.parse(raw);
  } catch {
    return rpcError(null, -32700, "Parse error.", 400);
  }
  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(body?.id, -32600, "Invalid JSON-RPC request.", 400);
  }

  const params = body.params && typeof body.params === "object" && !Array.isArray(body.params) ? body.params : {};
  const requestMeta = params._meta && typeof params._meta === "object" && !Array.isArray(params._meta) ? params._meta : {};
  const bodyVersion = typeof requestMeta["io.modelcontextprotocol/protocolVersion"] === "string"
    ? requestMeta["io.modelcontextprotocol/protocolVersion"]
    : "";
  const headerVersion = request.headers.get("MCP-Protocol-Version") || "";
  const modern = headerVersion === MCP_VERSION || bodyVersion === MCP_VERSION;

  if (modern) {
    if (headerVersion !== MCP_VERSION || bodyVersion !== MCP_VERSION) return rpcError(body.id, -32020, "MCP protocol version header does not match request metadata.", 400);
    if (request.headers.get("Mcp-Method") !== body.method) return rpcError(body.id, -32020, "Mcp-Method header does not match the JSON-RPC method.", 400);
    if (body.method === "tools/call") {
      const name = typeof params.name === "string" ? params.name : "";
      if (!name || request.headers.get("Mcp-Name") !== name) return rpcError(body.id, -32020, "Mcp-Name header does not match the tool name.", 400);
    }
  } else if (headerVersion && headerVersion !== LEGACY_VERSION) {
    return rpcError(body.id, -32022, "Unsupported MCP protocol version.", 400, { supportedVersions: [MCP_VERSION, LEGACY_VERSION] });
  }

  const hasId = Object.prototype.hasOwnProperty.call(body, "id");
  if (!hasId) {
    if (modern) return rpcError(null, -32600, "Notifications are not accepted by this stateless HTTP endpoint.", 400);
    if (body.method === "notifications/initialized" || body.method === "notifications/cancelled") return new Response(null, { status: 202 });
    return rpcError(null, -32600, "Request id is required.", 400);
  }

  if (modern && body.method === "server/discover") {
    return json({
      jsonrpc: "2.0",
      id: body.id,
      result: {
        resultType: "complete",
        supportedVersions: [MCP_VERSION, LEGACY_VERSION],
        capabilities: { tools: {} },
        _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO },
        instructions: "TEKVIX exposes a public service catalogue and safe navigation tools. Opening forms never submits them. Customer request submission, private order data, customer accounts, payments, and generation remain unavailable until secure authentication and TEKVIX owner-approved access controls are implemented and tested.",
        ttlMs: 3600000,
        cacheScope: "public",
      },
    });
  }

  if (!modern && body.method === "initialize") {
    return json({
      jsonrpc: "2.0",
      id: body.id,
      result: {
        protocolVersion: LEGACY_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
        instructions: "TEKVIX exposes a public service catalogue and safe navigation tools. Opening forms does not submit them.",
      },
    });
  }

  if (modern && body.method === "initialize") return rpcError(body.id, -32601, "initialize is not used by protocol 2026-07-28.", 404);
  if (!modern && body.method === "ping") return json({ jsonrpc: "2.0", id: body.id, result: {} });

  if (body.method === "tools/list") {
    return json({
      jsonrpc: "2.0",
      id: body.id,
      result: modern
        ? { resultType: "complete", cacheScope: "public", ttlMs: 300000, tools }
        : { tools },
    });
  }

  if (body.method === "tools/call") {
    const name = typeof params.name === "string" ? params.name : "";
    const tool = tools.find((item) => item.name === name);
    if (!tool) return rpcError(body.id, -32602, "Unknown tool name.");
    const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments) ? params.arguments : {};
    return json({ jsonrpc: "2.0", id: body.id, result: toolCall(name, args) });
  }

  return rpcError(body.id, -32601, "Method not found.", modern ? 404 : 200);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json({ ok: true, service: SERVER_INFO.name, protocol: MCP_VERSION, toolCount: tools.length });
    }
    if (url.pathname !== "/mcp") return new Response("Not found", { status: 404 });
    return handleMcp(request);
  },
};
