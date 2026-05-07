import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useLogin, useListPosts, useCreatePost, useDeletePost, getListPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2, Plus, LogOut, ImageOff, CalendarDays, Lock } from "lucide-react";

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export default function AdminPanel() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [token, setToken] = useState<string | null>(() => localStorage.getItem("adminToken"));
  const [adminName, setAdminName] = useState<string | null>(() => localStorage.getItem("adminName"));

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState(false);

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem("adminToken", data.token);
        localStorage.setItem("adminName", data.user.username);
        setToken(data.token);
        setAdminName(data.user.username);
        setLoginError("");
      },
      onError: () => {
        setLoginError("Credenciais inválidas. Tente novamente.");
      }
    }
  });

  const posts = useListPosts();

  const createPost = useCreatePost({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
        setTitle("");
        setDescription("");
        setImageUrl("");
        setEventDate("");
        setCreateError("");
        setCreateSuccess(true);
        setTimeout(() => setCreateSuccess(false), 3000);
      },
      onError: () => {
        setCreateError("Erro ao criar publicação. Verifique os campos e tente novamente.");
      }
    }
  });

  const deletePost = useDeletePost({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
      }
    }
  });

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!username || !password) {
      setLoginError("Preencha usuário e senha.");
      return;
    }
    loginMutation.mutate({ data: { username, password } });
  }

  function handleLogout() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminName");
    setToken(null);
    setAdminName(null);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !description) {
      setCreateError("Título e descrição são obrigatórios.");
      return;
    }
    createPost.mutate({
      data: {
        title,
        description,
        imageUrl: imageUrl || null,
        eventDate: eventDate || null,
      }
    });
  }

  function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja remover esta publicação?")) return;
    deletePost.mutate({ id });
  }

  // Login Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <a href="/" className="font-display text-5xl text-primary block mb-2" data-testid="link-admin-logo">Mix</a>
            <div className="flex items-center justify-center gap-2 text-foreground/40 text-xs uppercase tracking-widest">
              <Lock size={12} />
              Acesso Restrito — Equipe
            </div>
          </div>

          <div className="bg-card border border-border p-10">
            <h2 className="font-display text-3xl text-foreground mb-2">Login da Equipe</h2>
            <p className="text-foreground/40 text-sm mb-8">Entre com suas credenciais de administrador.</p>

            <form onSubmit={handleLogin} className="space-y-4" data-testid="form-admin-login">
              <div>
                <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Usuário</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  data-testid="input-admin-username"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                />
              </div>
              <div>
                <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Senha</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  data-testid="input-admin-password"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                />
              </div>

              {loginError && (
                <p className="text-destructive text-sm" data-testid="text-login-error">{loginError}</p>
              )}

              <Button
                type="submit"
                data-testid="button-admin-login-submit"
                disabled={loginMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-sm font-bold py-5 mt-2"
              >
                {loginMutation.isPending ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <button
                onClick={() => setLocation("/")}
                className="text-foreground/30 hover:text-primary text-xs uppercase tracking-widest transition-colors"
                data-testid="link-back-home"
              >
                Voltar ao site
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Admin Panel
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <a href="/" className="font-display text-3xl text-primary" data-testid="link-admin-panel-logo">Mix</a>
          <span className="text-foreground/30 text-xs uppercase tracking-widest hidden sm:block">Painel Admin</span>
        </div>
        <div className="flex items-center gap-4">
          {adminName && (
            <span className="text-foreground/50 text-xs hidden sm:block">Olá, <span className="text-primary">{adminName}</span></span>
          )}
          <Button
            onClick={handleLogout}
            data-testid="button-admin-logout"
            className="bg-transparent border border-border hover:border-primary/50 text-foreground/50 hover:text-primary rounded-none text-xs uppercase tracking-widest px-4 py-2 flex items-center gap-2"
          >
            <LogOut size={14} />
            Sair
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-12">

        {/* Create Post Form */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Plus size={18} className="text-primary" />
            <h2 className="font-display text-3xl text-foreground">Nova Publicação</h2>
          </div>

          <div className="bg-card border border-border p-8">
            <form onSubmit={handleCreate} className="space-y-5" data-testid="form-create-post">
              <div>
                <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Titulo *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Noite Neon"
                  data-testid="input-post-title"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                />
              </div>
              <div>
                <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Descrição *</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o evento..."
                  rows={4}
                  data-testid="textarea-post-description"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors resize-none"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">URL da Imagem</label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    data-testid="input-post-image-url"
                    className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Data do Evento</label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    data-testid="input-post-event-date"
                    className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                  />
                </div>
              </div>

              {createError && (
                <p className="text-destructive text-sm" data-testid="text-create-error">{createError}</p>
              )}
              {createSuccess && (
                <p className="text-primary text-sm" data-testid="text-create-success">Publicação criada com sucesso!</p>
              )}

              <Button
                type="submit"
                data-testid="button-create-post-submit"
                disabled={createPost.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-sm font-bold px-8 py-4"
              >
                {createPost.isPending ? "Publicando..." : "Publicar"}
              </Button>
            </form>
          </div>
        </section>

        {/* Posts List */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <h2 className="font-display text-3xl text-foreground">Publicações de Festas</h2>
            {posts.data && (
              <span className="border border-primary/30 text-primary text-xs px-2 py-0.5 uppercase tracking-widest">
                {posts.data.length}
              </span>
            )}
          </div>

          {posts.isLoading && (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-card border border-border p-6 flex gap-4">
                  <Skeleton className="w-24 h-24 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!posts.isLoading && (!posts.data || posts.data.length === 0) && (
            <div className="bg-card border border-border p-12 text-center">
              <p className="text-foreground/30 text-sm uppercase tracking-widest">Nenhuma publicação ainda</p>
            </div>
          )}

          {!posts.isLoading && posts.data && posts.data.length > 0 && (
            <div className="space-y-4">
              {posts.data.map((post) => (
                <div
                  key={post.id}
                  data-testid={`card-admin-post-${post.id}`}
                  className="bg-card border border-border p-6 flex flex-col sm:flex-row gap-5 group hover:border-primary/30 transition-colors"
                >
                  {post.imageUrl ? (
                    <div className="w-full sm:w-28 h-28 shrink-0 overflow-hidden">
                      <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-full sm:w-28 h-28 shrink-0 bg-muted border border-border flex items-center justify-center">
                      <ImageOff className="text-primary/20" size={24} />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-xl text-foreground mb-1">{post.title}</h3>
                    {post.eventDate && (
                      <p className="text-primary text-xs uppercase tracking-widest mb-2 flex items-center gap-1">
                        <CalendarDays size={10} />
                        {formatDate(post.eventDate)}
                      </p>
                    )}
                    <p className="text-foreground/55 text-sm leading-relaxed line-clamp-2">{post.description}</p>
                    <p className="text-foreground/25 text-xs mt-2">
                      Publicado em {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                    </p>
                  </div>

                  <div className="shrink-0 flex sm:items-start">
                    <Button
                      onClick={() => handleDelete(post.id)}
                      data-testid={`button-delete-post-${post.id}`}
                      disabled={deletePost.isPending}
                      className="bg-transparent border border-destructive/30 hover:border-destructive hover:bg-destructive/10 text-destructive rounded-none text-xs uppercase tracking-widest px-4 py-2 flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
