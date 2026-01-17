import { Suspense } from "react";
import { Header } from "@/components/header";
import { MarketplaceClient } from "./MarketplaceClient";
import { db } from "@/db";
import { industries, auctions, jerseys, clubs, players, matches, bids } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { Loader2 } from "lucide-react";

// Enable ISR: Revalidate every 60 seconds
export const revalidate = 60;

async function getMarketplaceData() {
  // Fetch industries
  const industriesList = await db.select().from(industries);

  // Fetch auctions with related data
  // We use a separate query for bid counts or a join with count
  const auctionsWithData = await db
    .select({
      auction: auctions,
      jersey: jerseys,
      industry: industries,
      club: clubs,
      player: players,
      match: matches,
      bidCount: sql<number>`(SELECT COUNT(*) FROM ${bids} WHERE ${bids.auctionId} = ${auctions.id})`.mapWith(Number),
    })
    .from(auctions)
    .leftJoin(jerseys, eq(auctions.jerseyId, jerseys.id))
    .leftJoin(industries, eq(jerseys.industryId, industries.id))
    .leftJoin(clubs, eq(jerseys.clubId, clubs.id))
    .leftJoin(players, eq(jerseys.playerId, players.id))
    .leftJoin(matches, eq(jerseys.matchId, matches.id))
    .where(eq(auctions.status, "active"))
    .orderBy(desc(auctions.createdAt))
    .limit(50);

  // Format the data for the client component
  const formattedAuctions = auctionsWithData.map((row) => ({
    ...row.auction,
    bidCount: row.bidCount,
    jersey: row.jersey ? {
      ...row.jersey,
      industry: row.industry,
      player: row.player,
      club: row.club,
      match: row.match,
    } : null,
  }));

  return {
    auctions: formattedAuctions,
    industries: industriesList,
  };
}

export default async function MarketplacePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const { auctions: initialAuctions, industries: initialIndustries } = await getMarketplaceData();

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header initialSession={session} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <MarketplaceClient 
          initialAuctions={initialAuctions as any} 
          initialIndustries={initialIndustries}
          hasSession={!!session}
        />
      </main>

      <footer className="border-t py-8 mt-auto bg-background">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} UN.I.C.A. Todos los derechos reservados
        </div>
      </footer>
    </div>
  );
}
