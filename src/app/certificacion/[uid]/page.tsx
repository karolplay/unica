import { Suspense } from "react";
import { Header } from "@/components/header";
import { CertificationDetailClient } from "./CertificationDetailClient";
import { db } from "@/db";
import { nfcTags, jerseys, clubs, players, matches, jerseyHistory, unicaHashRecords, scanLogs } from "@/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";
import { Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyNtag424Sun } from "@/lib/nfc-crypto";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// Enable ISR: Revalidate every hour
export const revalidate = 3600;

async function getCertificationData(uid: string, ctr?: string, cmac?: string) {
  // Find NFC Tag
  const nfcTag = await db.query.nfcTags.findFirst({
    where: eq(nfcTags.uid, uid),
    with: {
      jersey: {
        with: {
          club: true,
          player: true,
          match: true,
          history: {
            orderBy: [desc(jerseyHistory.certifiedAt)]
          },
          hashes: {
            orderBy: [desc(unicaHashRecords.createdAt)]
          }
        }
      }
    }
  });

  if (!nfcTag || !nfcTag.jersey) return null;

  let cryptographicVerification = null;

    // Cryptographic Verification if parameters are present
    if (ctr && cmac) {
      // Use the production key for SDM (Key 1) as configured in the manual
      const sdmKey = process.env.NFC_AES_KEY_1_NTAG424 || 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2';
      
      // We pass a dummy URL that has the expected format so verifyNtag424Sun can extract the message correctly.
      // The signed message starts from the UID, so this dummy URL will work perfectly.
      const dummyUrl = `https://unicahistory.com/v/dummy?uid=${uid}&ctr=${ctr}&cmac=${cmac}`;
      const isValid = verifyNtag424Sun(uid, ctr, cmac, sdmKey, dummyUrl);

    
    if (isValid) {
      const currentCounter = parseInt(ctr, 16);
      const isNewScan = currentCounter > (nfcTag.lastCounter || 0);
      
      cryptographicVerification = {
        isValid: true,
        isNewScan,
        counter: currentCounter
      };

      // Only update if it's a new scan to avoid double-counting on refresh
      if (isNewScan) {
        const now = new Date().toISOString();
        await db.update(nfcTags)
          .set({
            lastCounter: currentCounter,
            scanCount: (nfcTag.scanCount || 0) + 1,
            lastScannedAt: now,
            updatedAt: now
          })
          .where(eq(nfcTags.id, nfcTag.id));
          
        // Log scan
        await db.insert(scanLogs).values({
          nfcTagId: nfcTag.id,
          device: 'Web Browser (SUN)',
          scannedAt: now,
          createdAt: now,
        });
      }
    } else {
      cryptographicVerification = { isValid: false };
    }
  }

  // Get scan info
  const lastScan = await db.query.scanLogs.findFirst({
    where: eq(scanLogs.nfcTagId, nfcTag.id),
    orderBy: [desc(scanLogs.scannedAt)]
  });

  return {
    jersey: nfcTag.jersey,
    nfcTag: {
      uid: nfcTag.uid,
      tagType: nfcTag.tagType,
      attachedAt: nfcTag.attachedAt,
      lastScannedAt: nfcTag.lastScannedAt,
    },
    club: nfcTag.jersey.club,
    player: nfcTag.jersey.player,
    match: nfcTag.jersey.match,
    certificationHistory: nfcTag.jersey.history,
    scanInfo: {
      totalScans: nfcTag.scanCount,
      lastScanned: lastScan?.scannedAt || null,
    },
    hashes: nfcTag.jersey.hashes,
    cryptographicVerification
  };
}

export default async function CertificacionDetailPage({ 
  params,
  searchParams
}: { 
  params: Promise<{ uid: string }>,
  searchParams: Promise<{ ctr?: string, cmac?: string }>
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const uid = decodeURIComponent(resolvedParams.uid);

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const data = await getCertificationData(uid, resolvedSearchParams.ctr, resolvedSearchParams.cmac);

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header initialSession={session} />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <Shield className="h-16 w-16 text-muted-foreground/50" />
          <p className="text-xl font-medium text-muted-foreground">
            Certificación no encontrada
          </p>
          <Button asChild>
            <Link href="/certificacion">Volver</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header initialSession={session} />

      <main className="flex-1 container mx-auto px-4 py-8">
        <CertificationDetailClient 
          data={data} 
          hashes={data.hashes}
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
