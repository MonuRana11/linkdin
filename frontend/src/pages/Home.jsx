import { useCallback, useEffect, useState } from "react";
import { FileText } from "lucide-react";
import PostComposer from "../components/PostComposer";
import PostCard from "../components/PostCard";
import { ProfileSummaryCard, SuggestionsCard } from "../components/SideCards";
import { EmptyState, ErrorState, PostSkeleton, Spinner } from "../components/ui";
import useInfiniteScroll from "../hooks/useInfiniteScroll";
import { postApi } from "../api/services";
import { getErrorMessage } from "../api/client";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState("loading"); // loading | ready | error
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (p) => {
    try {
      const d = await postApi.feed({ page: p, limit: 8 });
      setPosts((prev) => {
        const seen = new Set(prev.map((x) => x._id));
        return p === 1 ? d.posts : [...prev, ...d.posts.filter((x) => !seen.has(x._id))];
      });
      setHasMore(d.pagination.hasMore);
      setPage(p);
      setState("ready");
    } catch (e) { setError(getErrorMessage(e)); setState((s) => (s === "loading" ? "error" : s)); }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await load(page + 1);
    setLoadingMore(false);
  };
  const sentinel = useInfiniteScroll(loadMore, hasMore && state === "ready");

  return (
    <div className="grid gap-5 md:grid-cols-[14.5rem_1fr] lg:grid-cols-[14.5rem_minmax(0,1fr)_19rem]">
      <aside className="hidden md:block"><div className="sticky top-20"><ProfileSummaryCard /></div></aside>
      <section className="min-w-0 space-y-4" aria-label="Feed">
        <PostComposer onCreated={(p) => setPosts((prev) => [p, ...prev])} />
        {state === "loading" && <><PostSkeleton /><PostSkeleton /></>}
        {state === "error" && <div className="card"><ErrorState message={error} onRetry={() => { setState("loading"); load(1); }} /></div>}
        {state === "ready" && posts.length === 0 && (
          <div className="card"><EmptyState icon={FileText} title="Your feed is empty" text="Be the first to share an update, or connect with people to see what they're posting." /></div>
        )}
        {posts.map((p) => <PostCard key={p._id} post={p} onDeleted={(id) => setPosts((prev) => prev.filter((x) => x._id !== id))} />)}
        {hasMore && <div ref={sentinel} className="flex justify-center py-4 text-brand-600">{loadingMore && <Spinner />}</div>}
        {state === "ready" && !hasMore && posts.length > 0 && <p className="py-4 text-center text-sm text-muted">You're all caught up.</p>}
      </section>
      <aside className="hidden lg:block"><div className="sticky top-20"><SuggestionsCard /></div></aside>
    </div>
  );
}
