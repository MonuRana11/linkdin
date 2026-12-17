import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, created, parsePagination, pageMeta } from "../utils/response.js";
import { uploadImage, deleteImage } from "../services/storage.service.js";
import { notify } from "../services/notification.service.js";
import { USER_FIELDS } from "../services/serializers.js";

export const populatePost = [
  { path: "author", select: USER_FIELDS },
  { path: "sharedFrom", populate: { path: "author", select: USER_FIELDS } },
];

export const shapePost = (post, userId) => {
  const o = post.toObject ? post.toObject() : post;
  const likes = (o.likes || []).map(String);
  const { likes: _omit, ...rest } = o;
  return { ...rest, likesCount: likes.length, likedByMe: likes.includes(String(userId)) };
};

const findPostOr404 = async (id) => {
  const post = await Post.findById(id);
  if (!post) throw new AppError("Post not found", 404);
  return post;
};

const assertOwner = (post, user) => {
  if (String(post.author) !== String(user._id)) throw new AppError("You can only modify your own posts", 403);
};

export const getFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = req.query.author ? { author: req.query.author } : {};
  const [posts, total] = await Promise.all([
    Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(populatePost),
    Post.countDocuments(filter),
  ]);
  ok(res, { posts: posts.map((p) => shapePost(p, req.user._id)), pagination: pageMeta(page, limit, total) });
});

export const getPost = asyncHandler(async (req, res) => {
  const post = await findPostOr404(req.params.id);
  await post.populate(populatePost);
  ok(res, { post: shapePost(post, req.user._id) });
});

export const createPost = asyncHandler(async (req, res) => {
  const content = req.body.content || "";
  if (!content && !req.file) throw new AppError("A post needs text or an image", 400);
  const image = req.file ? await uploadImage(req.file, "posts") : undefined;
  let post;
  try {
    post = await Post.create({ author: req.user._id, content, ...(image && { image }) });
  } catch (err) {
    await deleteImage(image); // don't orphan the upload if saving fails
    throw err;
  }
  await post.populate(populatePost);
  created(res, { post: shapePost(post, req.user._id) }, "Post created");
});

export const updatePost = asyncHandler(async (req, res) => {
  const post = await findPostOr404(req.params.id);
  assertOwner(post, req.user);
  post.content = req.body.content;
  post.edited = true;
  await post.save();
  await post.populate(populatePost);
  ok(res, { post: shapePost(post, req.user._id) }, "Post updated");
});

export const deletePost = asyncHandler(async (req, res) => {
  const post = await findPostOr404(req.params.id);
  assertOwner(post, req.user);
  await Promise.all([post.deleteOne(), Comment.deleteMany({ post: post._id })]);
  await deleteImage(post.image);
  ok(res, {}, "Post deleted");
});

export const toggleLike = asyncHandler(async (req, res) => {
  const post = await findPostOr404(req.params.id);
  const liked = post.likes.some((id) => String(id) === String(req.user._id));
  const updated = await Post.findByIdAndUpdate(
    post._id,
    liked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } },
    { new: true }
  );
  if (!liked) await notify({ recipient: post.author, sender: req.user._id, type: "like", post: post._id });
  ok(res, { liked: !liked, likesCount: updated.likes.length });
});

export const getComments = asyncHandler(async (req, res) => {
  await findPostOr404(req.params.id);
  const { page, limit, skip } = parsePagination(req.query, { limit: 10, max: 50 });
  const filter = { post: req.params.id };
  const [comments, total] = await Promise.all([
    Comment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("author", USER_FIELDS),
    Comment.countDocuments(filter),
  ]);
  ok(res, { comments, pagination: pageMeta(page, limit, total) });
});

export const addComment = asyncHandler(async (req, res) => {
  const post = await findPostOr404(req.params.id);
  const comment = await Comment.create({ post: post._id, author: req.user._id, content: req.body.content });
  await Post.updateOne({ _id: post._id }, { $inc: { commentsCount: 1 } });
  await comment.populate("author", USER_FIELDS);
  await notify({ recipient: post.author, sender: req.user._id, type: "comment", post: post._id });
  created(res, { comment }, "Comment added");
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findOne({ _id: req.params.commentId, post: req.params.id });
  if (!comment) throw new AppError("Comment not found", 404);
  const post = await Post.findById(req.params.id);
  const mine = String(comment.author) === String(req.user._id);
  const postOwner = post && String(post.author) === String(req.user._id);
  if (!mine && !postOwner) throw new AppError("You can only delete your own comments", 403);
  await comment.deleteOne();
  await Post.updateOne({ _id: req.params.id }, { $inc: { commentsCount: -1 } });
  ok(res, {}, "Comment deleted");
});

export const sharePost = asyncHandler(async (req, res) => {
  let original = await findPostOr404(req.params.id);
  // Sharing a share points at the original post, avoiding chains.
  if (original.sharedFrom) original = await findPostOr404(original.sharedFrom);
  const post = await Post.create({ author: req.user._id, content: req.body.content || "", sharedFrom: original._id });
  await Post.updateOne({ _id: original._id }, { $inc: { sharesCount: 1 } });
  await post.populate(populatePost);
  created(res, { post: shapePost(post, req.user._id) }, "Post shared");
});
