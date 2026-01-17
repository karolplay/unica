"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Shield,
  Users,
  Trophy,
  Calendar,
  MapPin,
  ArrowLeft,
  Loader2,
  User,
  Hash,
  Shirt,
  Ruler,
  Clock,
  FileText,
  Copy,
  Check,
  AlertCircle,
  Download,
  Smartphone,
  ShieldAlert,
  Nfc,
} from "lucide-react";
import { toast } from "sonner";

interface JerseyData {
  id: number;
  clubId: number;
  playerId: number | null;
  matchId: number | null;
  ivi: string;
  jerseyNumber: number;
  jerseyType: string;
  size: string;
  status: string;
  imageUrl: string | null;
  mediaImages?: string[];
  mediaVideos?: string[];
  createdAt: string;
  updatedAt: string;
}

interface Club {
  id: number;
  name: string;
  city: string;
}

interface Player {
  id: number;
  name: string;
  position: string;
  jerseyNumber: number;
}

interface Match {
  id: number;
  competition: string;
  matchDate: string;
  venue: string;
}

interface CertificationRecord {
  id: number;
  certificationType: string;
  certifiedAt: string;
  minutesPlayed: number | null;
  notes: string | null;
}

export default function HistoryPage({
  params,
}: {
  params: Promise<{ ivi: string }>;
}) {
  const resolvedParams = use(params);
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [jersey, setJersey] = useState<JerseyData | null>(null);
  const [club, setClub] = useState<Club | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [certifications, setCertifications] = useState<CertificationRecord[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchJerseyHistory();
  }, [resolvedParams.ivi]);

  const fetchJerseyHistory = async () => {
    try {
      const ivi = decodeURIComponent(resolvedParams.ivi);
      
      // Fetch jersey data by IVI
      const jerseyRes = await fetch(`/api/jerseys/by-ivi/${encodeURIComponent(ivi)}`);
      
      if (!jerseyRes.ok) {
        setJersey(null);
        setIsLoading(false);
        return;
      }

      const jerseyData: JerseyData = await jerseyRes.json();
      setJersey(jerseyData);

      // Fetch related data in parallel
      const promises = [];

      // Fetch club
      promises.push(
        fetch(`/api/clubs/${jerseyData.clubId}`)
          .then(res => res.ok ? res.json() : null)
          .then(data => setClub(data))
          .catch(() => setClub(null))
      );

      // Fetch player if exists
      if (jerseyData.playerId) {
        promises.push(
          fetch(`/api/players/${jerseyData.playerId}`)
            .then(res => res.ok ? res.json() : null)
            .then(data => setPlayer(data))
            .catch(() => setPlayer(null))
        );
      }

      // Fetch match if exists
      if (jerseyData.matchId) {
        promises.push(
          fetch(`/api/matches/${jerseyData.matchId}`)
            .then(res => res.ok ? res.json() : null)
            .then(data => setMatch(data))
            .catch(() => setMatch(null))
        );
      }

      // Fetch certification history
      promises.push(
        fetch(`/api/jersey-history?jerseyId=${jerseyData.id}`)
          .then(res => res.ok ? res.json() : [])
          .then(data => setCertifications(Array.isArray(data) ? data : []))
          .catch(() => setCertifications([]))
      );

      await Promise.all(promises);
    } catch (err) {
      console.error("Error fetching jersey history:", err);
      toast.error("Error loading jersey information");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy");
    }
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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "inventory": return "Inventory";
      case "assigned": return "Assigned";
      case "pre_match_certified": return "Pre-Match Certified";
      case "match_used_verified": return "Match Used - Verified";
      case "for_sale": return "For Sale";
      default: return status;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!jersey) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <AlertCircle className="h-16 w-16 text-muted-foreground/50" />
          <div className="text-center">
            <p className="text-xl font-medium text-muted-foreground mb-2">
              {t("certification.notFound")}
            </p>
            <p className="text-sm text-muted-foreground">
              IVI: {decodeURIComponent(resolvedParams.ivi)}
            </p>
          </div>
          <Button asChild>
            <Link href="/">{t("back")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>

        {/* Warning Banner - Not Verified */}
          <div className="bg-amber-500/10 border-2 border-amber-500 rounded-xl p-6 mb-8">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-amber-500/20 flex items-center justify-center">
                <ShieldAlert className="h-8 w-8 text-amber-500" />
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  INFORMACIÓN NO VERIFICADA
                </h1>
                <p className="text-muted-foreground">
                  Esta es una vista pública del marketplace. Para verificar la autenticidad, escanea el chip NFC del jersey.
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  IVI: <span className="font-mono font-semibold">{jersey.ivi}</span>
                </p>
              </div>
            </div>
          </div>

          {/* CTA to scan */}
          <Card className="mb-8 border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20">
            <CardContent className="py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Nfc className="h-6 w-6 text-amber-600" />
                  <div>
                    <p className="font-medium">¿Tienes este jersey?</p>
                    <p className="text-sm text-muted-foreground">Escanea el chip NFC para verificar su autenticidad</p>
                  </div>
                </div>
                <Button asChild variant="outline" className="border-amber-500 text-amber-600 hover:bg-amber-500/10">
                  <Link href={`/v/${jersey.ivi}`}>
                    Verificar
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Jersey Image */}
            <Card className="overflow-hidden">
              <div className="relative aspect-square bg-gradient-to-br from-muted via-background to-muted/50">
                {jersey.imageUrl ? (
                  <Image
                    src={jersey.imageUrl}
                    alt={`Jersey #${jersey.jerseyNumber}`}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-8xl font-bold text-muted-foreground/20">
                      #{jersey.jerseyNumber}
                    </span>
                  </div>
                )}
<Badge className="absolute top-4 right-4 bg-amber-500">
                    <ShieldAlert className="h-3 w-3 mr-1" />
                    NO VERIFICADO
                  </Badge>
              </div>
            </Card>

            {/* Additional Media */}
            {jersey.mediaImages && jersey.mediaImages.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Additional Photos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2">
                    {jersey.mediaImages.slice(1, 4).map((img, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                        <Image
                          src={img}
                          alt={`Photo ${idx + 2}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Jersey Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shirt className="h-5 w-5" />
                  {t("jersey.details")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{t("jersey.player")}</p>
                      <p className="font-medium">
                        {player?.name || `Jersey #${jersey.jerseyNumber}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{t("jersey.club")}</p>
                      <p className="font-medium">{club?.name || "Unknown"}</p>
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
                      <p className="font-medium">{getJerseyTypeLabel(jersey.jerseyType)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{t("jersey.size")}</p>
                      <p className="font-medium">{jersey.size}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{t("jersey.status")}</p>
                      <Badge variant="outline">{getStatusLabel(jersey.status)}</Badge>
                    </div>
                  </div>
                </div>

                {match && (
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
                          <p className="font-medium flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(match.matchDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-muted-foreground">{t("jersey.venue")}</p>
                          <p className="font-medium flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {match.venue}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
{/* UN.I.C.A. Info Card */}
              <Card className="border-amber-500/30">
                <CardHeader className="bg-amber-500/5">
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-amber-500" />
                    Información UN.I.C.A.
                  </CardTitle>
                </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* IVI Code */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{t("jersey.ivi")}</p>
                  <div className="flex items-center gap-2">
                    <code className="text-lg font-mono font-bold bg-muted px-3 py-1 rounded">
                      {jersey.ivi}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(jersey.ivi)}
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Registration Date */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Registration Date</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(jersey.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <Separator />

                {/* Public Notice */}
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-800 dark:text-amber-200 mb-1">
                        Vista Pública - Sin Verificar
                      </p>
                      <p className="text-sm text-amber-700 dark:text-amber-300">
                        Esta página muestra información registrada en UN.I.C.A., pero <strong>no garantiza</strong> que 
                        tengas el jersey físico. Para verificar la autenticidad, escanea el chip NFC.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Certification History */}
            {certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>{t("jersey.certificationHistory")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {certifications.map((cert, index) => (
                      <div
                        key={cert.id}
                        className={`relative pl-6 pb-4 ${
                          index !== certifications.length - 1
                            ? "border-l-2 border-muted"
                            : ""
                        }`}
                      >
                        <div className="absolute left-0 top-0 -translate-x-1/2 h-3 w-3 rounded-full bg-primary" />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                cert.certificationType === "pre_match"
                                  ? "outline"
                                  : "default"
                              }
                            >
                              {cert.certificationType === "pre_match"
                                ? t("jersey.preMatch")
                                : t("jersey.postMatch")}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {new Date(cert.certifiedAt).toLocaleString()}
                            </span>
                          </div>
                          {cert.minutesPlayed && (
                            <p className="text-sm">
                              <span className="text-muted-foreground">
                                {t("jersey.minutesPlayed")}:
                              </span>{" "}
                              {cert.minutesPlayed}
                            </p>
                          )}
                          {cert.notes && (
                            <p className="text-sm text-muted-foreground">
                              {cert.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Call to Action */}
            <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <Smartphone className="h-12 w-12 text-primary mx-auto" />
                  <div>
                    <h3 className="font-semibold mb-2">Want to verify this jersey?</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Download the UN.I.C.A. app to scan the NFC chip and access the complete authentication record.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button
                      variant="outline"
                      className="flex-1 gap-2 h-auto py-3 bg-background hover:bg-accent"
                      onClick={() => {
                        toast.info("Coming soon - App Store link will be added");
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <Download className="h-5 w-5" />
                        <div className="text-left">
                          <p className="text-xs text-muted-foreground">Download on the</p>
                          <p className="text-sm font-semibold">App Store</p>
                        </div>
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 gap-2 h-auto py-3 bg-background hover:bg-accent"
                      onClick={() => {
                        toast.info("Coming soon - Play Store link will be added");
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <Download className="h-5 w-5" />
                        <div className="text-left">
                          <p className="text-xs text-muted-foreground">Get it on</p>
                          <p className="text-sm font-semibold">Google Play</p>
                        </div>
                      </div>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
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