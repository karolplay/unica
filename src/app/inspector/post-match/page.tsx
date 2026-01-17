"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/hooks/useTranslation";
import { useSession } from "@/lib/auth-client";
import { useNFC } from "@/hooks/useNFC";
import { toast } from "sonner";
import {
  Shield,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Smartphone,
  Wifi,
  AlertCircle,
  Hash,
  Clock,
} from "lucide-react";

interface Jersey {
  id: number;
  ivi: string;
  jerseyNumber: number;
  jerseyType: string;
  size: string;
  status: string;
  playerId: number | null;
  clubId: number;
  matchId: number | null;
}

interface Match {
  id: number;
  competition: string;
  matchDate: string;
  venue: string;
}

export default function PostMatchCertificationPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { scanNFC, isScanning, isSupported, lastRead, checkSupport } = useNFC();

  const [isLoading, setIsLoading] = useState(true);
  const [isCertifying, setIsCertifying] = useState(false);
  const [preCertifiedJerseys, setPreCertifiedJerseys] = useState<Jersey[]>([]);
  const [selectedJerseyId, setSelectedJerseyId] = useState<string>("");
  const [nfcDetected, setNfcDetected] = useState(false);
  const [iviInput, setIviInput] = useState("");
  const [minutesPlayed, setMinutesPlayed] = useState("");
  const [notes, setNotes] = useState("");
  const [generatedHash, setGeneratedHash] = useState<string | null>(null);
  const [inspectorId, setInspectorId] = useState<number | null>(null);
  const [matchInfo, setMatchInfo] = useState<Match | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (session?.user) {
      fetchInitialData();
    }
  }, [session]);

  useEffect(() => {
    if (selectedJerseyId) {
      fetchMatchInfo();
    }
  }, [selectedJerseyId]);

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem("bearer_token");

      // Get inspector ID
      const usersRes = await fetch(
        `/api/users?search=${encodeURIComponent(session?.user?.email || "")}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const users = await usersRes.json();
      const currentUser = users.find(
        (u: any) => u.email === session?.user?.email?.toLowerCase()
      );

      if (currentUser) {
        const inspectorsRes = await fetch(`/api/inspectors?userId=${currentUser.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const inspectors = await inspectorsRes.json();
        if (Array.isArray(inspectors) && inspectors.length > 0) {
          setInspectorId(inspectors[0].id);
        } else {
          setInspectorId(currentUser.id);
        }
      }

      // Fetch pre-certified jerseys
      const jerseysRes = await fetch("/api/jerseys?status=pre_match_certified", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const jerseysData = await jerseysRes.json();
      setPreCertifiedJerseys(Array.isArray(jerseysData) ? jerseysData : []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMatchInfo = async () => {
    const jersey = preCertifiedJerseys.find((j) => j.id === parseInt(selectedJerseyId));
    if (jersey?.matchId) {
      try {
        const token = localStorage.getItem("bearer_token");
        const matchRes = await fetch(`/api/matches/${jersey.matchId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const matchData = await matchRes.json();
        setMatchInfo(matchData);
      } catch (err) {
        console.error("Error fetching match:", err);
      }
    }
  };

  const handleNfcScan = async () => {
    const supported = checkSupport();
    if (!supported) {
      toast.error(t("certification.nfcNotSupported"));
      return;
    }

    const result = await scanNFC();
    if (result) {
      setNfcDetected(true);
      toast.success(t("certification.nfcDetected") + ": " + result.uid);
    }
  };

  const handleCertify = async () => {
    if (!selectedJerseyId) {
      toast.error("Please select a jersey");
      return;
    }

    if (!nfcDetected && !iviInput) {
      toast.error("Please scan NFC chip or enter IVI code");
      return;
    }

    setIsCertifying(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const selectedJersey = preCertifiedJerseys.find(
        (j) => j.id === parseInt(selectedJerseyId)
      );

      // Verify IVI matches
      if (iviInput && selectedJersey && iviInput.toUpperCase() !== selectedJersey.ivi) {
        toast.error("IVI code does not match selected jersey");
        setIsCertifying(false);
        return;
      }

      // Create post-match certification record
      const certResponse = await fetch("/api/jersey-history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jerseyId: parseInt(selectedJerseyId),
          matchId: selectedJersey?.matchId,
          inspectorId: inspectorId,
          certificationType: "post_match",
          minutesPlayed: minutesPlayed ? parseInt(minutesPlayed) : null,
          notes: notes || null,
          certifiedAt: new Date().toISOString(),
        }),
      });

      if (!certResponse.ok) {
        throw new Error("Failed to create certification");
      }

      // Generate UN.I.C.A. hash
      const hashResponse = await fetch("/api/unica-hash", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jerseyId: parseInt(selectedJerseyId),
          hashType: "post_match",
          verifiedByInspectorId: inspectorId,
        }),
      });

      if (hashResponse.ok) {
        const hashData = await hashResponse.json();
        setGeneratedHash(hashData.hashValue);
      }

      // Update jersey status
      await fetch(`/api/jerseys/${selectedJerseyId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: "match_used_verified",
        }),
      });

      toast.success(t("inspector.certificationComplete"));
    } catch (err) {
      console.error("Certification error:", err);
      toast.error(t("error"));
    } finally {
      setIsCertifying(false);
    }
  };

  const resetForm = () => {
    setSelectedJerseyId("");
    setNfcDetected(false);
    setIviInput("");
    setMinutesPlayed("");
    setNotes("");
    setGeneratedHash(null);
    setMatchInfo(null);
    fetchInitialData();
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

  const selectedJersey = preCertifiedJerseys.find(
    (j) => j.id === parseInt(selectedJerseyId)
  );

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/inspector"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("back")}
        </Link>

        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{t("inspector.postMatch")}</h1>
              <p className="text-muted-foreground">
                Verify jerseys after the match and document usage
              </p>
            </div>
          </div>
        </div>

        {generatedHash ? (
          // Success State
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="h-20 w-20 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-2xl text-green-600">
                {t("inspector.certificationComplete")}
              </CardTitle>
              <CardDescription>
                Jersey #{selectedJersey?.jerseyNumber} has been verified for post-match
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-muted-foreground">UN.I.C.A. Hash</Label>
                <div className="bg-muted p-4 rounded-lg mt-2">
                  <code className="font-mono text-xs break-all">{generatedHash}</code>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Jersey IVI</p>
                  <p className="font-mono font-medium">{selectedJersey?.ivi}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Jersey Number</p>
                  <p className="font-medium">#{selectedJersey?.jerseyNumber}</p>
                </div>
                {minutesPlayed && (
                  <div>
                    <p className="text-muted-foreground">Minutes Played</p>
                    <p className="font-medium">{minutesPlayed}</p>
                  </div>
                )}
                {lastRead?.uid && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">NFC UID</p>
                    <p className="font-mono text-sm">{lastRead.uid}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <Button onClick={resetForm} className="flex-1">
                  Verify Another Jersey
                </Button>
                <Button variant="outline" asChild className="flex-1">
                  <Link href="/inspector">Back to Dashboard</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          // Certification Form
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Step 1: Select Pre-Certified Jersey */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    1
                  </span>
                  Select Pre-Certified Jersey
                </CardTitle>
                <CardDescription>
                  Only jerseys that have been pre-match certified can be verified
                </CardDescription>
              </CardHeader>
              <CardContent>
                {preCertifiedJerseys.length === 0 ? (
                  <div className="text-center py-8">
                    <Shield className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground mb-4">
                      No pre-certified jerseys available
                    </p>
                    <Button asChild variant="outline">
                      <Link href="/inspector/pre-match">Go to Pre-Match Certification</Link>
                    </Button>
                  </div>
                ) : (
                  <Select value={selectedJerseyId} onValueChange={setSelectedJerseyId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a jersey..." />
                    </SelectTrigger>
                    <SelectContent>
                      {preCertifiedJerseys.map((jersey) => (
                        <SelectItem key={jersey.id} value={jersey.id.toString()}>
                          #{jersey.jerseyNumber} - {jersey.ivi} ({jersey.jerseyType} /{" "}
                          {jersey.size})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {selectedJersey && (
                  <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">IVI Code</p>
                        <p className="font-mono font-medium">{selectedJersey.ivi}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Number</p>
                        <p className="font-medium">#{selectedJersey.jerseyNumber}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Type</p>
                        <p className="font-medium">{selectedJersey.jerseyType}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Status</p>
                        <Badge variant="outline">{selectedJersey.status}</Badge>
                      </div>
                    </div>
                    {matchInfo && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-muted-foreground text-sm">Match</p>
                        <p className="font-medium">{matchInfo.competition}</p>
                        <p className="text-sm text-muted-foreground">
                          {matchInfo.venue} •{" "}
                          {new Date(matchInfo.matchDate).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 2: Re-scan & Verify */}
            <Card className={!selectedJerseyId ? "opacity-50 pointer-events-none" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    2
                  </span>
                  {t("inspector.scanAndVerify")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* NFC Scan */}
                <div>
                  <Label className="mb-2 block">NFC Chip Re-Scan</Label>
                  {!nfcDetected ? (
                    <div className="bg-muted/50 rounded-lg p-4 text-center">
                      <Wifi className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                      <Button
                        onClick={handleNfcScan}
                        disabled={isScanning || !selectedJerseyId}
                        variant="outline"
                      >
                        {isScanning ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Scanning...
                          </>
                        ) : (
                          <>
                            <Smartphone className="mr-2 h-4 w-4" />
                            Scan NFC Chip
                          </>
                        )}
                      </Button>
                      {isSupported === false && (
                        <p className="mt-2 text-sm text-orange-600 flex items-center justify-center gap-1">
                          <AlertCircle className="h-4 w-4" />
                          NFC not supported - use IVI code instead
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                        <CheckCircle2 className="h-5 w-5" />
                        <span className="font-medium">NFC Chip Verified</span>
                      </div>
                      <p className="mt-1 font-mono text-sm text-green-600 dark:text-green-400">
                        UID: {lastRead?.uid}
                      </p>
                    </div>
                  )}
                </div>

                {/* IVI Input */}
                <div>
                  <Label htmlFor="iviInput">IVI Code Verification</Label>
                  <Input
                    id="iviInput"
                    value={iviInput}
                    onChange={(e) => setIviInput(e.target.value.toUpperCase())}
                    placeholder={selectedJersey?.ivi || "Enter IVI code"}
                    className="font-mono mt-2"
                    disabled={!selectedJerseyId}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Step 3: Document Usage */}
            <Card className={!selectedJerseyId ? "opacity-50 pointer-events-none" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    3
                  </span>
                  Document Usage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Minutes Played */}
                <div>
                  <Label htmlFor="minutesPlayed" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {t("jersey.minutesPlayed")}
                  </Label>
                  <Input
                    id="minutesPlayed"
                    type="number"
                    min="0"
                    max="120"
                    value={minutesPlayed}
                    onChange={(e) => setMinutesPlayed(e.target.value)}
                    placeholder="90"
                    className="mt-2"
                    disabled={!selectedJerseyId}
                  />
                </div>

                {/* Notes */}
                <div>
                  <Label htmlFor="notes">
                    {t("inspector.notes")} ({t("optional")})
                  </Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Document any notable details about the jersey condition, usage, etc..."
                    className="mt-2"
                    disabled={!selectedJerseyId}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Certify Button */}
            <Button
              onClick={handleCertify}
              disabled={
                isCertifying ||
                !selectedJerseyId ||
                (!nfcDetected && !iviInput)
              }
              className="w-full"
              size="lg"
            >
              {isCertifying ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("inspector.certifying")}
                </>
              ) : (
                <>
                  <Hash className="mr-2 h-4 w-4" />
                  {t("inspector.generateHash")}
                </>
              )}
            </Button>
          </div>
        )}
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
