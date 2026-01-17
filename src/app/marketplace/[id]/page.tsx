import { Suspense } from "react";
import { Header } from "@/components/header";
import { AuctionDetailClient } from "./AuctionDetailClient";
import { db } from "@/db";
import { auctions, jerseys, clubs, players, matches, bids, industries, nfcTags, jerseyHistory, unicaHashRecords, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";

async function getAuctionDetails(id: number) {
  // Fetch auction with jersey and industry
  const auctionData = await db.query.auctions.findFirst({
    where: eq(auctions.id, id),
    with: {
      jersey: {
        with: {
          industry: true,
          player: true,
          club: true,
          match: true,
          nfcTag: true,
          history: {
            orderBy: [desc(jerseyHistory.certifiedAt)]
          },
          hashes: {
            orderBy: [desc(unicaHashRecords.createdAt)]
          }
        }
      },
      bids: {
        orderBy: [desc(bids.bidTime)]
      }
    }
  });

  return auctionData;
}

export default async function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const auctionId = parseInt(resolvedParams.id);

  if (isNaN(auctionId)) {
    notFound();
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const auction = await getAuctionDetails(auctionId);

  if (!auction) {
    notFound();
  }

  // Get current system user ID for owner checks
  let currentUserId: number | null = null;
  if (session?.user?.email) {
    const systemUser = await db.query.users.findFirst({
      where: eq(users.email, session.user.email.toLowerCase())
    });
    if (systemUser) {
      currentUserId = systemUser.id;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header initialSession={session} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <AuctionDetailClient 
          auction={auction} 
          jersey={auction.jersey}
          hasSession={!!session}
          currentUserId={currentUserId}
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
