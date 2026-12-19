import { useEffect, useState } from "react";
import { useLang } from "./lang.jsx";

const TYPES = ["stl", "obj", "3mf"];
const typeOf = (file) => file?.name.split(".").pop().toLowerCase();
export const isModel = (file) => TYPES.includes(typeOf(file));

// Sends a 3D file to be measured. Pass null to check nothing.
// status: "idle" | "checking" | "done" (with `model`) | "error" (with `error`)
export function useModelCheck(file) {
  const { t } = useLang();
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!file) return;
    const ac = new AbortController();
    const finish = (r) => { if (!ac.signal.aborted) setResult({ file, ...r }); };
    fetch("/api/quotes/analyze?type=" + typeOf(file), {
      method: "POST", body: file, signal: ac.signal,
      headers: { "content-type": "application/octet-stream" },
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        finish(res.ok ? { status: "done", model: body } : { status: "error", error: body.error ?? t("quote.cantCheck") });
      })
      .catch(() => finish({ status: "error", error: t("quote.uploadFailed") }));
    return () => ac.abort();
  }, [file]);   // eslint-disable-line react-hooks/exhaustive-deps -- a new language doesn't mean measuring again

  if (!file) return { status: "idle" };
  return result?.file === file ? result : { status: "checking" };   // ignore an answer about the previous file
}
