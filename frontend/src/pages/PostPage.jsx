import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import PostCard from "../components/PostCard";
import { ErrorState, PostSkeleton } from "../components/ui";
import { useAsync } from "../hooks/useAsync";
import { postApi } from "../api/services";

export default function PostPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => postApi.get(id), [id]);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"><ArrowLeft className="h-4 w-4" />Back to feed</Link>
      {loading && <PostSkeleton />}
      {error && <div className="card"><ErrorState message={error} onRetry={reload} /></div>}
      {data && <PostCard key={data.post._id} post={data.post} onDeleted={() => window.history.back()} />}
    </div>
  );
}
