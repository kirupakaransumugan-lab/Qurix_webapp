// Sends JSON, or a FormData with files. Returns the answer, or throws an Error whose message can be shown.
export async function post(url, body) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: isForm ? undefined : { "content-type": "application/json" },
      body: isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error("We couldn't reach the shop. Check your connection and try again.");
  }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(answer.error ?? "Something went wrong. Please try again, or message us on WhatsApp.");
  return answer;
}
