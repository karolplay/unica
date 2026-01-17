"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CloudinaryMediaUploader, UploadedMedia } from "@/components/cloudinary-media-uploader";
import { useSession } from "@/lib/auth-client";
import { useTranslation } from "@/hooks/useTranslation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus, Info, Layers } from "lucide-react";

interface Industry {
  id: string;
  name: string;
  slug: string;
}

interface Club {
  id: number;
  name: string;
  city: string;
}

interface Player {
  id: number;
  name: string;
  jerseyNumber: number;
  position: string;
}

export default function CreateAuctionPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [isLoading, setIsLoading] = useState(false);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [images, setImages] = useState<UploadedMedia[]>([]);
  const [videos, setVideos] = useState<UploadedMedia[]>([]);

  const [formData, setFormData] = useState({
    industryId: "",
    clubId: "",
    playerId: "none",
    ivi: "",
    jerseyNumber: "",
    jerseyType: "home",
    size: "M",
    startingPrice: "",
    buyNowPrice: "",
    auctionDays: "7",
    isCollectionOnly: false,
    showEstimatedValue: false,
    estimatedValue: "",
  });

  const [attributes, setAttributes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (session?.user) {
      fetchData();
    }
  }, [session]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const headers = { Authorization: `Bearer ${token}` };

      const [industriesRes, clubsRes, playersRes] = await Promise.all([
        fetch("/api/industries"),
        fetch("/api/clubs", { headers }),
        fetch("/api/players", { headers }),
      ]);

      const [industriesData, clubsData, playersData] = await Promise.all([
        industriesRes.json(),
        clubsRes.json(),
        playersRes.json(),
      ]);

      setIndustries(Array.isArray(industriesData) ? industriesData : []);
      setClubs(Array.isArray(clubsData) ? clubsData : []);
      setPlayers(Array.isArray(playersData) ? playersData : []);
      
      // Set default industry to Soccer if found
      if (Array.isArray(industriesData)) {
        const soccer = industriesData.find(i => i.slug === 'soccer');
        if (soccer) {
          setFormData(prev => ({ ...prev, industryId: soccer.id }));
        }
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error(t("createAuction.errorLoadingData"));
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAttributeChange = (key: string, value: string) => {
    setAttributes(prev => ({ ...prev, [key]: value }));
  };

  const selectedIndustry = industries.find(i => i.id === formData.industryId);
  const isSoccer = selectedIndustry?.slug === 'soccer';
  const isArt = selectedIndustry?.slug === 'fine-art';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session?.user) {
      router.push("/login");
      return;
    }

    // Validations
    if (!formData.industryId) {
      toast.error("Por favor selecciona una industria");
      return;
    }

    if (!formData.ivi || formData.ivi.trim() === "") {
      toast.error(t("createAuction.iviRequired"));
      return;
    }

    if (isSoccer && !formData.clubId) {
      toast.error(t("createAuction.selectClubError"));
      return;
    }

    if (!formData.startingPrice || isNaN(parseFloat(formData.startingPrice))) {
      toast.error(t("createAuction.invalidStartingPrice"));
      return;
    }

    if (images.length === 0) {
      toast.error(t("createAuction.photoRequired"));
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem("bearer_token");
      
      // Get user ID from users table
      const usersRes = await fetch(`/api/users?search=${encodeURIComponent(session.user.email || "")}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const users = await usersRes.json();
      const currentUser = users.find((u: any) => u.email === session.user.email?.toLowerCase());

      if (!currentUser) {
        toast.error(t("createAuction.userNotFound"));
        setIsLoading(false);
        return;
      }

      // Prepare media URLs
      const mediaImages = images.map((img) => img.secure_url);
      const mediaVideos = videos.map((vid) => vid.secure_url);

      // Step 1: Create jersey (Asset)
      const jerseyData: any = {
        industryId: formData.industryId,
        ivi: formData.ivi.trim().toUpperCase(),
        status: "for_sale",
        certificationStatus: "pending_admin",
        isCollectionOnly: formData.isCollectionOnly,
        estimatedValue: formData.estimatedValue || null,
        showEstimatedValue: formData.showEstimatedValue,
        attributes: { ...attributes },
        imageUrl: mediaImages[0] || null,
        mediaImages: mediaImages,
        mediaVideos: mediaVideos,
      };

      if (isSoccer) {
        jerseyData.clubId = parseInt(formData.clubId);
        jerseyData.playerId = formData.playerId !== "none" ? parseInt(formData.playerId) : null;
        jerseyData.jerseyNumber = parseInt(formData.jerseyNumber);
        jerseyData.jerseyType = formData.jerseyType;
        jerseyData.size = formData.size;
      }

      const jerseyRes = await fetch("/api/jerseys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(jerseyData),
      });

      if (!jerseyRes.ok) {
        const error = await jerseyRes.json();
        throw new Error(error.error || t("createAuction.errorCreatingJersey"));
      }

      const newJersey = await jerseyRes.json();

      // Step 2: Create auction
      const startTime = new Date();
      const endTime = new Date();
      endTime.setDate(endTime.getDate() + parseInt(formData.auctionDays));

      const auctionData = {
        jerseyId: newJersey.id,
        sellerId: currentUser.id,
        startingPrice: parseFloat(formData.startingPrice).toFixed(2),
        buyNowPrice: formData.buyNowPrice ? parseFloat(formData.buyNowPrice).toFixed(2) : null,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        status: "active",
      };

      const auctionRes = await fetch("/api/auctions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(auctionData),
      });

      if (!auctionRes.ok) {
        const error = await auctionRes.json();
        throw new Error(error.error || t("createAuction.errorCreatingAuction"));
      }

      const newAuction = await auctionRes.json();

      toast.success(t("createAuction.success"));
      router.push(`/marketplace/${newAuction.id}`);
    } catch (err) {
      console.error("Error creating auction:", err);
      toast.error(err instanceof Error ? err.message : t("createAuction.error"));
    } finally {
      setIsLoading(false);
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
          href="/marketplace"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              {t("createAuction.title")}
            </CardTitle>
            <CardDescription>
              {t("createAuction.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Industry Selection */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Layers className="h-5 w-5" />
                  Industria y Tipo de Activo
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="industryId">Industria *</Label>
                    <Select value={formData.industryId} onValueChange={(value) => handleInputChange("industryId", value)}>
                      <SelectTrigger id="industryId">
                        <SelectValue placeholder="Selecciona industria" />
                      </SelectTrigger>
                      <SelectContent>
                        {industries.map((industry) => (
                          <SelectItem key={industry.id} value={industry.id}>
                            {industry.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ivi">{t("createAuction.ivi")} *</Label>
                    <Input
                      id="ivi"
                      placeholder={t("createAuction.iviPlaceholder")}
                      value={formData.ivi}
                      onChange={(e) => handleInputChange("ivi", e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Soccer Specific Details */}
              {isSoccer && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-lg font-semibold">{t("createAuction.jerseyDetails")}</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="clubId">{t("createAuction.club")} *</Label>
                      <Select value={formData.clubId} onValueChange={(value) => handleInputChange("clubId", value)}>
                        <SelectTrigger id="clubId">
                          <SelectValue placeholder={t("createAuction.selectClub")} />
                        </SelectTrigger>
                        <SelectContent>
                          {clubs.map((club) => (
                            <SelectItem key={club.id} value={club.id.toString()}>
                              {club.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="playerId">{t("createAuction.player")}</Label>
                      <Select value={formData.playerId} onValueChange={(value) => handleInputChange("playerId", value)}>
                        <SelectTrigger id="playerId">
                          <SelectValue placeholder={t("createAuction.selectPlayer")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("createAuction.noPlayer")}</SelectItem>
                          {players.map((player) => (
                            <SelectItem key={player.id} value={player.id.toString()}>
                              #{player.jerseyNumber} - {player.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jerseyNumber">{t("createAuction.jerseyNumber")} *</Label>
                      <Input
                        id="jerseyNumber"
                        type="number"
                        min="1"
                        max="999"
                        placeholder={t("createAuction.jerseyNumberPlaceholder")}
                        value={formData.jerseyNumber}
                        onChange={(e) => handleInputChange("jerseyNumber", e.target.value)}
                        required={isSoccer}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jerseyType">{t("createAuction.jerseyType")}</Label>
                      <Select value={formData.jerseyType} onValueChange={(value) => handleInputChange("jerseyType", value)}>
                        <SelectTrigger id="jerseyType">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="home">{t("jerseyType.home")}</SelectItem>
                          <SelectItem value="away">{t("jerseyType.away")}</SelectItem>
                          <SelectItem value="legend_edition">{t("jerseyType.legendEdition")}</SelectItem>
                          <SelectItem value="match_worn">{t("jerseyType.matchWorn")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="size">{t("createAuction.size")}</Label>
                      <Select value={formData.size} onValueChange={(value) => handleInputChange("size", value)}>
                        <SelectTrigger id="size">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="S">S</SelectItem>
                          <SelectItem value="M">M</SelectItem>
                          <SelectItem value="L">L</SelectItem>
                          <SelectItem value="XL">XL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Art Specific Details */}
              {isArt && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-lg font-semibold">Detalles de la obra</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="artist">Artista</Label>
                      <Input
                        id="artist"
                        placeholder="Nombre del artista"
                        value={attributes.artist || ""}
                        onChange={(e) => handleAttributeChange("artist", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="technique">Técnica</Label>
                      <Input
                        id="technique"
                        placeholder="Ej: Óleo sobre lienzo"
                        value={attributes.technique || ""}
                        onChange={(e) => handleAttributeChange("technique", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Generic/Other Industry attributes */}
              {!isSoccer && !isArt && selectedIndustry && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-lg font-semibold">Atributos específicos</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="brand">Marca / Autor</Label>
                      <Input
                        id="brand"
                        placeholder="Marca o autor del activo"
                        value={attributes.brand || ""}
                        onChange={(e) => handleAttributeChange("brand", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="model">Modelo / Título</Label>
                      <Input
                        id="model"
                        placeholder="Modelo o título del activo"
                        value={attributes.model || ""}
                        onChange={(e) => handleAttributeChange("model", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Media Upload */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-lg font-semibold">{t("createAuction.photosVideos")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("createAuction.mediaDescription")}
                </p>
                <CloudinaryMediaUploader
                  onImagesChange={setImages}
                  onVideosChange={setVideos}
                  maxVideos={3}
                />
              </div>

              {/* Auction Details */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-lg font-semibold">{t("createAuction.auctionDetails")}</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startingPrice">{t("createAuction.startingPrice")} *</Label>
                    <Input
                      id="startingPrice"
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder={t("createAuction.startingPricePlaceholder")}
                      value={formData.startingPrice}
                      onChange={(e) => handleInputChange("startingPrice", e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="buyNowPrice">{t("createAuction.buyNowPrice")}</Label>
                    <Input
                      id="buyNowPrice"
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder={t("createAuction.buyNowPricePlaceholder")}
                      value={formData.buyNowPrice}
                      onChange={(e) => handleInputChange("buyNowPrice", e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="auctionDays">{t("createAuction.duration")}</Label>
                    <Select value={formData.auctionDays} onValueChange={(value) => handleInputChange("auctionDays", value)}>
                      <SelectTrigger id="auctionDays">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">{t("createAuction.1day")}</SelectItem>
                        <SelectItem value="3">{t("createAuction.3days")}</SelectItem>
                        <SelectItem value="7">{t("createAuction.7days")}</SelectItem>
                        <SelectItem value="14">{t("createAuction.14days")}</SelectItem>
                        <SelectItem value="30">{t("createAuction.30days")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex gap-3 pt-4 border-t">
                <Button type="submit" disabled={isLoading} className="flex-1">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("createAuction.creating")}
                    </>
                  ) : (
                    t("createAuction.create")
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/marketplace")}
                  disabled={isLoading}
                >
                  {t("createAuction.cancel")}
                </Button>
              </div>
            </form>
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
