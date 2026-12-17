import { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Image as ImageIcon, X } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, Spinner } from "./ui";
import { pickValidImage } from "./ImagePicker";
import { postApi } from "../api/services";
import { getErrorMessage } from "../api/client";

export default function PostComposer({ onCreated }) {
  const user = useSelector((s) => s.auth.user);
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const choose = (e) => {
    const f = pickValidImage(e);
    if (!f) return;
    setImage(f);
    setPreview(URL.createObjectURL(f));
  };
  const clearImage = () => { setImage(null); setPreview(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !image) return;
    setBusy(true);
    try {
      const { post } = await postApi.create({ content: content.trim(), image });
      setContent(""); clearImage();
      toast.success("Post published");
      onCreated?.(post);
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="card p-4" aria-label="Create a post">
      <div className="flex gap-3">
        <Avatar user={user} size="md" />
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={content ? 4 : 2} maxLength={3000}
          placeholder={`What do you want to talk about, ${user?.firstName}?`} aria-label="Post content"
          className="w-full resize-none rounded-xl border border-line px-4 py-3 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20" />
      </div>
      {preview && (
        <div className="relative ml-15 mt-3">
          <img src={preview} alt="Selected upload preview" className="max-h-72 w-full rounded-lg object-cover" />
          <button type="button" onClick={clearImage} aria-label="Remove image" className="absolute right-2 top-2 rounded-full bg-ink/70 p-1.5 text-white hover:bg-ink"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between pl-15">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={choose} className="hidden" data-testid="post-image-input" />
        <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost !px-3 text-brand-600"><ImageIcon className="h-5 w-5" />Photo</button>
        <div className="flex items-center gap-3">
          {content.length > 2500 && <span className="text-xs text-muted">{3000 - content.length} left</span>}
          <button type="submit" className="btn-primary" disabled={busy || (!content.trim() && !image)}>{busy && <Spinner className="h-4 w-4" />}Post</button>
        </div>
      </div>
    </form>
  );
}
