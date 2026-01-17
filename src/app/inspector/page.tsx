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
  Shield,
  ClipboardCheck,
  Clock,
  CheckCircle2,
  Loader2,
  ArrowRight,
  CalendarDays,
  Shirt,
} from "lucide-react";

interface Match {
  id: number;
  competition: string;
  matchDate: string;
  venue: string;
  status: string;
}

interface CertificationHistory {
  id: number;
  certificationType: string;
  certifiedAt: string;
  jerseyId: number;
  matchId: number;
}

export default function InspectorDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [recentCertifications, setRecentCertifications] = useState<CertificationHistory[]>([]);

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

      // Fetch upcoming matches
      const matchesRes = await fetch("/api/matches?status=scheduled&limit=5", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const matchesData = await matchesRes.json();
      setUpcomingMatches(Array.isArray(matchesData) ? matchesData : []);

      // Fetch recent certifications
      const historyRes = await fetch("/api/jersey-history?limit=10", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const historyData = await historyRes.json();
      setRecentCertifications(Array.isArray(historyData) ? historyData : []);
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

  const preCertifications = recentCertifications.filter(
    (c) => c.certificationType === "pre_match"
  );
  const postCertifications = recentCertifications.filter(
    (c) => c.certificationType === "post_match"
  );

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-primary border-primary">
              {t("role.inspector")}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {t("login.welcomeBack")}, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground">
            {t("inspector.preMatch")} & {t("inspector.postMatch")}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{upcomingMatches.length}</p>
                <p className="text-sm text-muted-foreground">Upcoming Matches</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <ClipboardCheck className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{preCertifications.length}</p>
                <p className="text-sm text-muted-foreground">Pre-Match Certs</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{postCertifications.length}</p>
                <p className="text-sm text-muted-foreground">Post-Match Certs</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Shirt className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{recentCertifications.length}</p>
                <p className="text-sm text-muted-foreground">Total Certifications</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="border-2 border-blue-200 dark:border-blue-800 hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-600">
                <ClipboardCheck className="h-6 w-6" />
                {t("inspector.preMatch")}
              </CardTitle>
              <CardDescription>
                Certify jerseys before the match begins. Scan NFC chips and generate UN.I.C.A. hash.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" size="lg" asChild>
                <Link href="/inspector/pre-match">
                  Start Pre-Match Certification
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-200 dark:border-green-800 hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="h-6 w-6" />
                {t("inspector.postMatch")}
              </CardTitle>
              <CardDescription>
                Verify jerseys after the match. Document minutes played and generate final hash.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" size="lg" variant="outline" asChild>
                <Link href="/inspector/post-match">
                  Start Post-Match Verification
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upcoming Matches */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Upcoming Matches
              </CardTitle>
              <CardDescription>Matches scheduled for certification</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingMatches.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  No upcoming matches scheduled
                </p>
              ) : (
                <div className="space-y-4">
                  {upcomingMatches.map((match) => (
                    <div
                      key={match.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{match.competition}</p>
                        <p className="text-sm text-muted-foreground">{match.venue}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {new Date(match.matchDate).toLocaleDateString()}
                        </p>
                        <Badge variant="outline">{match.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Certifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Certifications
              </CardTitle>
              <CardDescription>Your latest certification activities</CardDescription>
            </CardHeader>
            <CardContent>
              {recentCertifications.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  No certifications yet
                </p>
              ) : (
                <div className="space-y-4">
                  {recentCertifications.slice(0, 5).map((cert) => (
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
                          <ClipboardCheck className="h-5 w-5 text-blue-600" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">
                          Jersey #{cert.jerseyId} - Match #{cert.matchId}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(cert.certifiedAt).toLocaleString()}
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
