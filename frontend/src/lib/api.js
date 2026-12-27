// Returns the server's answer, or throws an Error whose message can be shown.
async function request(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error("We couldn't reach the shop. Check your connection and try again.");
  }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) {
    // 429 without a message comes from the web server's own limit, before the API
    const fallback = res.status === 429 ? "Too many requests at once. Please wait a moment and try again."
      : "Something went wrong. Please try again, or message us on WhatsApp.";
    const error = new Error(answer.error ?? fallback);
    throw Object.assign(error, { status: res.status });
  }
  return answer;
}

export const get = (url) => request(url);

// Sends JSON, a FormData with files, or a single file as it is
export function send(method, url, body) {
  if (body instanceof FormData || body instanceof Blob) return request(url, { method, body });
  return request(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

export const post = (url, body) => send("POST", url, body);
