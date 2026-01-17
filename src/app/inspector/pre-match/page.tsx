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
  ClipboardCheck,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Smartphone,
  Wifi,
  AlertCircle,
  Hash,
} from "lucide-react";

interface Match {
  id: number;
  competition: string;
  matchDate: string;
  venue: string;
  homeClubId: number;
  awayClubId: number;
}

interface Jersey {
  id: number;
  ivi: string;
  jerseyNumber: number;
  jerseyType: string;
  size: string;
  status: string;
  playerId: number | null;
  clubId: number;
}

export default function PreMatchCertificationPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { scanNFC, isScanning, isSupported, lastRead, checkSupport } = useNFC();

  const [isLoading, setIsLoading] = useState(true);
  const [isCertifying, setIsCertifying] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [jerseys, setJerseys] = useState<Jersey[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string>("");
  const [selectedJerseyId, setSelectedJerseyId] = useState<string>("");
  const [nfcDetected, setNfcDetected] = useState(false);
  const [iviInput, setIviInput] = useState("");
  const [notes, setNotes] = useState("");
  const [generatedHash, setGeneratedHash] = useState<string | null>(null);
  const [inspectorId, setInspectorId] = useState<number | null>(null);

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
    if (selectedMatchId) {
      fetchJerseysForMatch(parseInt(selectedMatchId));
    }
  }, [selectedMatchId]);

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
        // Find inspector record
        const inspectorsRes = await fetch(`/api/inspectors?userId=${currentUser.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const inspectors = await inspectorsRes.json();
        if (Array.isArray(inspectors) && inspectors.length > 0) {
          setInspectorId(inspectors[0].id);
        } else {
          // Use user ID as fallback for demo
          setInspectorId(currentUser.id);
        }
      }

      // Fetch scheduled matches
      const matchesRes = await fetch("/api/matches?status=scheduled", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const matchesData = await matchesRes.json();
      setMatches(Array.isArray(matchesData) ? matchesData : []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchJerseysForMatch = async (matchId: number) => {
    try {
      const token = localStorage.getItem("bearer_token");
      const match = matches.find((m) => m.id === matchId);
      
      if (!match) return;

      // Fetch jerseys for home and away clubs
      const [homeRes, awayRes] = await Promise.all([
        fetch(`/api/jerseys?clubId=${match.homeClubId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/jerseys?clubId=${match.awayClubId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const homeJerseys = await homeRes.json();
      const awayJerseys = await awayRes.json();

      const allJerseys = [
        ...(Array.isArray(homeJerseys) ? homeJerseys : []),
        ...(Array.isArray(awayJerseys) ? awayJerseys : []),
      ].filter(
        (j) => j.status === "inventory" || j.status === "assigned"
      );

      setJerseys(allJerseys);
    } catch (err) {
      console.error("Error fetching jerseys:", err);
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
    if (!selectedMatchId || !selectedJerseyId) {
      toast.error("Please select a match and jersey");
      return;
    }

    if (!nfcDetected && !iviInput) {
      toast.error("Please scan NFC chip or enter IVI code");
      return;
    }

    setIsCertifying(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const selectedJersey = jerseys.find((j) => j.id === parseInt(selectedJerseyId));

      // Verify IVI matches
      if (iviInput && selectedJersey && iviInput.toUpperCase() !== selectedJersey.ivi) {
        toast.error("IVI code does not match selected jersey");
        setIsCertifying(false);
        return;
      }

      // Create certification record
      const certResponse = await fetch("/api/jersey-history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jerseyId: parseInt(selectedJerseyId),
          matchId: parseInt(selectedMatchId),
          inspectorId: inspectorId,
          certificationType: "pre_match",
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
          hashType: "pre_match",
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
          status: "pre_match_certified",
          matchId: parseInt(selectedMatchId),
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
    setNotes("");
    setGeneratedHash(null);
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

  const selectedJersey = jerseys.find((j) => j.id === parseInt(selectedJerseyId));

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
            <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <ClipboardCheck className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{t("inspector.preMatch")}</h1>
              <p className="text-muted-foreground">
                Certify jerseys before the match begins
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
                Jersey #{selectedJersey?.jerseyNumber} has been certified for pre-match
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
                {lastRead?.uid && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">NFC UID</p>
                    <p className="font-mono text-sm">{lastRead.uid}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <Button onClick={resetForm} className="flex-1">
                  Certify Another Jersey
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
            {/* Step 1: Select Match */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    1
                  </span>
                  {t("inspector.selectMatch")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedMatchId} onValueChange={setSelectedMatchId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a match..." />
                  </SelectTrigger>
                  <SelectContent>
                    {matches.map((match) => (
                      <SelectItem key={match.id} value={match.id.toString()}>
                        {match.competition} - {match.venue} (
                        {new Date(match.matchDate).toLocaleDateString()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Step 2: Select Jersey */}
            <Card className={!selectedMatchId ? "opacity-50 pointer-events-none" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    2
                  </span>
                  {t("inspector.selectJersey")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={selectedJerseyId}
                  onValueChange={setSelectedJerseyId}
                  disabled={!selectedMatchId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a jersey..." />
                  </SelectTrigger>
                  <SelectContent>
                    {jerseys.map((jersey) => (
                      <SelectItem key={jersey.id} value={jersey.id.toString()}>
                        #{jersey.jerseyNumber} - {jersey.ivi} ({jersey.jerseyType} / {jersey.size})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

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
                        <p className="text-muted-foreground">Size</p>
                        <p className="font-medium">{selectedJersey.size}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 3: Scan & Verify */}
            <Card className={!selectedJerseyId ? "opacity-50 pointer-events-none" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
                    3
                  </span>
                  {t("inspector.scanAndVerify")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* NFC Scan */}
                <div>
                  <Label className="mb-2 block">NFC Chip Scan</Label>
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
                        <span className="font-medium">NFC Chip Detected</span>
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
                  <p className="text-xs text-muted-foreground mt-1">
                    Enter the IVI code printed on the jersey to verify
                  </p>
                </div>

                {/* Notes */}
                <div>
                  <Label htmlFor="notes">{t("inspector.notes")} ({t("optional")})</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any additional notes..."
                    className="mt-2"
                    disabled={!selectedJerseyId}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Certify Button */}
            <Button
              onClick={handleCertify}
              disabled={isCertifying || !selectedMatchId || !selectedJerseyId || (!nfcDetected && !iviInput)}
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
