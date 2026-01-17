"use client";

import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Shield,
  CheckCircle2,
  Users,
  Trophy,
  Calendar,
  MapPin,
  ArrowLeft,
  User,
  Hash,
  Shirt,
  Ruler,
  Clock,
  FileText,
  Copy,
  Check,
  ShieldCheck,
  Scan,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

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

interface Props {
  jersey: JerseyData;
  club: Club | null | undefined;
  player: Player | null | undefined;
  match: Match | null | undefined;
  certifications: CertificationRecord[];
  scanCount: number;
  verifiedAt: string;
}

export function VerifiedJerseyView({ jersey, club, player, match, certifications, scanCount, verifiedAt }: Props) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copiado al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Error al copiar");
    }
  };

  const getJerseyTypeLabel = (type: string) => {
    switch (type) {
      case "home": return "Local";
      case "away": return "Visitante";
      case "legend_edition": return "Edición Leyenda";
      case "match_worn": return "Match Worn";
      default: return type;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "inventory": return "Inventario";
      case "assigned": return "Asignado";
      case "pre_match_certified": return "Certificado Pre-Partido";
      case "match_used_verified": return "Match Used - Verificado";
      case "for_sale": return "En Venta";
      default: return status;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>

        <div className="bg-green-500/10 border-2 border-green-500 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <ShieldCheck className="h-8 w-8 text-green-500" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-green-600">
                  AUTENTICIDAD VERIFICADA
                </h1>
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
              <p className="text-muted-foreground">
                Este jersey ha sido verificado criptográficamente mediante el chip NFC NTAG 424 DNA.
              </p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Scan className="h-4 w-4" />
                  Escaneo #{scanCount}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {new Date(verifiedAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <Card className="overflow-hidden border-2 border-green-500/30">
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
                <Badge className="absolute top-4 right-4 bg-green-500 text-white">
                  <ShieldCheck className="h-3 w-3 mr-1" />
                  VERIFICADO
                </Badge>
              </div>
            </Card>

            {jersey.mediaImages && jersey.mediaImages.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Fotos Adicionales</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2">
                    {jersey.mediaImages.slice(1, 4).map((img, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                        <Image
                          src={img}
                          alt={`Foto ${idx + 2}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shirt className="h-5 w-5" />
                  Detalles del Jersey
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Jugador</p>
                      <p className="font-medium">
                        {player?.name || `Jersey #${jersey.jerseyNumber}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Club</p>
                      <p className="font-medium">{club?.name || "Desconocido"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Número</p>
                      <p className="font-medium">#{jersey.jerseyNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shirt className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Tipo</p>
                      <p className="font-medium">{getJerseyTypeLabel(jersey.jerseyType)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Talla</p>
                      <p className="font-medium">{jersey.size}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Estado</p>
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
                        Partido
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Competición</p>
                          <p className="font-medium">{match.competition}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Fecha</p>
                          <p className="font-medium flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(match.matchDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Estadio</p>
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

          <div className="space-y-6">
            <Card className="border-2 border-green-500/30">
              <CardHeader className="bg-green-500/5">
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-500" />
                  Autenticación UN.I.C.A.
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Código IVI</p>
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

                <div>
                  <p className="text-xs text-muted-foreground mb-1">Fecha de Registro</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(jersey.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <Separator />

                <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-semibold text-green-800 dark:text-green-200 mb-1">
                        Verificación Criptográfica Exitosa
                      </p>
                      <p className="text-sm text-green-700 dark:text-green-300">
                        Este jersey fue escaneado directamente desde el chip NFC embebido. 
                        La firma digital CMAC ha sido validada correctamente.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Historial de Certificaciones</CardTitle>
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
                        <div className="absolute left-0 top-0 -translate-x-1/2 h-3 w-3 rounded-full bg-green-500" />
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
                                ? "Pre-Partido"
                                : "Post-Partido"}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {new Date(cert.certifiedAt).toLocaleString()}
                            </span>
                          </div>
                          {cert.minutesPlayed && (
                            <p className="text-sm">
                              <span className="text-muted-foreground">
                                Minutos jugados:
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
          </div>
        </div>
      </main>

      <footer className="border-t py-8 mt-auto bg-background">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} UN.I.C.A. Todos los derechos reservados
        </div>
      </footer>
    </div>
  );
}
