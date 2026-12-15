import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import {
  useListPosts,
  useCreatePost,
  useUpdatePost,
  useDeletePost,
  useUploadImage,
  useGetEventConfig,
  useUpdateEventConfig,
  useListGalleryImages,
  useAddGalleryImage,
  useDeleteGalleryImage,
  getListPostsQueryKey,
  getGetEventConfigQueryKey,
  getListGalleryImagesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Logo } from "@/components/brand/Logo";
import { api, ApiError } from "@/lib/api";
import FinanceTab from "./admin/FinanceTab";
import TeamTab from "./admin/TeamTab";
import TicketsAdminTab from "./admin/TicketsAdminTab";
import SecurityTab from "./admin/SecurityTab";
import { ChangePasswordModal, MfaCodeScreen, MfaSetupScreen } from "./admin/Access";
import { Notice } from "./admin/ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trash2, Plus, LogOut, ImageOff, CalendarDays, Lock, Edit2, X,
  Ticket as TicketIcon, Settings, Image as ImageIcon, Save, Check, Images, Wallet, Users, ScanLine, KeyRound, Loader2, ShieldCheck
} from "lucide-react";

const TOKEN_KEY = "mix_admin_token";

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

// ─── Modal de criação/edição de post ────────────────────────────────────────
function PostModal({
  post,
  onClose,
}: {
  post: { id: string; title: string; description: string; imageUrl?: string | null; eventDate?: string | null } | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const createPost = useCreatePost();
  const updatePost = useUpdatePost();
  const uploadImage = useUploadImage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(post?.title ?? "");
  const [description, setDescription] = useState(post?.description ?? "");
  const [eventDate, setEventDate] = useState(
    post?.eventDate ? new Date(post.eventDate).toISOString().slice(0, 10) : ""
  );
  const [eventTime, setEventTime] = useState(
    post?.eventDate ? new Date(post.eventDate).toISOString().slice(11, 16) : "22:00"
  );
  const [imageUrl, setImageUrl] = useState(post?.imageUrl ?? "");
  const [imagePreview, setImagePreview] = useState(post?.imageUrl ?? "");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const isPending = createPost.isPending || updatePost.isPending;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setImagePreview(base64);
      uploadImage.mutate(
        { data: { data: base64, mimeType: file.type } },
        {
          onSuccess: (res) => { setImageUrl(res.imageUrl); setIsUploading(false); },
          onError: () => { setIsUploading(false); setImagePreview(imageUrl); setError("Erro ao enviar imagem."); },
        }
      );
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !description) { setError("Título e descrição são obrigatórios."); return; }
    setError("");

    let combinedDate: string | null = null;
    if (eventDate) {
      const timeStr = eventTime || "22:00";
      combinedDate = new Date(`${eventDate}T${timeStr}:00`).toISOString();
    }

    const payload = {
      title,
      description,
      imageUrl: imageUrl || null,
      eventDate: combinedDate,
    };

    const onSuccess = () => {
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
      setSuccess(true);
      setTimeout(onClose, 800);
    };
    const onError = () => setError("Erro ao salvar. Tente novamente.");

    if (post) {
      updatePost.mutate({ id: post.id, data: payload }, { onSuccess, onError });
    } else {
      createPost.mutate({ data: payload }, { onSuccess, onError });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-card border border-border w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-8 pt-8 pb-4 border-b border-border">
          <h2 className="font-display text-2xl text-foreground">
            {post ? "Editar Publicação" : "Nova Publicação"}
          </h2>
          <button onClick={onClose} className="text-foreground/40 hover:text-primary transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-8 space-y-5">
          <div>
            <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Imagem</label>
            <div className="flex items-center gap-4">
              <div
                className="w-20 h-20 shrink-0 border border-border bg-background flex items-center justify-center overflow-hidden relative cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Edit2 size={16} className="text-white" />
                    </div>
                  </>
                ) : (
                  <ImageIcon size={24} className="text-foreground/20" />
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="text-xs uppercase tracking-widest border border-border hover:border-primary text-foreground/60 hover:text-primary px-4 py-2 transition-colors"
                >
                  {isUploading ? "Enviando..." : "Selecionar arquivo"}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                <p className="text-foreground/30 text-xs mt-1">JPG, PNG, WEBP</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Título *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Noite Neon"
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
              className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Data do Evento</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground text-sm transition-colors"
              />
            </div>
            <div>
              <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Horário</label>
              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground text-sm transition-colors"
              />
            </div>
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}
          {success && <p className="text-primary text-sm flex items-center gap-2"><Check size={14} /> Salvo com sucesso!</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-border text-foreground/50 hover:text-foreground hover:border-foreground/30 text-xs uppercase tracking-widest py-3 transition-colors"
            >
              Cancelar
            </button>
            <Button
              type="submit"
              disabled={isPending || isUploading}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-xs font-bold py-3"
            >
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Tab: Posts ──────────────────────────────────────────────────────────────
function PostsTab() {
  const queryClient = useQueryClient();
  const posts = useListPosts();
  const deletePost = useDeletePost();
  const [modalPost, setModalPost] = useState<
    { id: string; title: string; description: string; imageUrl?: string | null; eventDate?: string | null } | null | "new"
  >(null);

  function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja remover esta publicação?")) return;
    deletePost.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() }),
    });
  }

  return (
    <>
      {modalPost !== null && (
        <PostModal
          post={modalPost === "new" ? null : modalPost}
          onClose={() => setModalPost(null)}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-3xl text-foreground">Publicações</h2>
        <Button
          onClick={() => setModalPost("new")}
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-xs font-bold flex items-center gap-2"
        >
          <Plus size={14} />
          Nova Publicação
        </Button>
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
              <div className="shrink-0 flex sm:flex-col items-start gap-2">
                <Button
                  onClick={() => setModalPost(post)}
                  className="bg-transparent border border-primary/30 hover:border-primary hover:bg-primary/5 text-primary rounded-none text-xs uppercase tracking-widest px-4 py-2 flex items-center gap-2"
                >
                  <Edit2 size={14} />
                  Editar
                </Button>
                <Button
                  onClick={() => handleDelete(post.id)}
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
    </>
  );
}

// ─── Tab: Fotos da Galeria ───────────────────────────────────────────────────
function GalleryTab() {
  const queryClient = useQueryClient();
  const { data: images, isLoading } = useListGalleryImages();
  const addImage = useAddGalleryImage();
  const deleteImage = useDeleteGalleryImage();
  const uploadImage = useUploadImage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      uploadImage.mutate(
        { data: { data: base64, mimeType: file.type } },
        {
          onSuccess: (res) => {
            const order = (images?.length ?? 0);
            addImage.mutate(
              { data: { imageUrl: res.imageUrl, order } },
              {
                onSuccess: () => {
                  queryClient.invalidateQueries({ queryKey: getListGalleryImagesQueryKey() });
                  setIsUploading(false);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                },
                onError: () => { setIsUploading(false); setError("Erro ao adicionar imagem."); },
              }
            );
          },
          onError: () => { setIsUploading(false); setError("Erro ao enviar imagem."); },
        }
      );
    };
    reader.readAsDataURL(file);
  }

  function handleDelete(id: string) {
    if (!confirm("Remover esta foto da galeria?")) return;
    deleteImage.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListGalleryImagesQueryKey() }),
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-3xl text-foreground">Galeria de Fotos</h2>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-xs font-bold px-5 py-2.5 flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <><div className="w-3 h-3 border-2 border-primary-foreground/50 border-t-primary-foreground rounded-full animate-spin" />Enviando...</>
          ) : (
            <><Plus size={14} />Adicionar Foto</>
          )}
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      </div>

      <p className="text-foreground/40 text-sm mb-6">
        Gerencie as fotos exibidas na galeria do site. Adicione novas ou remova existentes.
      </p>

      {error && <p className="text-destructive text-sm mb-4">{error}</p>}

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      ) : !images || images.length === 0 ? (
        <div className="bg-card border border-border p-16 text-center">
          <div className="w-14 h-14 border border-primary/20 flex items-center justify-center mx-auto mb-4">
            <Images size={24} className="text-primary/30" />
          </div>
          <p className="text-foreground/30 text-sm uppercase tracking-widest mb-2">Nenhuma foto ainda</p>
          <p className="text-foreground/20 text-xs">Clique em "Adicionar Foto" para começar</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img) => (
            <div key={img.id} className="relative aspect-square group overflow-hidden border border-border">
              <img src={img.imageUrl} alt="Foto galeria" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-all duration-300 flex items-center justify-center">
                <button
                  onClick={() => handleDelete(img.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity bg-destructive/90 hover:bg-destructive text-white p-2 rounded-none"
                  title="Remover foto"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab: Evento ─────────────────────────────────────────────────────────────
function EventTab() {
  const queryClient = useQueryClient();
  const { data: config, isLoading } = useGetEventConfig();
  const updateConfig = useUpdateEventConfig();
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("22:00");
  const [eventLocation, setEventLocation] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (config) {
      setEventName(config.eventName ?? "");
      if (config.eventDate) {
        const d = new Date(config.eventDate);
        setEventDate(d.toISOString().slice(0, 10));
        setEventTime(d.toISOString().slice(11, 16));
      } else {
        setEventDate("");
        setEventTime("22:00");
      }
      setEventLocation(config.eventLocation ?? "");
    }
  }, [config]);

  function handleSave() {
    let combinedDate: string | null = null;
    if (eventDate) {
      const timeStr = eventTime || "22:00";
      combinedDate = new Date(`${eventDate}T${timeStr}:00`).toISOString();
    }
    updateConfig.mutate(
      { data: { eventName, eventLocation, eventDate: combinedDate } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetEventConfigQueryKey() });
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        },
      }
    );
  }

  if (isLoading) return <div className="text-foreground/40 text-sm uppercase tracking-widest animate-pulse text-center py-20">Carregando...</div>;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-3xl text-foreground">Configuração do Evento</h2>
        {saved && <span className="text-primary text-xs uppercase tracking-widest flex items-center gap-1"><Check size={12} /> Salvo!</span>}
      </div>
      <p className="text-foreground/40 text-sm mb-8">Esses dados alimentam o destaque de próxima festa na página inicial.</p>

      <div className="bg-card border border-border p-8 space-y-5">
        <div>
          <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Nome do Evento</label>
          <input
            type="text"
            value={eventName}
            onChange={(e) => setEventName(e.target.value)}
            placeholder="Ex: Grande Mix — Edição Especial"
            className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Data do Evento</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground text-sm transition-colors"
            />
          </div>
          <div>
            <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Horário</label>
            <input
              type="time"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground text-sm transition-colors"
            />
          </div>
        </div>
        <div>
          <label className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Local</label>
          <input
            type="text"
            value={eventLocation}
            onChange={(e) => setEventLocation(e.target.value)}
            placeholder="Ex: Mix Club — Goiânia, GO"
            className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
          />
        </div>

        <Button
          onClick={handleSave}
          disabled={updateConfig.isPending}
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-xs font-bold px-8 py-4 flex items-center gap-2"
        >
          <Save size={14} />
          {updateConfig.isPending ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </div>
    </div>
  );
}

// ─── Main: AdminPanel ────────────────────────────────────────────────────────
type Tab = "finance" | "tickets" | "posts" | "gallery" | "event" | "team" | "security";

interface Me {
  id: string;
  username: string;
  role: "admin" | "portaria";
  displayName: string | null;
  mustChangePassword: boolean;
  /** ausente enquanto o servidor ainda está na versão anterior às duas etapas */
  mfaEnabled?: boolean;
  mfaOk?: boolean;
}

/** Sem mexer no painel por esse tempo, a sessão é encerrada (computador esquecido aberto). */
const IDLE_LOGOUT_MS = 30 * 60_000;

export default function AdminPanel() {
  const [, setLocation] = useLocation();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [me, setMe] = useState<Me | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("finance");
  const [showPwd, setShowPwd] = useState(false);
  const [notice, setNotice] = useState("");
  const adminName = me?.displayName || me?.username || null;

  // Confere se o login salvo ainda vale (logins antigos/inseguros são descartados)
  useEffect(() => {
    if (!token) return;
    api<Me>("/auth/me", { token })
      .then(setMe)
      .catch(() => handleLogout());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // A API recusou a sessão (expirou ou foi encerrada em outro aparelho): confere de novo
  useEffect(() => {
    const recheck = () => {
      const t = localStorage.getItem(TOKEN_KEY);
      if (!t) return;
      api<Me>("/auth/me", { token: t }).then(setMe).catch(() => handleLogout());
    };
    window.addEventListener("mix-admin-denied", recheck);
    return () => window.removeEventListener("mix-admin-denied", recheck);
  }, []);

  // Sai sozinho depois de um tempo parado
  useEffect(() => {
    if (!me?.mfaOk) return;
    let last = Date.now();
    const touch = () => { last = Date.now(); };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const id = setInterval(() => {
      if (Date.now() - last < IDLE_LOGOUT_MS) return;
      handleLogout();
      setLoginError("Sessão encerrada por inatividade. Entre de novo.");
    }, 15_000);
    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [me?.mfaOk]);

  /** Guarda o token da nova etapa e recarrega os dados do usuário. */
  function applyToken(t: string | undefined) {
    if (!t) {
      // servidor na versão anterior: não troca o token, só recarrega os dados do usuário
      api<Me>("/auth/me", { token }).then(setMe).catch(() => handleLogout());
      return;
    }
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!username || !password) { setLoginError("Preencha usuário e senha."); return; }
    setLoggingIn(true);
    setLoginError("");
    try {
      const data = await api<{ token: string; user: Me }>("/auth/login", { body: { username, password } });
      localStorage.setItem("adminName", data.user.username);
      setMe(null);
      applyToken(data.token);
      setPassword("");
    } catch (ex) {
      setLoginError((ex as ApiError).message || "Credenciais inválidas. Tente novamente.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("adminName");
    setToken(null);
    setMe(null);
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <Link href="/" className="inline-block mb-3"><Logo size={56} /></Link>
            <div className="flex items-center justify-center gap-2 text-foreground/40 text-xs uppercase tracking-widest">
              <Lock size={12} />
              Acesso Restrito — Equipe
            </div>
          </div>

          <div className="bg-card border border-border p-10">
            <h2 className="font-display text-3xl text-foreground mb-2">Login da Equipe</h2>
            <p className="text-foreground/40 text-sm mb-8">Entre com suas credenciais de administrador.</p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-usuario" className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Usuário</label>
                <input
                  id="login-usuario"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                />
              </div>
              <div>
                <label htmlFor="login-senha" className="block text-foreground/50 text-xs uppercase tracking-widest mb-2">Senha</label>
                <input
                  id="login-senha"
                  type="password"
                  autoComplete="current-password"
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-background border border-border focus:border-primary outline-none px-4 py-3 text-foreground placeholder:text-foreground/25 text-sm transition-colors"
                />
              </div>

              {loginError && <p className="text-destructive text-sm">{loginError}</p>}

              <Button
                type="submit"
                disabled={loggingIn}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-none uppercase tracking-widest text-sm font-bold py-5 mt-2"
              >
                {loggingIn ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <button
                onClick={() => setLocation("/")}
                className="text-foreground/30 hover:text-primary text-xs uppercase tracking-widest transition-colors"
              >
                Voltar ao site
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  }

  if (me.role !== "admin") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md text-center border border-white/10 bg-card p-10">
          <ScanLine className="mx-auto text-primary mb-4" />
          <h2 className="font-display text-3xl mb-3">Acesso de portaria</h2>
          <p className="text-foreground/55 text-sm mb-8">Seu usuário é da portaria. Use a tela de leitura de ingressos.</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => setLocation("/portaria")} className="bg-primary text-black rounded-none uppercase tracking-widest text-xs font-bold px-6 py-5">
              Abrir portaria
            </Button>
            <Button onClick={handleLogout} className="bg-transparent border border-white/15 text-foreground/60 rounded-none uppercase tracking-widest text-xs px-6 py-5">
              Sair
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Ordem das etapas: código do aplicativo → senha forte → ativar o aplicativo → painel
  if (me.mfaEnabled && !me.mfaOk) {
    return <MfaCodeScreen token={token} onLogout={handleLogout} onDone={(t, n) => { setNotice(n ?? ""); applyToken(t); }} />;
  }
  if (me.mustChangePassword) {
    return (
      <div className="min-h-screen bg-background">
        <ChangePasswordModal token={token} username={me.username} forced onClose={() => {}} onDone={applyToken} />
      </div>
    );
  }
  // Quem exige a segunda etapa é o servidor. Se ele ainda não foi atualizado, o painel abre como antes.
  if (me.mfaEnabled === false) {
    return <MfaSetupScreen token={token} onLogout={handleLogout} onDone={applyToken} />;
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "finance", label: "Financeiro", icon: <Wallet size={14} /> },
    { id: "tickets", label: "Ingressos", icon: <TicketIcon size={14} /> },
    { id: "posts", label: "Festas", icon: <ImageIcon size={14} /> },
    { id: "gallery", label: "Fotos", icon: <Images size={14} /> },
    { id: "event", label: "Evento", icon: <Settings size={14} /> },
    { id: "team", label: "Equipe", icon: <Users size={14} /> },
    { id: "security", label: "Segurança", icon: <ShieldCheck size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/"><Logo size={34} /></Link>
          <span className="text-foreground/30 text-xs uppercase tracking-widest hidden sm:block">Painel Admin</span>
        </div>
        <div className="flex items-center gap-4">
          {adminName && (
            <span className="text-foreground/50 text-xs hidden sm:block">
              Olá, <span className="text-primary">{adminName}</span>
            </span>
          )}
          <Button
            onClick={() => setShowPwd(true)}
            className="bg-transparent border border-border hover:border-primary/50 text-foreground/50 hover:text-primary rounded-none text-xs uppercase tracking-widest px-3 py-2 flex items-center gap-2"
            title="Alterar senha"
            aria-label="Alterar senha"
          >
            <KeyRound size={14} />
          </Button>
          <Button
            onClick={handleLogout}
            className="bg-transparent border border-border hover:border-primary/50 text-foreground/50 hover:text-primary rounded-none text-xs uppercase tracking-widest px-4 py-2 flex items-center gap-2"
          >
            <LogOut size={14} />
            Sair
          </Button>
        </div>
      </header>

      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex gap-0 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 text-xs uppercase tracking-widest font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-foreground/40 hover:text-foreground/70"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-10">
        {notice && <div className="mb-6"><Notice kind="warn">{notice}</Notice></div>}
        {activeTab === "finance" && <FinanceTab />}
        {activeTab === "tickets" && <TicketsAdminTab />}
        {activeTab === "posts" && <PostsTab />}
        {activeTab === "gallery" && <GalleryTab />}
        {activeTab === "event" && <EventTab />}
        {activeTab === "team" && <TeamTab currentUserId={me.id} />}
        {activeTab === "security" && <SecurityTab onNewToken={applyToken} />}
      </main>

      {showPwd && (
        <ChangePasswordModal
          token={token}
          username={me.username}
          forced={false}
          onClose={() => setShowPwd(false)}
          onDone={(t) => {
            setShowPwd(false);
            applyToken(t);
            setNotice("Senha alterada. Os outros aparelhos saíram do painel.");
          }}
        />
      )}
    </div>
  );
}
