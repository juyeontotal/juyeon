export async function onRequestGet(context) {
  const data = await context.env.POSTS_DB.get("posts");
  return new Response(data || "[]", {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export async function onRequestPost(context) {
  try {
    const newPosts = await context.request.text();
    await context.env.POSTS_DB.put("posts", newPosts);
    return new Response("OK");
  } catch (e) {
    return new Response("SAVE_FAILED: " + (e && e.message ? e.message : e), { status: 500 });
  }
}
