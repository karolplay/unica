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
  Building2,
  Users,
  Trophy,
  ClipboardCheck,
  Loader2,
  UserPlus,
  Mail,
  Shield,
} from "lucide-react";

interface Club {
  id: number;
  name: string;
  city: string;
  status: string;
}

interface Inspector {
  id: number;
  userId: number;
  certificationNumber: string;
  status: string;
}

export default function FederationDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [inspectors, setInspectors] = useState<Inspector[]>([]);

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

      const [clubsRes, inspectorsRes] = await Promise.all([
        fetch("/api/clubs", { headers }),
        fetch("/api/inspectors", { headers }),
      ]);

      const [clubsData, inspectorsData] = await Promise.all([
        clubsRes.json(),
        inspectorsRes.json(),
      ]);

      setClubs(Array.isArray(clubsData) ? clubsData : []);
      setInspectors(Array.isArray(inspectorsData) ? inspectorsData : []);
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

  const activeClubs = clubs.filter((c) => c.status === "active");
  const activeInspectors = inspectors.filter((i) => i.status === "active");

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-primary border-primary">
              {t("role.federation")}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {t("login.welcomeBack")}, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground">
            {t("dashboard.manageClubs")}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeClubs.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.activeClubs")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <ClipboardCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeInspectors.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.activeInspectors")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">0</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.matchesThisMonth")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Shield className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">0</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.certifications")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Clubs */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {t("dashboard.clubs")}
                </CardTitle>
                <CardDescription>{t("dashboard.manageClubs")}</CardDescription>
              </div>
              <Button size="sm" disabled>
                <UserPlus className="mr-2 h-4 w-4" />
                {t("dashboard.addClub")}
              </Button>
            </CardHeader>
            <CardContent>
              {clubs.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {t("dashboard.noClubsYet")}
                </p>
              ) : (
                <div className="space-y-3">
                  {clubs.slice(0, 5).map((club) => (
                    <div
                      key={club.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{club.name}</p>
                        <p className="text-sm text-muted-foreground">{club.city}</p>
                      </div>
                      <Badge variant={club.status === "active" ? "default" : "secondary"}>
                        {club.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Inspectors */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5" />
                  {t("dashboard.inspectors")}
                </CardTitle>
                <CardDescription>{t("dashboard.manageInspectors")}</CardDescription>
              </div>
              <Button size="sm" disabled>
                <Mail className="mr-2 h-4 w-4" />
                {t("dashboard.inviteInspector")}
              </Button>
            </CardHeader>
            <CardContent>
              {inspectors.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {t("dashboard.noInspectorsYet")}
                </p>
              ) : (
                <div className="space-y-3">
                  {inspectors.slice(0, 5).map((inspector) => (
                    <div
                      key={inspector.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">Inspector #{inspector.id}</p>
                        <p className="text-sm text-muted-foreground font-mono">
                          {inspector.certificationNumber}
                        </p>
                      </div>
                      <Badge variant={inspector.status === "active" ? "default" : "secondary"}>
                        {inspector.status}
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
            <Button variant="outline" disabled>
              <UserPlus className="mr-2 h-4 w-4" />
              {t("dashboard.addClub")}
            </Button>
            <Button variant="outline" disabled>
              <Mail className="mr-2 h-4 w-4" />
              {t("dashboard.inviteInspector")}
            </Button>
            <Button variant="outline" disabled>
              <Trophy className="mr-2 h-4 w-4" />
              {t("dashboard.scheduleMatch")}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/marketplace">
                <Shield className="mr-2 h-4 w-4" />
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