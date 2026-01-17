"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/useTranslation";
import { useSession } from "@/lib/auth-client";
import {
  Shirt,
  Trophy,
  Loader2,
  CheckCircle2,
  Calendar,
  Shield,
  Clock,
} from "lucide-react";

interface Jersey {
  id: number;
  ivi: string;
  jerseyNumber: number;
  jerseyType: string;
  size: string;
  status: string;
  matchId: number | null;
}

interface CertificationHistory {
  id: number;
  jerseyId: number;
  certificationType: string;
  certifiedAt: string;
  minutesPlayed: number | null;
}

export default function PlayerDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [jerseys, setJerseys] = useState<Jersey[]>([]);
  const [certifications, setCertifications] = useState<CertificationHistory[]>([]);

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

      // For demo, fetch all jerseys (in production, would filter by player)
      const [jerseysRes, historyRes] = await Promise.all([
        fetch("/api/jerseys?limit=10", { headers }),
        fetch("/api/jersey-history?limit=20", { headers }),
      ]);

      const [jerseysData, historyData] = await Promise.all([
        jerseysRes.json(),
        historyRes.json(),
      ]);

      setJerseys(Array.isArray(jerseysData) ? jerseysData : []);
      setCertifications(Array.isArray(historyData) ? historyData : []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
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

  const certifiedJerseys = jerseys.filter(
    (j) => j.status === "match_used_verified" || j.status === "pre_match_certified"
  );
  const totalMinutesPlayed = certifications.reduce(
    (sum, cert) => sum + (cert.minutesPlayed || 0),
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-primary border-primary">
              {t("role.player")}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {t("login.welcomeBack")}, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground">
            {t("dashboard.viewCertifications")}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shirt className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{jerseys.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.myJerseys")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{certifiedJerseys.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.certified")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{certifications.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.matchesPlayed")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Clock className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalMinutesPlayed}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.minutesPlayed")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* My Jerseys */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shirt className="h-5 w-5" />
                {t("dashboard.myJerseys")}
              </CardTitle>
              <CardDescription>{t("dashboard.jerseysAssigned")}</CardDescription>
            </CardHeader>
            <CardContent>
              {jerseys.length === 0 ? (
                <div className="text-center py-8">
                  <Shirt className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">{t("dashboard.noJerseysAssigned")}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {jerseys.slice(0, 5).map((jersey) => (
                    <div
                      key={jersey.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-bold">
                          #{jersey.jerseyNumber}
                        </div>
                        <div>
                          <p className="font-mono font-medium">{jersey.ivi}</p>
                          <p className="text-sm text-muted-foreground">
                            {jersey.jerseyType} / {jersey.size}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          jersey.status === "match_used_verified"
                            ? "default"
                            : jersey.status === "pre_match_certified"
                            ? "outline"
                            : "secondary"
                        }
                      >
                        {jersey.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Certification History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t("dashboard.certificationHistory")}
              </CardTitle>
              <CardDescription>{t("dashboard.recentCertifications")}</CardDescription>
            </CardHeader>
            <CardContent>
              {certifications.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">{t("dashboard.noCertifications")}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {certifications.slice(0, 5).map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-center gap-4 p-3 border-b last:border-0"
                    >
                      <div
                        className={`h-10 w-10 rounded-full flex items-center justify-center ${
                          cert.certificationType === "pre_match"
                            ? "bg-blue-100 dark:bg-blue-900/30"
                            : "bg-green-100 dark:bg-green-900/30"
                        }`}
                      >
                        {cert.certificationType === "pre_match" ? (
                          <Calendar className="h-5 w-5 text-blue-600" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">
                          Jersey #{cert.jerseyId}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(cert.certifiedAt).toLocaleDateString()}
                          {cert.minutesPlayed && ` • ${cert.minutesPlayed} min`}
                        </p>
                      </div>
                      <Badge
                        variant={
                          cert.certificationType === "pre_match" ? "outline" : "default"
                        }
                      >
                        {cert.certificationType === "pre_match"
                          ? t("jersey.preMatch")
                          : t("jersey.postMatch")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>{t("dashboard.quickActions")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <Link href="/certificacion">
                <Shield className="mr-2 h-4 w-4" />
                {t("dashboard.verifyJersey")}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/marketplace">
                <Trophy className="mr-2 h-4 w-4" />
                {t("dashboard.viewMarketplace")}
              </Link>
            </Button>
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