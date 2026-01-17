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
  ShoppingBag,
  Trophy,
  Clock,
  TrendingUp,
  Loader2,
  ArrowRight,
  Package,
  Upload,
  Image as ImageIcon,
  Video,
  Edit,
} from "lucide-react";

interface UserBid {
  id: number;
  auctionId: number;
  bidAmount: string;
  bidTime: string;
  status: string;
}

interface UserAuction {
  id: number;
  sellerId: number;
  jerseyId: number;
  startingPrice: string;
  currentPrice: string;
  startTime: string;
  endTime: string;
  status: string;
  photoUrls: string[];
  videoUrls: string[];
  jersey?: {
    ivi: string;
    playerName: string;
    jerseyNumber: number;
  };
}

export default function FanDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [userBids, setUserBids] = useState<UserBid[]>([]);
  const [userAuctions, setUserAuctions] = useState<UserAuction[]>([]);
  const [userId, setUserId] = useState<number | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (session?.user) {
      fetchUserData();
    }
  }, [session]);

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      
      // Get user ID from our users table
      const usersRes = await fetch(
        `/api/users?search=${encodeURIComponent(session?.user?.email || "")}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const users = await usersRes.json();
      const currentUser = users.find(
        (u: any) => u.email === session?.user?.email?.toLowerCase()
      );

      if (currentUser) {
        setUserId(currentUser.id);

        // Fetch user bids
        const bidsRes = await fetch(`/api/bids?bidderId=${currentUser.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const bidsData = await bidsRes.json();
        setUserBids(Array.isArray(bidsData) ? bidsData : []);

        // Fetch user auctions (sales)
        const auctionsRes = await fetch(`/api/auctions?sellerId=${currentUser.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const auctionsData = await auctionsRes.json();
        setUserAuctions(Array.isArray(auctionsData) ? auctionsData : []);
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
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

  const activeBids = userBids.filter((b) => b.status === "active" || b.status === "winning");
  const wonAuctions = userBids.filter((b) => b.status === "winning");
  const activeAuctions = userAuctions.filter((a) => a.status === "active");

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {t("login.welcomeBack")}, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground">
            {t("fan.subtitle")}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeBids.length}</p>
                <p className="text-sm text-muted-foreground">{t("fan.activeBids")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{wonAuctions.length}</p>
                <p className="text-sm text-muted-foreground">{t("fan.auctionsWon")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{userAuctions.length}</p>
                <p className="text-sm text-muted-foreground">{t("fan.mySales")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Shield className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{userBids.length}</p>
                <p className="text-sm text-muted-foreground">{t("fan.totalBids")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* My Sales */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                {t("fan.mySales")}
              </CardTitle>
              <CardDescription>{t("fan.salesDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              {userAuctions.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {t("fan.noSalesYet")}
                  </p>
                  <Button asChild>
                    <Link href="/marketplace/create">
                      <Upload className="mr-2 h-4 w-4" />
                      {t("fan.uploadJersey")}
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {userAuctions.map((auction) => (
                    <div
                      key={auction.id}
                      className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                    >
                      {/* Thumbnail */}
                      <div className="h-16 w-16 rounded-md bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                        {auction.photoUrls && auction.photoUrls.length > 0 ? (
                          <img
                            src={auction.photoUrls[0]}
                            alt="Jersey"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-8 w-8 text-muted-foreground" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium truncate">
                              #{auction.jersey?.jerseyNumber} {auction.jersey?.playerName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {t("jersey.ivi")}: {auction.jersey?.ivi}
                            </p>
                          </div>
                          <Badge
                            variant={auction.status === "active" ? "default" : "outline"}
                          >
                            {auction.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <ImageIcon className="h-3 w-3" />
                            {auction.photoUrls?.length || 0} {t("fan.photos")}
                          </span>
                          <span className="flex items-center gap-1">
                            <Video className="h-3 w-3" />
                            {auction.videoUrls?.length || 0} {t("fan.videos")}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="flex-1"
                          >
                            <Link href={`/marketplace/${auction.id}`}>
                              {t("fan.viewAuction")}
                            </Link>
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            asChild
                            className="flex-1"
                          >
                            <Link href={`/marketplace/${auction.id}/edit`}>
                              <Edit className="mr-1 h-3 w-3" />
                              {t("fan.addMedia")}
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Active Bids */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {t("fan.yourActiveBids")}
              </CardTitle>
              <CardDescription>{t("fan.biddingOn")}</CardDescription>
            </CardHeader>
            <CardContent>
              {activeBids.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {t("fan.noActiveBids")}
                  </p>
                  <Button asChild>
                    <Link href="/marketplace">
                      {t("fan.browseMarketplace")}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeBids.slice(0, 5).map((bid) => (
                    <Link
                      key={bid.id}
                      href={`/marketplace/${bid.auctionId}`}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                    >
                      <div>
                        <p className="font-medium">{t("fan.auctionNotFound")} #{bid.auctionId}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(bid.bidTime).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">
                          ${parseFloat(bid.bidAmount).toLocaleString()}
                        </p>
                        <Badge
                          variant={bid.status === "winning" ? "default" : "outline"}
                        >
                          {bid.status}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                  {activeBids.length > 5 && (
                    <Button variant="ghost" className="w-full" asChild>
                      <Link href="/fan/bids">{t("view")} {t("all")}</Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>{t("fan.quickActions")}</CardTitle>
            <CardDescription>{t("fan.commonTasks")}</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Button 
              variant="default" 
              className="w-full justify-start bg-primary hover:bg-primary/90" 
              asChild
            >
              <Link href="/marketplace/create">
                <Upload className="mr-2 h-4 w-4" />
                {t("fan.uploadJersey")}
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/marketplace">
                <ShoppingBag className="mr-2 h-4 w-4" />
                {t("fan.browseMarketplace")}
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/certificacion">
                <Shield className="mr-2 h-4 w-4" />
                {t("fan.verifyJersey")}
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>{t("fan.recentActivity")}</CardTitle>
            <CardDescription>{t("fan.latestActions")}</CardDescription>
          </CardHeader>
          <CardContent>
            {userBids.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                {t("fan.noActivity")}
              </p>
            ) : (
              <div className="space-y-4">
                {userBids.slice(0, 10).map((bid) => (
                  <div
                    key={bid.id}
                    className="flex items-center gap-4 p-3 border-b last:border-0"
                  >
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <TrendingUp className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">
                        {t("fan.placedBid")} #{bid.auctionId}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(bid.bidTime).toLocaleString()}
                      </p>
                    </div>
                    <p className="font-bold">
                      ${parseFloat(bid.bidAmount).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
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