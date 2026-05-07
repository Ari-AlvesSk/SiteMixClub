import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  useLogout,
  useListPosts,
  useCreatePost,
  useUpdatePost,
  useDeletePost,
  useUploadImage,
  useListTickets,
  useUpdateTickets,
  useGetEventConfig,
  useUpdateEventConfig,
  getListPostsQueryKey,
  getListTicketsQueryKey,
  getGetEventConfigQueryKey,
} from "@workspace/api-client-react";
import type { Post, TicketInput, EventConfigInput } from "@workspace/api-client-react/src/generated/api.schemas";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Plus, Image as ImageIcon, Trash2, Edit2, Calendar, MapPin, Ticket as TicketIcon } from "lucide-react";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading: loadingAuth, error: authError } = useGetMe({
    query: {
      retry: false,
    }
  });

  const logoutMutation = useLogout();

  useEffect(() => {
    if (authError || (!loadingAuth && !user)) {
      setLocation("/admin");
    }
  }, [user, loadingAuth, authError, setLocation]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        localStorage.removeItem("mix_admin_token");
        setLocation("/admin");
      },
      onError: () => {
        // Fallback
        localStorage.removeItem("mix_admin_token");
        setLocation("/admin");
      }
    });
  };

  if (loadingAuth || !user) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-primary neon-text text-xl">Verificando acesso...</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="border-b border-white/10 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="font-black text-xl tracking-tighter uppercase text-white">
            Mix Club <span className="text-primary ml-2 text-sm tracking-widest">Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Olá, {user.username}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-white">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-10">
        <Tabs defaultValue="posts" className="space-y-8">
          <TabsList className="bg-card border border-white/10 p-1">
            <TabsTrigger value="posts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground uppercase tracking-widest text-xs font-bold">Publicações</TabsTrigger>
            <TabsTrigger value="tickets" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground uppercase tracking-widest text-xs font-bold">Ingressos</TabsTrigger>
            <TabsTrigger value="event" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground uppercase tracking-widest text-xs font-bold">Configuração Evento</TabsTrigger>
          </TabsList>

          <TabsContent value="posts">
            <PostsManager />
          </TabsContent>

          <TabsContent value="tickets">
            <TicketsManager />
          </TabsContent>

          <TabsContent value="event">
            <EventConfigManager />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Posts Manager
// -----------------------------------------------------------------------------
function PostsManager() {
  const { data: posts, isLoading } = useListPosts();
  const deletePostMutation = useDeletePost();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleDelete = (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta publicação?")) return;
    deletePostMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Publicação excluída" });
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
      }
    });
  };

  const openCreate = () => {
    setEditingPost(null);
    setIsModalOpen(true);
  };

  const openEdit = (post: Post) => {
    setEditingPost(post);
    setIsModalOpen(true);
  };

  return (
    <Card className="border-white/10 bg-card shadow-2xl">
      <CardHeader className="flex flex-row items-center justify-between pb-6">
        <div>
          <CardTitle className="text-2xl font-black uppercase tracking-tight text-white">Publicações</CardTitle>
          <CardDescription>Gerencie o feed da página inicial</CardDescription>
        </div>
        <Button onClick={openCreate} className="bg-primary hover:bg-primary/90 text-white uppercase tracking-widest text-xs font-bold">
          <Plus className="w-4 h-4 mr-2" />
          Nova Publicação
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-10 text-muted-foreground animate-pulse">Carregando...</div>
        ) : (
          <div className="rounded-md border border-white/10 overflow-hidden">
            <Table>
              <TableHeader className="bg-background">
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="w-20">Imagem</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Data do Evento</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts?.length === 0 && (
                  <TableRow className="border-white/10">
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Nenhuma publicação encontrada.</TableCell>
                  </TableRow>
                )}
                {posts?.map((post) => (
                  <TableRow key={post.id} className="border-white/10 hover:bg-white/5 transition-colors">
                    <TableCell>
                      {post.imageUrl ? (
                        <div className="w-12 h-12 rounded bg-muted/20 overflow-hidden">
                          <img src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded bg-muted/20 flex items-center justify-center text-muted-foreground">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-bold text-white">{post.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{post.description}</div>
                    </TableCell>
                    <TableCell>
                      {post.eventDate ? format(new Date(post.eventDate), "dd/MM/yyyy HH:mm") : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(post)} className="text-muted-foreground hover:text-primary">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(post.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <PostModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        post={editingPost} 
      />
    </Card>
  );
}

function PostModal({ isOpen, onClose, post }: { isOpen: boolean; onClose: () => void; post: Post | null }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createPostMutation = useCreatePost();
  const updatePostMutation = useUpdatePost();
  const uploadImageMutation = useUploadImage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (post) {
        setTitle(post.title);
        setDescription(post.description);
        setEventDate(post.eventDate ? new Date(post.eventDate).toISOString().slice(0, 16) : "");
        setImageUrl(post.imageUrl || "");
        setImagePreview(post.imageUrl || "");
      } else {
        setTitle("");
        setDescription("");
        setEventDate("");
        setImageUrl("");
        setImagePreview("");
      }
    }
  }, [isOpen, post]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64string = event.target?.result as string;
      setImagePreview(base64string); // Show preview immediately
      
      uploadImageMutation.mutate({ data: { data: base64string, mimeType: file.type } }, {
        onSuccess: (res) => {
          setImageUrl(res.imageUrl);
          setIsUploading(false);
          toast({ title: "Imagem enviada com sucesso" });
        },
        onError: () => {
          setIsUploading(false);
          setImagePreview(imageUrl); // Revert preview on error
          toast({ title: "Erro ao enviar imagem", variant: "destructive" });
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!title || !description) {
      toast({ title: "Preencha título e descrição", variant: "destructive" });
      return;
    }

    const payload = {
      title,
      description,
      imageUrl: imageUrl || null,
      eventDate: eventDate ? new Date(eventDate).toISOString() : null,
    };

    if (post) {
      updatePostMutation.mutate({ id: post.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
          toast({ title: "Publicação atualizada" });
          onClose();
        }
      });
    } else {
      createPostMutation.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
          toast({ title: "Publicação criada" });
          onClose();
        }
      });
    }
  };

  const isPending = createPostMutation.isPending || updatePostMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-card border-white/10 sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-tight text-white">
            {post ? "Editar Publicação" : "Nova Publicação"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Imagem</label>
            <div className="flex items-center gap-4">
              <div 
                className="w-24 h-24 rounded-lg bg-background border border-white/10 flex items-center justify-center overflow-hidden relative group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Edit2 className="w-5 h-5 text-white" />
                    </div>
                  </>
                ) : (
                  <ImageIcon className="w-8 h-8 text-muted-foreground" />
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <Button 
                  variant="outline" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="border-white/10"
                >
                  Selecionar Imagem
                </Button>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                <p className="text-xs text-muted-foreground mt-2">Recomendado: Proporção 4:5 (Ex: 1080x1350px)</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Título</label>
            <Input 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="Ex: Festa Neon"
              className="bg-background/50 border-white/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Descrição</label>
            <Textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Detalhes da publicação..."
              className="bg-background/50 border-white/10 min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Data do Evento Relacionado (Opcional)</label>
            <Input 
              type="datetime-local" 
              value={eventDate} 
              onChange={(e) => setEventDate(e.target.value)}
              className="bg-background/50 border-white/10"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={isPending || isUploading}>Cancelar</Button>
          <Button 
            onClick={handleSave} 
            disabled={isPending || isUploading}
            className="bg-primary hover:bg-primary/90 text-white uppercase tracking-widest text-xs font-bold"
          >
            {isPending ? "Salvando..." : "Salvar Publicação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -----------------------------------------------------------------------------
// Tickets Manager
// -----------------------------------------------------------------------------
function TicketsManager() {
  const { data: tickets, isLoading } = useListTickets();
  const updateTicketsMutation = useUpdateTickets();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState<TicketInput[]>([]);

  useEffect(() => {
    if (tickets && formData.length === 0) {
      setFormData(tickets.map(t => ({ name: t.name, price: t.price, description: t.description })));
    }
  }, [tickets, formData.length]);

  const handleChange = (index: number, field: keyof TicketInput, value: string | number) => {
    const newFormData = [...formData];
    newFormData[index] = { ...newFormData[index], [field]: value };
    setFormData(newFormData);
  };

  const handleSave = () => {
    updateTicketsMutation.mutate({ data: formData }, {
      onSuccess: () => {
        toast({ title: "Ingressos atualizados" });
        queryClient.invalidateQueries({ queryKey: getListTicketsQueryKey() });
      }
    });
  };

  return (
    <Card className="border-white/10 bg-card shadow-2xl">
      <CardHeader className="pb-6">
        <CardTitle className="text-2xl font-black uppercase tracking-tight text-white">Lotes de Ingressos</CardTitle>
        <CardDescription>Configure os preços e descrições dos ingressos</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-10 text-muted-foreground animate-pulse">Carregando...</div>
        ) : (
          <div className="space-y-8">
            {formData.map((ticket, index) => (
              <div key={index} className="p-6 rounded-xl border border-white/5 bg-background/30 space-y-4">
                <div className="flex items-center gap-2 mb-4 text-primary">
                  <TicketIcon className="w-5 h-5" />
                  <h3 className="font-bold uppercase tracking-widest text-sm">Lote {index + 1}</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Nome</label>
                    <Input 
                      value={ticket.name} 
                      onChange={(e) => handleChange(index, 'name', e.target.value)}
                      className="bg-background/50 border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Preço (R$)</label>
                    <Input 
                      type="number" 
                      step="0.01"
                      value={ticket.price} 
                      onChange={(e) => handleChange(index, 'price', parseFloat(e.target.value))}
                      className="bg-background/50 border-white/10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Descrição</label>
                  <Input 
                    value={ticket.description} 
                    onChange={(e) => handleChange(index, 'description', e.target.value)}
                    className="bg-background/50 border-white/10"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-6 border-t border-white/5">
        <Button 
          onClick={handleSave} 
          disabled={updateTicketsMutation.isPending || isLoading}
          className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white uppercase tracking-widest text-xs font-bold"
        >
          {updateTicketsMutation.isPending ? "Salvando..." : "Salvar Todos os Lotes"}
        </Button>
      </CardFooter>
    </Card>
  );
}

// -----------------------------------------------------------------------------
// Event Config Manager
// -----------------------------------------------------------------------------
function EventConfigManager() {
  const { data: config, isLoading } = useGetEventConfig();
  const updateConfigMutation = useUpdateEventConfig();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");

  useEffect(() => {
    if (config) {
      setEventName(config.eventName || "");
      setEventDate(config.eventDate ? new Date(config.eventDate).toISOString().slice(0, 16) : "");
      setEventLocation(config.eventLocation || "");
    }
  }, [config]);

  const handleSave = () => {
    const payload: EventConfigInput = {
      eventName,
      eventLocation,
      eventDate: eventDate ? new Date(eventDate).toISOString() : null,
    };

    updateConfigMutation.mutate({ data: payload }, {
      onSuccess: () => {
        toast({ title: "Configurações atualizadas" });
        queryClient.invalidateQueries({ queryKey: getGetEventConfigQueryKey() });
      }
    });
  };

  return (
    <Card className="border-white/10 bg-card shadow-2xl max-w-2xl">
      <CardHeader className="pb-6">
        <CardTitle className="text-2xl font-black uppercase tracking-tight text-white">Configuração do Evento</CardTitle>
        <CardDescription>Estes dados alimentam o contador regressivo na página inicial</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-10 text-muted-foreground animate-pulse">Carregando...</div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <TicketIcon className="w-4 h-4" /> Nome do Evento
              </label>
              <Input 
                value={eventName} 
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Ex: Baile do DJ X"
                className="bg-background/50 border-white/10"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Data e Hora do Evento
              </label>
              <Input 
                type="datetime-local" 
                value={eventDate} 
                onChange={(e) => setEventDate(e.target.value)}
                className="bg-background/50 border-white/10"
              />
              <p className="text-xs text-muted-foreground mt-1">Se estiver vazio, o site mostrará "Em breve".</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Localização
              </label>
              <Input 
                value={eventLocation} 
                onChange={(e) => setEventLocation(e.target.value)}
                placeholder="Ex: Mix Club"
                className="bg-background/50 border-white/10"
              />
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-6 border-t border-white/5">
        <Button 
          onClick={handleSave} 
          disabled={updateConfigMutation.isPending || isLoading}
          className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white uppercase tracking-widest text-xs font-bold"
        >
          {updateConfigMutation.isPending ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </CardFooter>
    </Card>
  );
}
