import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../state/auth";
import { postsApi, Post, Comment } from "../services/api";
import { Link } from "react-router-dom";

const CommentsSection: React.FC<{ post: Post }> = ({ post }) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const commentsQuery = useQuery({
    queryKey: ["comments", post.id],
    queryFn: () => postsApi.listComments(post.id),
    enabled: open,
  });

  const addComment = useMutation({
    mutationFn: (body: string) => postsApi.addComment(post.id, { body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", post.id] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      setDraft("");
    },
  });

  return (
    <div className="comments">
      <button className="btn btn-ghost" onClick={() => setOpen((v) => !v)}>
        {open ? "Ocultar comentarios" : `Ver comentarios (${post.comments_count})`}
      </button>
      {open && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
          {commentsQuery.isLoading && <div className="text-muted">Cargando comentarios...</div>}
          {commentsQuery.data?.map((comment: Comment) => (
            <div key={comment.id} className="comment">
              <strong>
                {comment.author.first_name} {comment.author.last_name}
              </strong>
              <div className="text-muted" style={{ fontSize: 12 }}>
                {new Date(comment.created_at).toLocaleString()}
              </div>
              <p style={{ margin: "4px 0 0" }}>{comment.body}</p>
            </div>
          ))}
          <form
            className="form-inline"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              addComment.mutate(draft.trim());
            }}
          >
            <input
              className="input"
              placeholder="Escribe un comentario"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={addComment.isPending}
            />
            <button className="btn btn-primary" type="submit" disabled={addComment.isPending}>
              {addComment.isPending ? "Enviando..." : "Comentar"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export const MainPage: React.FC = () => {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");

  const postsQuery = useQuery({
    queryKey: ["posts"],
    queryFn: () => postsApi.list(),
  });

  const createPost = useMutation({
    mutationFn: (body: string) => postsApi.create({ body }),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const toggleLike = useMutation({
    mutationFn: (postId: string) => postsApi.toggleLike(postId),
    onSuccess: (updated) => {
      queryClient.setQueryData<Post[]>(["posts"], (old) => {
        if (!old) return old;
        return old.map((p) => (p.id === updated.id ? updated : p));
      });
    },
  });

  return (
    <AppLayout>
      <div className="layout">
        <aside className="card" style={{ position: "sticky", top: 80, height: "fit-content" }}>
          <h3 style={{ marginTop: 0 }}>Tu perfil</h3>
          {session ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="avatar" style={{ width: 54, height: 54, fontSize: 20 }}>
                {`${session.user.first_name.charAt(0)}${session.user.last_name.charAt(0)}`.toUpperCase()}
              </div>
              <div>
                <strong>
                  {session.user.first_name} {session.user.last_name}
                </strong>
                <p className="text-muted">{session.user.email}</p>
              </div>
              <div className="badge">Activo</div>
            </div>
          ) : (
            <p className="text-muted">Inicia sesión para personalizar tu feed.</p>
          )}
        </aside>

        <section className="feed">
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0 }}>Publica algo</h2>
            <textarea
              className="input"
              placeholder="Comparte un update con tu red"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
            />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                className="btn btn-primary"
                onClick={() => draft.trim() && createPost.mutate(draft.trim())}
                disabled={createPost.isPending}
              >
                {createPost.isPending ? "Publicando..." : "Publicar"}
              </button>
            </div>
          </div>

          {postsQuery.isLoading && <div className="card text-muted">Cargando feed...</div>}
          {postsQuery.data?.map((post) => (
            <article key={post.id} className="card post-card">
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <div className="avatar">
                  {`${post.author.first_name.charAt(0)}${post.author.last_name.charAt(0)}`.toUpperCase()}
                </div>
                <div>
                  <strong>
                    {post.author.first_name} {post.author.last_name}
                  </strong>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    {new Date(post.created_at).toLocaleString()}
                  </div>
                </div>
              </div>
              <p style={{ margin: "12px 0 0" }}>{post.body}</p>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
                <button
                  className={`btn ${post.liked_by_me ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => toggleLike.mutate(post.id)}
                  disabled={toggleLike.isPending}
                >
                  {post.liked_by_me ? "Quitar me gusta" : "Me gusta"} ({post.likes_count})
                </button>
                <span className="badge">{post.comments_count} comentarios</span>
              </div>
              <CommentsSection post={post} />
            </article>
          ))}
        </section>

        <aside className="card" style={{ position: "sticky", top: 80, height: "fit-content" }}>
          <h3 style={{ marginTop: 0 }}>Chat en directo</h3>
          <p className="text-muted">Conecta con tu equipo en tiempo real.</p>
          <Link to="/chat" className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }}>
            Abrir chat
          </Link>
        </aside>
      </div>
    </AppLayout>
  );
};
