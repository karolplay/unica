"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CloudinaryMediaUploader, UploadedMedia } from "@/components/cloudinary-media-uploader";
import { useSession } from "@/lib/auth-client";
import { useTranslation } from "@/hooks/useTranslation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Save, ImagePlus } from "lucide-react";

interface Auction {
  id: number;
  jerseyId: number;
  sellerId: number;
  status: string;
}

interface Jersey {
  id: number;
  ivi: string;
  jerseyNumber: number;
  mediaImages: string[] | string | null;
  mediaVideos: string[] | string | null;
}

export default function EditAuctionMediaPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [auction, setAuction] = useState<Auction | null>(null);
  const [jersey, setJersey] = useState<Jersey | null>(null);
  const [images, setImages] = useState<UploadedMedia[]>([]);
  const [videos, setVideos] = useState<UploadedMedia[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (session?.user) {
      fetchData();
    }
  }, [session, resolvedParams.id]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const headers = { Authorization: `Bearer ${token}` };

      // Get current user ID
      const usersRes = await fetch(`/api/users?search=${encodeURIComponent(session?.user?.email || "")}`, {
        headers,
      });
      const users = await usersRes.json();
      const currentUser = users.find((u: any) => u.email === session?.user?.email?.toLowerCase());

      if (!currentUser) {
        toast.error("Usuario no encontrado");
        router.push("/marketplace");
        return;
      }
      setCurrentUserId(currentUser.id);

      // Fetch auction
      const auctionRes = await fetch(`/api/auctions/${resolvedParams.id}`, { headers });
      if (!auctionRes.ok) {
        toast.error("Subasta no encontrada");
        router.push("/marketplace");
        return;
      }
      const auctionData = await auctionRes.json();
      setAuction(auctionData);

      // Verify ownership
      if (auctionData.sellerId !== currentUser.id) {
        toast.error("No tienes permiso para editar esta subasta");
        router.push(`/marketplace/${resolvedParams.id}`);
        return;
      }

      // Fetch jersey
      const jerseyRes = await fetch(`/api/jerseys/${auctionData.jerseyId}`, { headers });
      const jerseyData = await jerseyRes.json();
      setJersey(jerseyData);

      // Parse existing media
      const existingImages = jerseyData.mediaImages 
        ? (typeof jerseyData.mediaImages === 'string' 
          ? JSON.parse(jerseyData.mediaImages) 
          : jerseyData.mediaImages)
        : [];
      
      const existingVideos = jerseyData.mediaVideos
        ? (typeof jerseyData.mediaVideos === 'string'
          ? JSON.parse(jerseyData.mediaVideos)
          : jerseyData.mediaVideos)
        : [];

      // Convert to UploadedMedia format
      const imageMedia: UploadedMedia[] = existingImages.map((url: string, index: number) => ({
        public_id: `existing-image-${index}`,
        secure_url: url,
        resource_type: 'image' as const,
        width: 0,
        height: 0,
        size: 0,
        format: 'unknown',
      }));

      const videoMedia: UploadedMedia[] = existingVideos.map((url: string, index: number) => ({
        public_id: `existing-video-${index}`,
        secure_url: url,
        resource_type: 'video' as const,
        width: 0,
        height: 0,
        size: 0,
        format: 'unknown',
      }));

      setImages(imageMedia);
      setVideos(videoMedia);
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("Error cargando datos");
      router.push("/marketplace");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!jersey || !currentUserId) return;

    if (images.length === 0) {
      toast.error("Debes tener al menos una foto");
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem("bearer_token");
      
      // Extract URLs from media objects
      const mediaImages = images.map((img) => img.secure_url);
      const mediaVideos = videos.map((vid) => vid.secure_url);

      const updateData = {
        mediaImages,
        mediaVideos,
        imageUrl: mediaImages[0] || null, // Update main image to first image
      };

      const res = await fetch(`/api/jerseys/${jersey.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Error actualizando medios");
      }

      toast.success("¡Medios actualizados exitosamente!");
      router.push(`/marketplace/${resolvedParams.id}`);
    } catch (err) {
      console.error("Error saving media:", err);
      toast.error(err instanceof Error ? err.message : "Error guardando cambios");
    } finally {
      setIsSaving(false);
    }
  };

  if (isPending || isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!auction || !jersey) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">No se encontró la subasta</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        {/* Back Button */}
        <Link
          href={`/marketplace/${resolvedParams.id}`}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la subasta
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5" />
              Agregar Fotos y Videos
            </CardTitle>
            <CardDescription>
              Agrega más fotos y videos a tu subasta de la camiseta #{jersey.jerseyNumber} (IVI: {jersey.ivi})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Media Uploader */}
            <div className="space-y-4">
              <div className="bg-muted/50 border border-border rounded-lg p-4">
                <h3 className="text-sm font-medium mb-2">📸 Fotos y Videos Actuales</h3>
                <p className="text-xs text-muted-foreground mb-3">
                  Puedes agregar más fotos y hasta 3 videos en total. Los archivos existentes se mostrarán a continuación.
                </p>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <span className="font-semibold">{images.length}</span> foto(s)
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-semibold">{videos.length}</span> video(s)
                  </div>
                </div>
              </div>

              <CloudinaryMediaUploader
                onImagesChange={setImages}
                onVideosChange={setVideos}
                initialImages={images}
                initialVideos={videos}
                maxVideos={3}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t">
              <Button onClick={handleSave} disabled={isSaving || images.length === 0} className="flex-1">
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Guardar Cambios
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/marketplace/${resolvedParams.id}`)}
                disabled={isSaving}
              >
                Cancelar
              </Button>
            </div>

            {/* Info Notice */}
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-sm text-blue-900 dark:text-blue-100">
                💡 <strong>Consejo:</strong> Las fotos y videos de alta calidad ayudan a los compradores a confiar en tu producto y pueden aumentar las ofertas.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 mt-auto bg-background">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} UN.I.C.A. {t("footer.rights")}
        </div>
      </footer>
    </div>
  );
}
