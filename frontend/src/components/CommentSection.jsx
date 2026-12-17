import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Trash2, Send } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, Spinner, UserLink } from "./ui";
import { postApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { useAsync } from "../hooks/useAsync";
import { fullName, timeAgo } from "../utils/format";

export default function CommentSection({ post, onCountChange }) {
  const me = useSelector((s) => s.auth.user);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, loading, error, setData, reload } = useAsync(() => postApi.comments(post._id, { limit: 50 }), [post._id]);
  const comments = data?.comments || [];

  const add = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const { comment } = await postApi.addComment(post._id, text.trim());
      setData((d) => ({ ...d, comments: [comment, ...(d?.comments || [])] }));
      setText("");
      onCountChange?.(1);
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  const remove = async (c) => {
    try {
      await postApi.removeComment(post._id, c._id);
      setData((d) => ({ ...d, comments: d.comments.filter((x) => x._id !== c._id) }));
      onCountChange?.(-1);
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div className="border-t border-line px-4 pb-4 pt-3">
      <form onSubmit={add} className="flex items-center gap-2">
        <Avatar user={me} size="xs" />
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Add a comment…" aria-label="Add a comment" className="input !rounded-full" />
        <button className="btn-primary !p-2.5" disabled={busy || !text.trim()} aria-label="Send comment">{busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}</button>
      </form>
      <div className="mt-3 space-y-3">
        {loading && <div className="flex justify-center py-2 text-brand-600"><Spinner /></div>}
        {error && <p className="text-sm text-danger">{error} <button className="underline" onClick={reload}>Retry</button></p>}
        {!loading && !error && comments.length === 0 && <p className="py-1 text-center text-sm text-muted">No comments yet. Start the conversation.</p>}
        {comments.map((c) => {
          const canDelete = c.author._id === me._id || post.author._id === me._id;
          return (
            <div key={c._id} className="flex gap-2">
              <Link to={`/profile/${c.author.username}`}><Avatar user={c.author} size="xs" /></Link>
              <div className="min-w-0 flex-1 rounded-xl bg-canvas px-3 py-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <UserLink user={c.author} className="text-sm font-semibold hover:text-brand-600 hover:underline">{fullName(c.author)}</UserLink>
                    <p className="truncate text-xs text-muted">{c.author.headline}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted">
                    {timeAgo(c.createdAt)}
                    {canDelete && <button onClick={() => remove(c)} aria-label="Delete comment" className="rounded p-1 hover:bg-black/5 hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>}
                  </div>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.content}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
