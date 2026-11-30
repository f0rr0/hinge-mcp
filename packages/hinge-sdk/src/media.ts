/** Read one exact native media URL with a credential-free GET. */
export async function readMedia(
  source: string,
  input: { range?: string; signal?: AbortSignal } = {},
) {
  const url = URL.parse(source);
  if (
    url?.origin !== "https://media.hingenexus.com" ||
    url.username ||
    url.password ||
    url.hash ||
    !/^\/(?:image|video)\/.+/.test(url.pathname)
  ) {
    throw new Error("Media must come from the captured native CDN");
  }
  const headers = new Headers();
  if (input.range !== undefined) {
    if (!/^bytes=[0-9]+-[0-9]*$/.test(input.range)) throw new Error("Use one byte range");
    headers.set("range", input.range);
  }
  const timeout = AbortSignal.timeout(30_000);
  const response = await fetch(source, {
    headers,
    method: "GET",
    proxy: false,
    redirect: "manual",
    signal: input.signal ? AbortSignal.any([input.signal, timeout]) : timeout,
  });
  if (response.status !== 200 && response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`Media read returned HTTP ${response.status}`);
  }
  return response;
}
