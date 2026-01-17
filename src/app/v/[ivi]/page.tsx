import { db } from "@/db";
import { nfcTags, jerseys, clubs, players, matches, jerseyHistory, scanLogs } from "@/db/schema";
import { eq, sql, desc } from "drizzle-orm";
import { verifyNtag424Sun } from "@/lib/nfc-crypto";
import { headers } from "next/headers";
import { VerifiedJerseyView } from "./VerifiedJerseyView";
import { ScanTagPrompt } from "./ScanTagPrompt";
import { VerificationFailed } from "./VerificationFailed";

interface Props {
  params: Promise<{ ivi: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

async function verifyAndGetJersey(ivi: string, uid: string, ctr: string, cmac: string, fullUrl: string) {
  const nfcTagResult = await db
    .select()
    .from(nfcTags)
    .where(sql`LOWER(${nfcTags.uid}) = LOWER(${uid})`)
    .limit(1);

  if (nfcTagResult.length === 0) {
    return { error: "TAG_NOT_FOUND", message: "NFC tag not registered in system" };
  }

  const nfcTag = nfcTagResult[0];

  const sdmKey = process.env.NFC_AES_KEY_1_NTAG424 || 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2';
  const isValid = verifyNtag424Sun(uid, ctr, cmac, sdmKey, fullUrl);

  if (!isValid) {
    return { error: "INVALID_SIGNATURE", message: "Cryptographic signature invalid" };
  }

  const currentCounter = parseInt(ctr, 16);
  const lastCounter = nfcTag.lastCounter || 0;

  if (currentCounter <= lastCounter) {
    return { 
      error: "REPLAY_ATTACK", 
      message: "Counter not incremented - possible replay attack",
      details: { received: currentCounter, last: lastCounter }
    };
  }

  const now = new Date().toISOString();
  await db.update(nfcTags)
    .set({
      lastCounter: currentCounter,
      scanCount: (nfcTag.scanCount || 0) + 1,
      lastScannedAt: now,
      updatedAt: now
    })
    .where(eq(nfcTags.id, nfcTag.id));

  const headersList = await headers();
  const ipAddress = headersList.get('x-forwarded-for')?.split(',')[0] || headersList.get('x-real-ip') || 'unknown';
  
  await db.insert(scanLogs).values({
    nfcTagId: nfcTag.id,
    device: headersList.get('user-agent') || 'Unknown',
    scannedAt: now,
    ipAddress: ipAddress,
    userAgent: headersList.get('user-agent'),
    createdAt: now,
  });

  const jersey = await db.query.jerseys.findFirst({
    where: eq(jerseys.id, nfcTag.jerseyId),
  });

  if (!jersey) {
    return { error: "JERSEY_NOT_FOUND", message: "Jersey not found for this tag" };
  }

  const [club, player, match, certifications] = await Promise.all([
    db.query.clubs.findFirst({ where: eq(clubs.id, jersey.clubId) }),
    jersey.playerId ? db.query.players.findFirst({ where: eq(players.id, jersey.playerId) }) : null,
    jersey.matchId ? db.query.matches.findFirst({ where: eq(matches.id, jersey.matchId) }) : null,
    db.select().from(jerseyHistory).where(eq(jerseyHistory.jerseyId, jersey.id)).orderBy(desc(jerseyHistory.certifiedAt)),
  ]);

  return {
    success: true,
    jersey,
    club,
    player,
    match,
    certifications,
    scanCount: (nfcTag.scanCount || 0) + 1,
    verifiedAt: now,
  };
}

export default async function TagVerificationPage({ params, searchParams }: Props) {
  const { ivi } = await params;
  const sParams = await searchParams;
  
  const uid = typeof sParams.uid === 'string' ? sParams.uid : undefined;
  const ctr = typeof sParams.ctr === 'string' ? sParams.ctr : undefined;
  const cmac = typeof sParams.cmac === 'string' ? sParams.cmac : undefined;

  if (!uid || !ctr || !cmac) {
    return <ScanTagPrompt ivi={ivi} />;
  }

  const headersList = await headers();
  const host = headersList.get('host') || 'unicahistory.com';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const fullUrl = `${protocol}://${host}/v/${ivi}?uid=${uid}&ctr=${ctr}&cmac=${cmac}`;

  const result = await verifyAndGetJersey(ivi, uid, ctr, cmac, fullUrl);

  if ('error' in result) {
    return <VerificationFailed error={result.error} message={result.message} ivi={ivi} />;
  }

  return (
    <VerifiedJerseyView 
      jersey={result.jersey}
      club={result.club}
      player={result.player}
      match={result.match}
      certifications={result.certifications}
      scanCount={result.scanCount}
      verifiedAt={result.verifiedAt}
    />
  );
}
