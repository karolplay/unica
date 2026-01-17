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
  Users,
  Building2,
  Shirt,
  Trophy,
  Loader2,
  TrendingUp,
    Activity,
    Settings,
    Key,
    Copy,
    Check
  } from "lucide-react";
  
  interface Stats {
    federations: number;
    clubs: number;
    players: number;
    jerseys: number;
    matches: number;
    users: number;
  }

  interface NFCKeys {
    ntag213: {
      master_password: string;
    };
    ntag424dna: {
      key_0_factory: string;
      key_1_production_sdm: string;
      key_2_production_auth: string;
    };
  }

  export default function AdminDashboard() {
    const { t } = useTranslation();
    const router = useRouter();
    const { data: session, isPending } = useSession();
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState<Stats>({
      federations: 0,
      clubs: 0,
      players: 0,
      jerseys: 0,
      matches: 0,
      users: 0,
    });
    const [nfcKeys, setNfcKeys] = useState<NFCKeys | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);


  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

    useEffect(() => {
      if (session?.user) {
        fetchStats();
        fetchNFCKeys();
      }
    }, [session]);

    const fetchNFCKeys = async () => {
      try {
        const res = await fetch("/api/admin/nfc-keys");
        const data = await res.json();
        setNfcKeys(data);
      } catch (err) {
        console.error("Error fetching NFC keys:", err);
      }
    };

    const copyToClipboard = (text: string, id: string) => {
      navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 2000);
    };

    const fetchStats = async () => {

    try {
      const token = localStorage.getItem("bearer_token");
      const headers = { Authorization: `Bearer ${token}` };

      const [federationsRes, clubsRes, playersRes, jerseysRes, matchesRes, usersRes] =
        await Promise.all([
          fetch("/api/federations", { headers }),
          fetch("/api/clubs", { headers }),
          fetch("/api/players", { headers }),
          fetch("/api/jerseys", { headers }),
          fetch("/api/matches", { headers }),
          fetch("/api/users", { headers }),
        ]);

      const [federations, clubs, players, jerseys, matches, users] = await Promise.all([
        federationsRes.json(),
        clubsRes.json(),
        playersRes.json(),
        jerseysRes.json(),
        matchesRes.json(),
        usersRes.json(),
      ]);

      setStats({
        federations: Array.isArray(federations) ? federations.length : 0,
        clubs: Array.isArray(clubs) ? clubs.length : 0,
        players: Array.isArray(players) ? players.length : 0,
        jerseys: Array.isArray(jerseys) ? jerseys.length : 0,
        matches: Array.isArray(matches) ? matches.length : 0,
        users: Array.isArray(users) ? users.length : 0,
      });
    } catch (err) {
      console.error("Error fetching stats:", err);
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

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="destructive">{t("role.superadmin")}</Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage the entire UN.I.C.A. platform
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 text-center">
              <Building2 className="h-8 w-8 mx-auto text-primary mb-2" />
              <p className="text-2xl font-bold">{stats.federations}</p>
              <p className="text-xs text-muted-foreground">Federations</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="h-8 w-8 mx-auto text-blue-600 mb-2" />
              <p className="text-2xl font-bold">{stats.clubs}</p>
              <p className="text-xs text-muted-foreground">Clubs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Trophy className="h-8 w-8 mx-auto text-green-600 mb-2" />
              <p className="text-2xl font-bold">{stats.players}</p>
              <p className="text-xs text-muted-foreground">Players</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Shirt className="h-8 w-8 mx-auto text-orange-600 mb-2" />
              <p className="text-2xl font-bold">{stats.jerseys}</p>
              <p className="text-xs text-muted-foreground">Jerseys</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Activity className="h-8 w-8 mx-auto text-purple-600 mb-2" />
              <p className="text-2xl font-bold">{stats.matches}</p>
              <p className="text-xs text-muted-foreground">Matches</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Shield className="h-8 w-8 mx-auto text-red-600 mb-2" />
              <p className="text-2xl font-bold">{stats.users}</p>
              <p className="text-xs text-muted-foreground">Users</p>
            </CardContent>
          </Card>
        </div>

        {/* Management Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Federations
              </CardTitle>
              <CardDescription>Manage national football federations</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold mb-4">{stats.federations}</p>
              <Button className="w-full" variant="outline" disabled>
                Manage Federations
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Clubs
              </CardTitle>
              <CardDescription>Manage football clubs</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold mb-4">{stats.clubs}</p>
              <Button className="w-full" variant="outline" disabled>
                Manage Clubs
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Users
              </CardTitle>
              <CardDescription>Manage platform users</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold mb-4">{stats.users}</p>
              <Button className="w-full" variant="outline" disabled>
                Manage Users
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shirt className="h-5 w-5" />
                Jerseys
              </CardTitle>
              <CardDescription>View all registered jerseys</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold mb-4">{stats.jerseys}</p>
              <Button className="w-full" variant="outline" disabled>
                View Jerseys
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Marketplace
              </CardTitle>
              <CardDescription>Monitor marketplace activity</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" asChild>
                <Link href="/marketplace">View Marketplace</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Settings
              </CardTitle>
              <CardDescription>Platform configuration</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline" disabled>
                System Settings
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* NFC Security Keys Section */}
        {nfcKeys && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 text-destructive">
              <Key className="h-6 w-6" />
              NFC Security Keys (Development Mode)
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-destructive/20 bg-destructive/5">
                <CardHeader>
                  <CardTitle>NTAG 213 (Legacy)</CardTitle>
                  <CardDescription>Master keys for basic tag sealing</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Master Password</p>
                      <code className="text-sm font-mono">{nfcKeys.ntag213.master_password}</code>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => copyToClipboard(nfcKeys.ntag213.master_password, 'p213')}
                    >
                      {copiedKey === 'p213' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-destructive/20 bg-destructive/5">
                <CardHeader>
                  <CardTitle>NTAG 424 DNA (Secure)</CardTitle>
                  <CardDescription>AES-128 Production keys for crypto-validation</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                    <div className="flex-1 mr-4 overflow-hidden">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Key 0 (Factory/Root)</p>
                      <code className="text-xs font-mono break-all">{nfcKeys.ntag424dna.key_0_factory}</code>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => copyToClipboard(nfcKeys.ntag424dna.key_0_factory, 'k0')}
                    >
                      {copiedKey === 'k0' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                    <div className="flex-1 mr-4 overflow-hidden">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Key 1 (SDM/Production)</p>
                      <code className="text-xs font-mono break-all">{nfcKeys.ntag424dna.key_1_production_sdm}</code>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => copyToClipboard(nfcKeys.ntag424dna.key_1_production_sdm, 'k1')}
                    >
                      {copiedKey === 'k1' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                    <div className="flex-1 mr-4 overflow-hidden">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Key 2 (Auth/Production)</p>
                      <code className="text-xs font-mono break-all">{nfcKeys.ntag424dna.key_2_production_auth}</code>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => copyToClipboard(nfcKeys.ntag424dna.key_2_production_auth, 'k2')}
                    >
                      {copiedKey === 'k2' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
            <p className="mt-4 text-sm text-destructive font-medium flex items-center gap-1">
              <Shield className="h-4 w-4" />
              Warning: These keys are sensitive. They will be removed from this view in production.
            </p>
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
