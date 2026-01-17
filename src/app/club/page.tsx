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
  Users,
  Shirt,
  Trophy,
  Loader2,
  UserPlus,
  Plus,
  CheckCircle2,
  Package,
} from "lucide-react";

interface Player {
  id: number;
  name: string;
  jerseyNumber: number;
  position: string;
  status: string;
}

interface Jersey {
  id: number;
  ivi: string;
  jerseyNumber: number;
  jerseyType: string;
  size: string;
  status: string;
  playerId: number | null;
}

export default function ClubDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [players, setPlayers] = useState<Player[]>([]);
  const [jerseys, setJerseys] = useState<Jersey[]>([]);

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

      const [playersRes, jerseysRes] = await Promise.all([
        fetch("/api/players", { headers }),
        fetch("/api/jerseys", { headers }),
      ]);

      const [playersData, jerseysData] = await Promise.all([
        playersRes.json(),
        jerseysRes.json(),
      ]);

      setPlayers(Array.isArray(playersData) ? playersData : []);
      setJerseys(Array.isArray(jerseysData) ? jerseysData : []);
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

  const activePlayers = players.filter((p) => p.status === "active");
  const certifiedJerseys = jerseys.filter(
    (j) => j.status === "match_used_verified" || j.status === "pre_match_certified"
  );
  const inventoryJerseys = jerseys.filter((j) => j.status === "inventory");

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-primary border-primary">
              {t("role.club")}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {t("login.welcomeBack")}, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground">
            {t("dashboard.manageClubPlayers")}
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
                <p className="text-2xl font-bold">{activePlayers.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.activePlayers")}</p>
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
                <p className="text-sm text-muted-foreground">{t("dashboard.certifiedJerseys")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{inventoryJerseys.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.inInventory")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Shirt className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{jerseys.length}</p>
                <p className="text-sm text-muted-foreground">{t("dashboard.totalJerseys")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Players */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {t("dashboard.players")}
                </CardTitle>
                <CardDescription>{t("dashboard.managePlayers")}</CardDescription>
              </div>
              <Button size="sm" disabled>
                <UserPlus className="mr-2 h-4 w-4" />
                {t("dashboard.addPlayer")}
              </Button>
            </CardHeader>
            <CardContent>
              {players.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {t("dashboard.noPlayersYet")}
                </p>
              ) : (
                <div className="space-y-3">
                  {players.slice(0, 5).map((player) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-bold">
                          {player.jerseyNumber}
                        </div>
                        <div>
                          <p className="font-medium">{player.name}</p>
                          <p className="text-sm text-muted-foreground">{player.position}</p>
                        </div>
                      </div>
                      <Badge variant={player.status === "active" ? "default" : "secondary"}>
                        {player.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Jerseys */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Shirt className="h-5 w-5" />
                  {t("dashboard.jerseys")}
                </CardTitle>
                <CardDescription>{t("dashboard.manageInventory")}</CardDescription>
              </div>
              <Button size="sm" disabled>
                <Plus className="mr-2 h-4 w-4" />
                {t("dashboard.registerJersey")}
              </Button>
            </CardHeader>
            <CardContent>
              {jerseys.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {t("dashboard.noJerseysYet")}
                </p>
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
        </div>

        {/* Quick Actions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>{t("dashboard.quickActions")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" disabled>
              <UserPlus className="mr-2 h-4 w-4" />
              {t("dashboard.addPlayer")}
            </Button>
            <Button variant="outline" disabled>
              <Plus className="mr-2 h-4 w-4" />
              {t("dashboard.registerJersey")}
            </Button>
            <Button variant="outline" disabled>
              <Trophy className="mr-2 h-4 w-4" />
              {t("dashboard.viewMatches")}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/certificacion">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {t("dashboard.verifyJersey")}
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