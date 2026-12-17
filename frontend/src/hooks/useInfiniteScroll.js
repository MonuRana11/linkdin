import { useEffect, useRef } from "react";

/** Calls onLoadMore when the sentinel scrolls into view. */
export default function useInfiniteScroll(onLoadMore, enabled) {
  const ref = useRef(null);
  const cb = useRef(onLoadMore);
  cb.current = onLoadMore;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver((entries) => entries[0].isIntersecting && cb.current(), { rootMargin: "300px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [enabled]);
  return ref;
}
