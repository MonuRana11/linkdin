import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ThumbsUp, MessageCircle, Repeat2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, ConfirmDialog, Modal, Spinner, UserLink } from "./ui";
import CommentSection from "./CommentSection";
import { postApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { fullName, timeAgo } from "../utils/format";

const AuthorHeader = ({ post, right }) => (
  <div className="flex items-start gap-3">
    <Link to={`/profile/${post.author.username}`}><Avatar user={post.author} size="md" /></Link>
    <div className="min-w-0 flex-1">
      <UserLink user={post.author} className="block truncate font-semibold hover:text-brand-600 hover:underline">{fullName(post.author)}</UserLink>
      <p className="truncate text-xs text-muted">{post.author.headline}</p>
      <p className="text-xs text-muted">{timeAgo(post.createdAt)}{post.edited && " · Edited"}</p>
    </div>
    {right}
  </div>
);

const SharedEmbed = ({ post }) => (
  <Link to={`/posts/${post._id}`} className="mt-3 block rounded-xl border border-line p-3 hover:bg-canvas/60">
    <div className="flex items-center gap-2"><Avatar user={post.author} size="xs" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{fullName(post.author)}</p><p className="text-xs text-muted">{timeAgo(post.createdAt)}</p></div></div>
    {post.content && <p className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-sm">{post.content}</p>}
    {post.image?.url && <img src={post.image.url} alt="Shared post attachment" className="mt-2 max-h-72 w-full rounded-lg object-cover" loading="lazy" />}
  </Link>
);

export default function PostCard({ post: initial, onDeleted }) {
  const me = useSelector((s) => s.auth.user);
  const [post, setPost] = useState(initial);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareText, setShareText] = useState("");
  const [sharing, setSharing] = useState(false);
  const mine = post.author._id === me._id;

  const toggleLike = async () => {
    const prev = post;
    setPost((p) => ({ ...p, likedByMe: !p.likedByMe, likesCount: p.likesCount + (p.likedByMe ? -1 : 1) })); // optimistic
    try {
      const r = await postApi.like(post._id);
      setPost((p) => ({ ...p, likedByMe: r.liked, likesCount: r.likesCount }));
    } catch (e) { setPost(prev); toast.error(getErrorMessage(e)); }
  };

  const save = async () => {
    if (!draft.trim()) return toast.error("Post cannot be empty");
    setSaving(true);
    try {
      const { post: updated } = await postApi.update(post._id, draft.trim());
      setPost((p) => ({ ...p, content: updated.content, edited: true }));
      setEditing(false);
      toast.success("Post updated");
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setSaving(false); }
  };

  const del = async () => {
    setDeleting(true);
    try { await postApi.remove(post._id); toast.success("Post deleted"); onDeleted?.(post._id); }
    catch (e) { toast.error(getErrorMessage(e)); setDeleting(false); setConfirmDel(false); }
  };

  const share = async () => {
    setSharing(true);
    try {
      await postApi.share(post._id, shareText.trim());
      setPost((p) => ({ ...p, sharesCount: (p.sharesCount || 0) + 1 }));
      setShareOpen(false); setShareText("");
      toast.success("Shared to your feed");
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setSharing(false); }
  };

  return (
    <article className="card" aria-label={`Post by ${fullName(post.author)}`}>
      <div className="p-4 pb-2">
        <AuthorHeader post={post} right={mine && (
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} aria-label="Post options" aria-expanded={menu} className="rounded-full p-1.5 text-muted hover:bg-black/5"><MoreHorizontal className="h-5 w-5" /></button>
            {menu && (
              <div className="card absolute right-0 z-10 mt-1 w-40 p-1 shadow-xl" role="menu" onMouseLeave={() => setMenu(false)}>
                <button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas" onClick={() => { setMenu(false); setDraft(post.content); setEditing(true); }}><Pencil className="h-4 w-4" />Edit</button>
                <button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-red-50" onClick={() => { setMenu(false); setConfirmDel(true); }}><Trash2 className="h-4 w-4" />Delete</button>
              </div>
            )}
          </div>
        )} />
        {editing ? (
          <div className="mt-3">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={3000} aria-label="Edit post" className="input" />
            <div className="mt-2 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save</button>
            </div>
          </div>
        ) : (
          post.content && <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.content}</p>
        )}
        {post.sharedFrom && <SharedEmbed post={post.sharedFrom} />}
      </div>
      {post.image?.url && <img src={post.image.url} alt="Post attachment" className="mt-2 max-h-[34rem] w-full object-cover" loading="lazy" />}

      {(post.likesCount > 0 || post.commentsCount > 0 || post.sharesCount > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted">
          <span>{post.likesCount > 0 && `${post.likesCount} ${post.likesCount === 1 ? "like" : "likes"}`}</span>
          <span>
            {post.commentsCount > 0 && <button className="hover:underline" onClick={() => setShowComments(true)}>{post.commentsCount} {post.commentsCount === 1 ? "comment" : "comments"}</button>}
            {post.commentsCount > 0 && post.sharesCount > 0 && " · "}
            {post.sharesCount > 0 && `${post.sharesCount} ${post.sharesCount === 1 ? "share" : "shares"}`}
          </span>
        </div>
      )}
      <div className="mx-2 mt-2 flex border-t border-line py-1">
        <button onClick={toggleLike} aria-pressed={post.likedByMe} className={`btn-ghost flex-1 !rounded-lg ${post.likedByMe ? "!text-brand-600" : ""}`}><ThumbsUp className={`h-5 w-5 ${post.likedByMe ? "fill-brand-600" : ""}`} />Like</button>
        <button onClick={() => setShowComments((s) => !s)} className="btn-ghost flex-1 !rounded-lg"><MessageCircle className="h-5 w-5" />Comment</button>
        <button onClick={() => setShareOpen(true)} className="btn-ghost flex-1 !rounded-lg"><Repeat2 className="h-5 w-5" />Share</button>
      </div>
      {showComments && <CommentSection post={post} onCountChange={(d) => setPost((p) => ({ ...p, commentsCount: Math.max(p.commentsCount + d, 0) }))} />}

      <ConfirmDialog open={confirmDel} danger loading={deleting} title="Delete post?" message="This will permanently remove your post, its comments and its image." confirmLabel="Delete" onConfirm={del} onCancel={() => setConfirmDel(false)} />
      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share post">
        <textarea value={shareText} onChange={(e) => setShareText(e.target.value)} rows={3} maxLength={3000} placeholder="Add your thoughts (optional)" aria-label="Share comment" className="input" />
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setShareOpen(false)}>Cancel</button>
          <button className="btn-primary" onClick={share} disabled={sharing}>{sharing && <Spinner className="h-4 w-4" />}Share now</button>
        </div>
      </Modal>
    </article>
  );
}
