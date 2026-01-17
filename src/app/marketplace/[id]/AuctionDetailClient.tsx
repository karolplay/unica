"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/useTranslation";
import { toast } from "sonner";
import {
  Shield,
  CheckCircle2,
  Users,
  Trophy,
  Calendar,
  Clock,
  TrendingUp,
  MapPin,
  ArrowLeft,
  Loader2,
  User,
  Hash,
  Shirt,
  Ruler,
  FileText,
  Play,
  Edit,
  Smartphone,
  Download,
  Box,
  Tag,
  Info
} from "lucide-react";

interface AuctionDetailClientProps {
  auction: any;
  jersey: any;
  hasSession: boolean;
  currentUserId: number | null;
}

export function AuctionDetailClient({ 
  auction, 
  jersey, 
  hasSession, 
  currentUserId 
}: AuctionDetailClientProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isPlacingBid, setIsPlacingBid] = useState(false);
  const [bidAmount, setBidAmount] = useState("");
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);

  const player = jersey?.player;
  const club = jersey?.club;
  const match = jersey?.match;
  const bids = auction?.bids || [];
  const certifications = jersey?.history || [];
  const hashes = jersey?.hashes || [];
  const nfcTag = jersey?.nfcTag;

  const mediaImages = typeof jersey?.mediaImages === 'string' ? JSON.parse(jersey.mediaImages) : (jersey?.mediaImages || []);
  const mediaVideos = typeof jersey?.mediaVideos === 'string' ? JSON.parse(jersey.mediaVideos) : (jersey?.mediaVideos || []);

  const mediaItems = [
    ...mediaImages.map((url: string) => ({ type: 'image' as const, url })),
    ...mediaVideos.map((url: string) => ({ type: 'video' as const, url })),
  ];

  const handlePlaceBid = async () => {
    if (!hasSession) {
      router.push("/login");
      return;
    }

    if (!bidAmount || parseFloat(bidAmount) <= parseFloat(auction?.currentPrice || "0")) {
      toast.error(t("marketplace.minimumBid") + ": $" + (parseFloat(auction?.currentPrice || "0") + 1).toFixed(2));
      return;
    }

    setIsPlacingBid(true);

    try {
      const token = localStorage.getItem("bearer_token");
      
      const res = await fetch("/api/bids", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          auctionId: auction?.id,
          bidAmount: parseFloat(bidAmount).toFixed(2),
          bidTime: new Date().toISOString(),
        }),
      });

      if (res.ok) {
        toast.success(t("success"));
        setBidAmount("");
        router.refresh(); // Refresh server component data
      } else {
        const error = await res.json();
        toast.error(error.error || t("error"));
      }
    } catch (err) {
      console.error("Error placing bid:", err);
      toast.error(t("error"));
    } finally {
      setIsPlacingBid(false);
    }
  };

  const getTimeRemaining = () => {
    if (!auction) return "";
    const end = new Date(auction.endTime).getTime();
    const now = new Date().getTime();
    const diff = end - now;

    if (diff <= 0) return t("marketplace.auctionEnded");

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getJerseyTypeLabel = (type: string) => {
    switch (type) {
      case "home": return t("jerseyType.home");
      case "away": return t("jerseyType.away");
      case "legend_edition": return t("jerseyType.legendEdition");
      case "match_worn": return t("jerseyType.matchWorn");
      default: return type;
    }
  };

  const currentMedia = mediaItems.length > 0 ? mediaItems[selectedMediaIndex] : null;
  const isOwner = currentUserId !== null && currentUserId === auction.sellerId;
  const isArt = jersey.industry?.slug === 'fine-art';
  const isSoccer = jersey.industry?.slug === 'soccer';

  return (
    <>
      {/* Back Button */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>
        
        {/* Edit Button for Owner */}
        {isOwner && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/marketplace/${auction.id}/edit`)}
            className="gap-2"
          >
            <Edit className="h-4 w-4" />
            {t("marketplace.addMedia")}
          </Button>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Column - Media Gallery & Details */}
        <div className="space-y-6">
          {/* Media Gallery */}
          <Card className="overflow-hidden">
            <div className="relative aspect-square bg-gradient-to-br from-muted via-background to-muted/50">
              {currentMedia ? (
                <>
                  {currentMedia.type === 'image' ? (
                    <Image
                      src={currentMedia.url}
                      alt={jersey.ivi}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="relative w-full h-full bg-black">
                      <video
                        src={currentMedia.url}
                        controls
                        className="w-full h-full object-contain"
                        preload="metadata"
                      />
                    </div>
                  )}
                </>
              ) : jersey.imageUrl ? (
                <Image
                  src={jersey.imageUrl}
                  alt={jersey.ivi}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-8xl font-bold text-muted-foreground/20">
                    {jersey.jerseyNumber ? `#${jersey.jerseyNumber}` : "?"}
                  </span>
                </div>
              )}
              <Badge className="absolute top-4 right-4 bg-green-500">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                {t("marketplace.verified")}
              </Badge>
            </div>

            {/* Thumbnails */}
            {mediaItems.length > 0 && (
              <div className="p-4 bg-muted/50">
                <div className="flex gap-2 overflow-x-auto">
                  {mediaItems.map((media, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedMediaIndex(index)}
                      className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                        selectedMediaIndex === index
                          ? 'border-primary'
                          : 'border-transparent hover:border-muted-foreground/50'
                      }`}
                    >
                      {media.type === 'image' ? (
                        <Image
                          src={media.url}
                          alt={`Thumbnail ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-black flex items-center justify-center">
                          <Play className="h-8 w-8 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Asset Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Box className="h-5 w-5" />
                Detalles del activo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Industria</p>
                    <p className="font-medium">{jersey.industry?.name || "General"}</p>
                  </div>
                </div>

                {isSoccer && (
                  <>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("jersey.player")}</p>
                        <p className="font-medium">{player?.name || `Jersey #${jersey.jerseyNumber}`}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("jersey.club")}</p>
                        <p className="font-medium">{club?.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Hash className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("jersey.number")}</p>
                        <p className="font-medium">#{jersey.jerseyNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Shirt className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("jersey.type")}</p>
                        <p className="font-medium">{getJerseyTypeLabel(jersey.jerseyType || "")}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Ruler className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("jersey.size")}</p>
                        <p className="font-medium">{jersey.size}</p>
                      </div>
                    </div>
                  </>
                )}

                {isArt && (
                  <>
                    {jersey.attributes?.artist && (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Artista</p>
                          <p className="font-medium">{jersey.attributes.artist}</p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {isSoccer && match && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <h4 className="font-medium flex items-center gap-2">
                      <Trophy className="h-4 w-4" />
                      {t("jersey.match")}
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">{t("jersey.competition")}</p>
                        <p className="font-medium">{match.competition}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("jersey.date")}</p>
                        <p className="font-medium">
                          {new Date(match.matchDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* UN.I.C.A. Certification */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                UN.I.C.A. {t("certification.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">{t("jersey.ivi")}</p>
                  <p className="font-mono font-medium">{jersey.ivi}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Estado Certificación</p>
                  <Badge variant="outline" className="capitalize">
                    {jersey.certificationStatus}
                  </Badge>
                </div>
              </div>

              {nfcTag && (
                <Link
                  href={`/certificacion/${nfcTag.uid}`}
                  className="text-primary hover:underline text-sm inline-flex items-center gap-1"
                >
                  <FileText className="h-3 w-3" />
                  {t("jersey.viewCertification")}
                </Link>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Auction */}
        <div className="space-y-6">
          {/* Auction Card */}
          <Card className="sticky top-24">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl">
                  {player?.name || jersey.ivi}
                </CardTitle>
                <Badge variant="outline" className="text-lg px-3 py-1">
                  <Clock className="h-4 w-4 mr-1" />
                  {getTimeRemaining()}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                {club?.name || jersey.industry?.name} {club?.city && `• ${club.city}`}
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Current Price */}
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground mb-1">
                  {t("marketplace.currentBid")}
                </p>
                <p className="text-4xl font-bold">
                  ${parseFloat(auction.currentPrice).toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {bids.length} {bids.length === 1 ? t("marketplace.bid") : t("marketplace.bids")}
                </p>
              </div>

              {/* Place Bid */}
              <div className="space-y-4">
                <Label htmlFor="bidAmount">{t("marketplace.placeBid")}</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="bidAmount"
                      type="number"
                      step="0.01"
                      placeholder={(parseFloat(auction.currentPrice) + 1).toFixed(2)}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      className="pl-7"
                    />
                  </div>
                  <Button onClick={handlePlaceBid} disabled={isPlacingBid}>
                    {isPlacingBid ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      t("marketplace.placeBid")
                    )}
                  </Button>
                </div>
              </div>

              {/* Bid History */}
              <div>
                <h4 className="font-medium mb-3">{t("marketplace.bidHistory")}</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {bids.map((bid: any) => (
                    <div
                      key={bid.id}
                      className="flex items-center justify-between p-2 bg-muted/50 rounded"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Bidder #{bid.bidderId}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(bid.bidTime).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <p className="font-bold">
                        ${parseFloat(bid.bidAmount).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
