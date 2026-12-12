// 사진을 글 데이터와 분리해서 하나씩 따로 저장/조회합니다.
// 업로드: POST /api/img  (본문 = 사진 파일)  → { url: "/api/img?id=..." }
// 조회:  GET  /api/img?id=...

export async function onRequestPost(context) {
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
