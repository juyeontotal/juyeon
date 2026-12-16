// 시공사례 글 목록 저장/조회
// 조회: GET  /api/posts  (누구나)
// 저장: POST /api/posts  (관리자만 — X-Admin-Password 헤더 필요)

const MAX_BYTES = 24 * 1024 * 1024; // KV 한 칸 한도(25MB)보다 조금 작게

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(buf);
}

// 비밀번호 확인: Cloudflare 설정의 ADMIN_PASSWORD 와 비교
async function isAdmin(context) {
  const expected = context.env.ADMIN_PASSWORD;
  if (!expected) return false; // 설정 전에는 아무도 저장할 수 없음
  let given = context.request.headers.get("X-Admin-Password") || "";
  try { given = decodeURIComponent(given); } catch { return false; }
  const a = await sha256(given);
  const b = await sha256(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function onRequestGet(context) {
  const data = await context.env.POSTS_DB.get("posts");
  return new Response(data || "[]", {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export async function onRequestPost(context) {
  if (!(await isAdmin(context))) {
    return new Response("UNAUTHORIZED: 관리자 로그인이 필요합니다.", { status: 401 });
  }
  try {
    const newPosts = await context.request.text();

    // 형식 확인: 글 목록(배열)이 아니면 저장하지 않음 (실수로 전체가 지워지는 것 방지)
    let parsed;
    try { parsed = JSON.parse(newPosts); } catch { parsed = null; }
    if (!Array.isArray(parsed)) {
      return new Response("SAVE_FAILED: 글 데이터 형식이 올바르지 않습니다.", { status: 400 });
    }

    const size = new TextEncoder().encode(newPosts).length;
    if (size > MAX_BYTES) {
      return new Response(
        "SAVE_FAILED: 글 데이터가 너무 큽니다(" + Math.round(size / 1024 / 1024) + "MB). 글 안에 원본 사진이 들어갔는지 확인해 주세요.",
        { status: 413 }
      );
    }

    await context.env.POSTS_DB.put("posts", newPosts);
    return new Response("OK");
  } catch (e) {
    return new Response("SAVE_FAILED: " + (e && e.message ? e.message : e), { status: 500 });
  }
}
