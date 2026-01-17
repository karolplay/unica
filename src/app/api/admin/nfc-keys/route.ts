import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(request: NextRequest) {
  // Security Check: Only superadmins can access NFC keys
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session || session.user.role !== "superadmin") {
    return NextResponse.json(
      { status: 'error', message: 'Unauthorized' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    ntag213: {
      master_password: process.env.NFC_MASTER_PWD_NTAG213 || "0xFFFFFFFF",
    },
    ntag424dna: {
      key_0_factory: process.env.NFC_AES_KEY_0_NTAG424 || "00112233445566778899AABBCCDDEEFF",
      key_1_production_sdm: process.env.NFC_AES_KEY_1_NTAG424 || "A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2",
      key_2_production_auth: process.env.NFC_AES_KEY_2_NTAG424 || "F0E0D0C0B0A0F1E1D1C1B1A1F2E2D2C2",
    }
  });
}
