import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { AesCmac } from '@/lib/nfc-crypto';

function generateValidSunUrl(uid: string, counter: number, sdmKey: string, baseUrl: string): string {
  const ctr = counter.toString(16).padStart(6, '0').toUpperCase();
  
  const ctrBytes = Buffer.from(ctr, 'hex');
  const ctrLe = Buffer.alloc(3);
  ctrLe[0] = ctrBytes[2];
  ctrLe[1] = ctrBytes[1];
  ctrLe[2] = ctrBytes[0];
  
  const sv2 = Buffer.concat([
    Buffer.from([0x3C, 0xC3, 0x00, 0x01, 0x00, 0x80]),
    Buffer.from(uid, 'hex'),
    ctrLe
  ]);
  
  const kSdm = Buffer.from(sdmKey, 'hex');
  const kSes = AesCmac.calculate(kSdm, sv2);
  
  const messageToSign = `${uid}&ctr=${ctr}&cmac=`;
  const fullCmac = AesCmac.calculate(kSes, Buffer.from(messageToSign, 'ascii'));
  const cmac = fullCmac.subarray(0, 8).toString('hex').toUpperCase();
  
  return `${baseUrl}?uid=${uid}&ctr=${ctr}&cmac=${cmac}`;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'info';
    const tagUid = searchParams.get('uid');
    const forceCounter = searchParams.get('counter');

    const sdmKey = process.env.NFC_AES_KEY_1_NTAG424 || 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2';
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://unicahistory.com';

    if (action === 'list') {
      const tags = await db
        .select({
          id: nfcTags.id,
          uid: nfcTags.uid,
          tagType: nfcTags.tagType,
          status: nfcTags.status,
          lastCounter: nfcTags.lastCounter,
          scanCount: nfcTags.scanCount,
          jerseyId: nfcTags.jerseyId,
          ivi: jerseys.ivi
        })
        .from(nfcTags)
        .leftJoin(jerseys, eq(nfcTags.jerseyId, jerseys.id))
        .where(eq(nfcTags.tagType, 'NTAG424'));

      return NextResponse.json({
        success: true,
        message: 'NTAG424 DNA tags available for testing',
        tags: tags.map(t => ({
          ...t,
          testUrl: `${baseUrl}/api/unica/test-sun?action=simulate&uid=${t.uid}`
        }))
      });
    }

    if (action === 'simulate' && tagUid) {
      const tagResult = await db
        .select({
          id: nfcTags.id,
          uid: nfcTags.uid,
          tagType: nfcTags.tagType,
          lastCounter: nfcTags.lastCounter,
          scanCount: nfcTags.scanCount,
          jerseyId: nfcTags.jerseyId,
          ivi: jerseys.ivi
        })
        .from(nfcTags)
        .leftJoin(jerseys, eq(nfcTags.jerseyId, jerseys.id))
        .where(sql`LOWER(${nfcTags.uid}) = LOWER(${tagUid})`)
        .limit(1);

      if (tagResult.length === 0) {
        return NextResponse.json({
          success: false,
          error: 'Tag not found'
        }, { status: 404 });
      }

      const tag = tagResult[0];
      const lastCounter = tag.lastCounter || 0;
      const nextCounter = forceCounter ? parseInt(forceCounter) : lastCounter + 1;
      
      const verifyUrl = generateValidSunUrl(
        tag.uid.toUpperCase(),
        nextCounter,
        sdmKey,
        `${baseUrl}/api/unica/verify-sun`
      );

      const publicUrl = generateValidSunUrl(
        tag.uid.toUpperCase(),
        nextCounter,
        sdmKey,
        `${baseUrl}/v/${tag.ivi}`
      );

      return NextResponse.json({
        success: true,
        message: 'Simulated NFC scan URLs generated',
        tag: {
          uid: tag.uid,
          ivi: tag.ivi,
          lastCounter,
          nextCounter,
          scanCount: tag.scanCount
        },
        urls: {
          verify: verifyUrl,
          public: publicUrl,
          description: 'Use "verify" URL to test API directly, "public" URL mimics real chip scan'
        },
        test: {
          step1: 'Click "verify" URL to validate the tag (should succeed)',
          step2: 'Click same URL again to see REPLAY_ATTACK detection',
          step3: `Generate new URL with counter=${nextCounter + 1} for next valid scan`
        }
      });
    }

    if (action === 'replay-test' && tagUid) {
      const tagResult = await db
        .select({
          uid: nfcTags.uid,
          lastCounter: nfcTags.lastCounter,
          ivi: jerseys.ivi
        })
        .from(nfcTags)
        .leftJoin(jerseys, eq(nfcTags.jerseyId, jerseys.id))
        .where(sql`LOWER(${nfcTags.uid}) = LOWER(${tagUid})`)
        .limit(1);

      if (tagResult.length === 0) {
        return NextResponse.json({ success: false, error: 'Tag not found' }, { status: 404 });
      }

      const tag = tagResult[0];
      const lastCounter = tag.lastCounter || 0;
      
      const oldUrl = generateValidSunUrl(
        tag.uid.toUpperCase(),
        Math.max(1, lastCounter - 1),
        sdmKey,
        `${baseUrl}/api/unica/verify-sun`
      );

      return NextResponse.json({
        success: true,
        message: 'Replay attack test URL (uses OLD counter)',
        tag: { uid: tag.uid, lastCounter },
        replayUrl: oldUrl,
        expected: 'Should return REPLAY_ATTACK error because counter <= lastCounter'
      });
    }

    return NextResponse.json({
      success: true,
      message: 'NFC SUN Test Endpoint',
      actions: {
        list: '/api/unica/test-sun?action=list - List all NTAG424 tags',
        simulate: '/api/unica/test-sun?action=simulate&uid=TAGUID - Generate valid scan URL',
        replay: '/api/unica/test-sun?action=replay-test&uid=TAGUID - Generate replay attack URL'
      },
      howItWorks: {
        step1: 'NTAG424 DNA chip generates unique URL each tap with UID + Counter + CMAC',
        step2: 'Server derives session key from master AES key + UID + Counter',
        step3: 'Server calculates expected CMAC and compares with received',
        step4: 'Server checks counter > last_counter to prevent replay attacks',
        step5: 'If copied URL is used, counter check fails = CLONE DETECTED'
      }
    });

  } catch (error) {
    console.error('Test SUN error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
