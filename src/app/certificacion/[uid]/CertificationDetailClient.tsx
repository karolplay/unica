"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/useTranslation";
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
  Wifi,
  Clock,
  FileText,
  Copy,
  Check,
  Smartphone,
  Download,
} from "lucide-react";
import { toast } from "sonner";

interface CertificationDetailClientProps {
  data: any;
  hashes: any[];
}

export function CertificationDetailClient({ data, hashes }: CertificationDetailClientProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

    const { jersey, nfcTag, club, player, match, certificationHistory, scanInfo, cryptographicVerification } = data;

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
      case "inventory": return t("status.inventory");
      case "assigned": return t("status.assigned");
      case "pre_match_certified": return t("status.preCertified");
      case "match_used_verified": return t("status.verified");
      case "for_sale": return t("status.forSale");
      default: return status;
    }
  };

  return (
    <>
      {/* Back Button */}
      <Link
        href="/certificacion"
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("back")}
      </Link>

      {/* Verification Success Banner */}
      <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
            <div>
              <h1 className="text-2xl font-bold text-green-700 dark:text-green-300">
                {t("certification.authentic")}
              </h1>
              <div className="flex flex-wrap gap-2 mt-1">
                <p className="text-green-600 dark:text-green-400">
                  This jersey has been verified by the UN.I.C.A. authentication system
                </p>
                {cryptographicVerification?.isValid && (
                  <Badge className="bg-blue-600 hover:bg-blue-700 text-white border-none flex items-center gap-1">
                    <Shield className="h-3 w-3" />
                    Chip Signature Verified
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {cryptographicVerification?.isValid === false && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-8">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                <Shield className="h-8 w-8 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">
                  Signature Warning
                </h1>
                <p className="text-red-600 dark:text-red-400">
                  The cryptographic signature of this chip could not be verified. This might be a cloned or non-official tag.
                </p>
              </div>
            </div>
          </div>
        )}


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
              <Badge className="absolute top-4 right-4 bg-green-500">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                {t("marketplace.verified")}
              </Badge>
            </div>
          </Card>

          {/* Jersey Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shirt className="h-5 w-5" />
                Jersey Details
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

        {/* Right Column - Certification */}
        <div className="space-y-6">
          {/* UN.I.C.A. Certification Card */}
          <Card className="border-primary/30">
            <CardHeader className="bg-primary/5">
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                UN.I.C.A. Authentication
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

              {/* NFC UID */}
              <div>
                <p className="text-xs text-muted-foreground mb-1">{t("jersey.uid")}</p>
                <div className="flex items-center gap-2">
                  <code className="font-mono text-sm bg-muted px-3 py-1 rounded">
                    {nfcTag.uid}
                  </code>
                  <Badge variant="outline">{nfcTag.tagType}</Badge>
                </div>
              </div>

              {/* Latest Hash */}
              {hashes.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{t("jersey.hash")}</p>
                  <div className="bg-muted p-3 rounded-lg">
                    <code className="font-mono text-xs break-all">
                      {hashes[0].hashValue}
                    </code>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Type: {hashes[0].hashType}</span>
                      <span>
                        {new Date(hashes[0].createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Scan Info */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Wifi className="h-4 w-4" />
                  <span>Attached: {new Date(nfcTag.attachedAt).toLocaleDateString()}</span>
                </div>
                {scanInfo.lastScanned && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>Last scan: {new Date(scanInfo.lastScanned).toLocaleString()}</span>
                  </div>
                )}
              </div>

              <Separator />

              {/* App Download Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">Validate UNICA App</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("certification.downloadApp")}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 h-auto py-2"
                    onClick={() => {
                      toast.info(t("certification.comingSoon"));
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      <div className="text-left">
                        <p className="text-xs text-muted-foreground">Download on</p>
                        <p className="text-sm font-semibold">Google Play</p>
                      </div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 h-auto py-2"
                    onClick={() => {
                      toast.info(t("certification.comingSoon"));
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      <div className="text-left">
                        <p className="text-xs text-muted-foreground">Download on</p>
                        <p className="text-sm font-semibold">App Store</p>
                      </div>
                    </div>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Certification History */}
          <Card>
            <CardHeader>
              <CardTitle>{t("jersey.certificationHistory")}</CardTitle>
            </CardHeader>
            <CardContent>
              {certificationHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No certifications yet</p>
              ) : (
                <div className="space-y-4">
                  {certificationHistory.map((cert: any, index: number) => (
                    <div
                      key={cert.id}
                      className={`relative pl-6 pb-4 ${
                        index !== certificationHistory.length - 1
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
              )}
            </CardContent>
          </Card>

          {/* All Hash Records */}
          {hashes.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Hash History</CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible>
                  {hashes.map((hash, index) => (
                    <AccordionItem key={hash.id} value={`hash-${index}`}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{hash.hashType}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(hash.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <code className="font-mono text-xs break-all block bg-muted p-2 rounded">
                          {hash.hashValue}
                        </code>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
