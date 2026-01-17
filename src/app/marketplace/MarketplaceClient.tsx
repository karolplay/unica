"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/hooks/useTranslation";
import { 
  Search, 
  CheckCircle2, 
  Users, 
  Trophy, 
  Calendar,
  Clock,
  TrendingUp,
  Shield,
  Plus,
  Layers
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Industry {
  id: string;
  name: string;
  slug: string;
}

interface Auction {
  id: number;
  jerseyId: number;
  sellerId: number;
  startingPrice: string;
  currentPrice: string;
  buyNowPrice: string | null;
  startTime: string;
  endTime: string;
  status: string;
  jersey?: {
    id: number;
    industryId: string | null;
    ivi: string;
    jerseyNumber: number | null;
    jerseyType: string | null;
    size: string | null;
    status: string;
    imageUrl: string | null;
    mediaImages?: any;
    industry?: Industry;
    player?: {
      name: string;
      position: string;
    } | null;
    club?: {
      name: string;
      city: string;
    } | null;
    match?: {
      competition: string;
      matchDate: string;
      venue: string;
    } | null;
  } | null;
  bidCount?: number;
}

interface MarketplaceClientProps {
  initialAuctions: Auction[];
  initialIndustries: Industry[];
  hasSession: boolean;
}

export function MarketplaceClient({ 
  initialAuctions, 
  initialIndustries,
  hasSession 
}: MarketplaceClientProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");

  const filteredAuctions = useMemo(() => {
    let filtered = [...initialAuctions];

    // Filter by tab
    if (activeTab === "endingSoon") {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      filtered = filtered.filter((a) => new Date(a.endTime) <= tomorrow);
    } else if (activeTab === "active") {
      filtered = filtered.filter((a) => a.status === "active");
    }

    // Filter by industry
    if (selectedIndustry !== "all") {
      filtered = filtered.filter((a) => a.jersey?.industryId === selectedIndustry);
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((a) => {
        const playerName = a.jersey?.player?.name?.toLowerCase() || "";
        const clubName = a.jersey?.club?.name?.toLowerCase() || "";
        const ivi = a.jersey?.ivi?.toLowerCase() || "";
        const jerseyNumber = a.jersey?.jerseyNumber?.toString() || "";
        const industryName = a.jersey?.industry?.name?.toLowerCase() || "";
        return (
          playerName.includes(query) ||
          clubName.includes(query) ||
          ivi.includes(query) ||
          jerseyNumber.includes(query) ||
          industryName.includes(query)
        );
      });
    }

    return filtered;
  }, [initialAuctions, searchQuery, activeTab, selectedIndustry]);

  const getTimeRemaining = (endTime: string) => {
    const end = new Date(endTime).getTime();
    const now = new Date().getTime();
    const diff = end - now;

    if (diff <= 0) return t("marketplace.auctionEnded");

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h ${t("marketplace.remaining")}`;
    if (hours > 0) return `${hours}h ${minutes}m ${t("marketplace.remaining")}`;
    return `${minutes}m ${t("marketplace.remaining")}`;
  };

  const stats = {
    activeAuctions: initialAuctions.length,
    endingToday: initialAuctions.filter((a) => {
      const end = new Date(a.endTime);
      const now = new Date();
      return end.toDateString() === now.toDateString();
    }).length,
    totalAssets: initialAuctions.length,
  };

  const getImageUrl = (auction: Auction) => {
    if (auction.jersey?.mediaImages) {
      try {
        const images = typeof auction.jersey.mediaImages === 'string' 
          ? JSON.parse(auction.jersey.mediaImages) 
          : auction.jersey.mediaImages;
        if (Array.isArray(images) && images.length > 0) {
          return images[0];
        }
      } catch (e) {
        console.error('Error parsing mediaImages:', e);
      }
    }
    return auction.jersey?.imageUrl || null;
  };

  return (
    <>
      {/* Page Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">{t("marketplace.title")}</h1>
          <p className="text-muted-foreground">{t("marketplace.subtitle")}</p>
        </div>
        {hasSession && (
          <Button asChild>
            <Link href="/marketplace/create">
              <Plus className="mr-2 h-4 w-4" />
              {t("marketplace.createAuction")}
            </Link>
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.activeAuctions}</p>
              <p className="text-sm text-muted-foreground">
                {t("marketplace.activeAuctions")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.endingToday}</p>
              <p className="text-sm text-muted-foreground">
                {t("marketplace.endingToday")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Shield className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalAssets}</p>
              <p className="text-sm text-muted-foreground">
                {t("marketplace.totalJerseys")}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("marketplace.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Industry" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las industrias</SelectItem>
                {initialIndustries.map((industry) => (
                  <SelectItem key={industry.id} value={industry.id}>
                    {industry.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="active">{t("marketplace.active")}</TabsTrigger>
              <TabsTrigger value="endingSoon">{t("marketplace.endingSoon")}</TabsTrigger>
              <TabsTrigger value="all">{t("marketplace.all")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Auctions Grid */}
      {filteredAuctions.length === 0 ? (
        <div className="text-center py-20">
          <Shield className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <p className="text-xl font-medium text-muted-foreground">
            {t("marketplace.noAuctions")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAuctions.map((auction) => {
            const imageUrl = getImageUrl(auction);
            const isArt = auction.jersey?.industry?.slug === 'fine-art';
            const isSoccer = auction.jersey?.industry?.slug === 'soccer';
            
            return (
              <Link key={auction.id} href={`/marketplace/${auction.id}`}>
                <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 group cursor-pointer h-full border-primary/10">
                  {/* Asset Image */}
                  <div className="relative aspect-square bg-gradient-to-br from-muted via-background to-muted/50">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={auction.jersey?.ivi || "Asset"}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-6xl font-bold text-muted-foreground/20">
                          {auction.jersey?.jerseyNumber ? `#${auction.jersey.jerseyNumber}` : "?"}
                        </span>
                      </div>
                    )}
                    {/* Badges */}
                    <div className="absolute top-3 right-3 flex flex-col gap-2">
                      <Badge className="bg-green-500 hover:bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        {t("marketplace.verified")}
                      </Badge>
                      {auction.jersey?.industry && (
                        <Badge variant="outline" className="bg-background/80 backdrop-blur-sm">
                          {auction.jersey.industry.name}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <CardContent className="p-4">
                    {/* Title & Organization */}
                    <div className="mb-3">
                      <h3 className="font-semibold text-lg truncate">
                        {auction.jersey?.player?.name || auction.jersey?.ivi}
                      </h3>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        {isSoccer ? <Users className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                        <span className="truncate">
                          {auction.jersey?.club?.name || auction.jersey?.industry?.name}
                        </span>
                      </div>
                    </div>

                    {/* Info Row (Dynamic) */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                      {auction.jersey?.match && (
                        <div className="flex items-center gap-1">
                          <Trophy className="h-3 w-3" />
                          <span className="truncate max-w-[80px]">
                            {auction.jersey.match.competition}
                          </span>
                        </div>
                      )}
                      {!isArt && auction.jersey?.size && (
                        <div className="flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          <span>Talla {auction.jersey.size}</span>
                        </div>
                      )}
                      {auction.jersey?.jerseyNumber && (
                        <div className="flex items-center gap-1">
                          <span className="font-bold">#{auction.jersey.jerseyNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Pricing */}
                    <div className="space-y-2 pt-3 border-t">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          {t("marketplace.currentBid")}
                        </span>
                        <span className="text-lg font-bold">
                          ${parseFloat(auction.currentPrice).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Time & Bids */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{getTimeRemaining(auction.endTime)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        <span>
                          {auction.bidCount || 0}{" "}
                          {(auction.bidCount || 0) === 1
                            ? t("marketplace.bid")
                            : t("marketplace.bids")}
                        </span>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      className="w-full mt-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                    >
                      {t("marketplace.viewDetails")}
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
