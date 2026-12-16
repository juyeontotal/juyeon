// 관리자 비밀번호 확인 (새 파일)
// POST /api/login  (X-Admin-Password 헤더) → 맞으면 200, 틀리면 401

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(buf);
}

export async function onRequestPost(context) {
  const expected = context.env.ADMIN_PASSWORD;
  if (!expected) {
    return new Response("NOT_CONFIGURED: Cloudflare 설정에 ADMIN_PASSWORD가 없습니다.", { status: 500 });
  }
  let given = context.request.headers.get("X-Admin-Password") || "";
  try { given = decodeURIComponent(given); } catch { given = ""; }
  const a = await sha256(given);
  const b = await sha256(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) {
    // 비밀번호를 마구 넣어 보는 시도를 늦추기 위해 잠깐 기다림
    await new Promise((r) => setTimeout(r, 800));
    return new Response("UNAUTHORIZED", { status: 401 });
  }
  return new Response("OK");
}
