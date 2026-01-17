"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/hooks/useTranslation";
import { useNFC } from "@/hooks/useNFC";
import { toast } from "sonner";
import {
  Shield,
  Smartphone,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wifi,
  Download,
} from "lucide-react";

export function CertificacionClient({ session }: { session: any }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { scanNFC, isScanning, isSupported, lastRead, checkSupport } = useNFC();

  const [iviCode, setIviCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [nfcDetected, setNfcDetected] = useState(false);
  const [verificationNumber, setVerificationNumber] = useState("");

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

  const handleNfcVerification = async () => {
    if (!lastRead?.uid || !verificationNumber) {
      toast.error("Please enter the verification number");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch("/api/verify-jersey-number", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: lastRead.uid,
          jerseyNumber: parseInt(verificationNumber),
        }),
      });

      const data = await res.json();
      if (data.verified) {
        toast.success(t("certification.authentic"));
        router.push(`/certificacion/${encodeURIComponent(lastRead.uid)}`);
      } else {
        toast.error(data.message || t("certification.invalid"));
      }
    } catch (err) {
      toast.error(t("error"));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleIviVerification = async () => {
    if (!iviCode.trim()) {
      toast.error("Please enter an IVI code");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch(`/api/jerseys/by-ivi/${encodeURIComponent(iviCode.trim())}`);
      if (res.ok) {
        const jersey = await res.json();
        const nfcRes = await fetch(`/api/nfc-tags?jerseyId=${jersey.id}`);
        const nfcData = await nfcRes.json();
        
        if (Array.isArray(nfcData) && nfcData.length > 0) {
          toast.success(t("certification.authentic"));
          router.push(`/certificacion/${encodeURIComponent(nfcData[0].uid)}`);
        } else {
          router.push(`/certificacion/ivi/${encodeURIComponent(iviCode.trim())}`);
        }
      } else {
        toast.error(t("certification.notFound"));
      }
    } catch (err) {
      toast.error(t("error"));
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header initialSession={session} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 className="text-3xl font-bold mb-2">{t("certification.title")}</h1>
            <p className="text-muted-foreground">{t("certification.subtitle")}</p>
          </div>

          <Card>
            <Tabs defaultValue="nfc" className="w-full">
              <CardHeader>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="nfc" className="gap-2">
                    <Smartphone className="h-4 w-4" />
                    {t("certification.scanNfc")}
                  </TabsTrigger>
                  <TabsTrigger value="ivi" className="gap-2">
                    <FileText className="h-4 w-4" />
                    {t("certification.enterIvi")}
                  </TabsTrigger>
                </TabsList>
              </CardHeader>

              <CardContent>
                <TabsContent value="nfc" className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        nfcDetected ? "bg-green-100 text-green-600" : "bg-primary/10 text-primary"
                      }`}>
                        {nfcDetected ? <CheckCircle2 className="h-4 w-4" /> : "1"}
                      </div>
                      <h3 className="font-medium">{t("certification.step1")}</h3>
                    </div>

                    {!nfcDetected ? (
                      <div className="bg-muted/50 rounded-lg p-6 text-center">
                        <Wifi className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-sm text-muted-foreground mb-4">{t("certification.scanNfcDesc")}</p>
                        <Button onClick={handleNfcScan} disabled={isScanning}>
                          {isScanning ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("certification.nfcScanning")}</>
                          ) : (
                            <><Smartphone className="mr-2 h-4 w-4" />{t("certification.scanNfc")}</>
                          )}
                        </Button>
                        {isSupported === false && (
                          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-orange-600">
                            <AlertCircle className="h-4 w-4" />
                            {t("certification.nfcNotSupported")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                          <CheckCircle2 className="h-5 w-5" />
                          <span className="font-medium">{t("certification.nfcDetected")}</span>
                        </div>
                        <p className="mt-2 font-mono text-sm text-green-600 dark:text-green-400">UID: {lastRead?.uid}</p>
                      </div>
                    )}
                  </div>

                  {nfcDetected && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">2</div>
                        <h3 className="font-medium">{t("certification.step2")}</h3>
                      </div>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="verificationNumber">{t("certification.verificationNumber")}</Label>
                          <Input
                            id="verificationNumber"
                            type="number"
                            placeholder="10"
                            value={verificationNumber}
                            onChange={(e) => setVerificationNumber(e.target.value)}
                          />
                        </div>
                        <Button onClick={handleNfcVerification} disabled={isVerifying || !verificationNumber} className="w-full">
                          {isVerifying ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("certification.verifying")}</>
                          ) : (
                            <><Shield className="mr-2 h-4 w-4" />{t("certification.verify")}</>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="ivi" className="space-y-6">
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">{t("certification.enterIviDesc")}</p>
                    <div className="space-y-2">
                      <Label htmlFor="iviCode">{t("certification.iviCode")}</Label>
                      <Input
                        id="iviCode"
                        type="text"
                        placeholder={t("certification.iviPlaceholder")}
                        value={iviCode}
                        onChange={(e) => setIviCode(e.target.value.toUpperCase())}
                        className="font-mono"
                      />
                    </div>
                    <Button onClick={handleIviVerification} disabled={isVerifying || !iviCode.trim()} className="w-full">
                      {isVerifying ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("certification.verifying")}</>
                      ) : (
                        <><Shield className="mr-2 h-4 w-4" />{t("certification.verify")}</>
                      )}
                    </Button>
                  </div>
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8 mt-auto bg-background text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} UN.I.C.A. {t("footer.rights")}
      </footer>
    </div>
  );
}
