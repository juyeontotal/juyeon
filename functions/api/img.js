// 사진을 글 데이터와 분리해서 하나씩 따로 저장/조회합니다.
// 업로드: POST /api/img  (관리자만, 본문 = 사진 파일)  → { url: "/api/img?id=..." }
// 조회:  GET  /api/img?id=...  (누구나)

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(buf);
}

async function isAdmin(context) {
  const expected = context.env.ADMIN_PASSWORD;
  if (!expected) return false;
  let given = context.request.headers.get("X-Admin-Password") || "";
  try { given = decodeURIComponent(given); } catch { return false; }
  const a = await sha256(given);
  const b = await sha256(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function onRequestPost(context) {
  if (!(await isAdmin(context))) {
    return new Response("UNAUTHORIZED: 관리자 로그인이 필요합니다.", { status: 401 });
  }
  try {
    const type = context.request.headers.get("Content-Type") || "image/jpeg";
    if (!type.startsWith("image/")) {
      return new Response("이미지 파일만 올릴 수 있습니다.", { status: 400 });
    }
    const body = await context.request.arrayBuffer();
    if (body.byteLength === 0 || body.byteLength > 20 * 1024 * 1024) {
      return new Response("사진 크기가 올바르지 않습니다.", { status: 400 });
    }
    const id = crypto.randomUUID();
    await context.env.POSTS_DB.put("img:" + id, body, { metadata: { type } });
    return new Response(JSON.stringify({ url: "/api/img?id=" + id }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (e) {
    return new Response("UPLOAD_FAILED: " + (e && e.message ? e.message : e), { status: 500 });
  }
}

export async function onRequestGet(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return new Response("Not found", { status: 404 });
  const { value, metadata } = await context.env.POSTS_DB.getWithMetadata("img:" + id, { type: "arrayBuffer" });
  if (!value) return new Response("Not found", { status: 404 });
  return new Response(value, {
    headers: {
      "Content-Type": (metadata && metadata.type) || "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
