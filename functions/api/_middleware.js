// 예전 주소(pages.dev)와 www 없는 주소로 들어오면 www.juyeontotal.com 으로 보내줍니다.
// ※ www.juyeontotal.com 연결이 "활성"이 된 뒤에 올려주세요.
const MAIN_HOST = "www.juyeontotal.com";
const OLD_HOSTS = ["juyeon-df8.pages.dev", "juyeontotal.com"];

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const method = context.request.method;
  if (OLD_HOSTS.includes(url.hostname) && (method === "GET" || method === "HEAD")) {
    url.hostname = MAIN_HOST;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
