This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## UN.I.C.A. API Endpoints

This project includes two distinct endpoints for jersey authentication and lookup:

### 1. Full Cryptographic Validation (NFC Required)

**Endpoint:** `POST /api/unica/validator`

**Purpose:** Complete authentication with NFC tag scanning and cryptographic validation.

**Use case:** Verifying authenticity of a jersey by scanning its embedded NFC tag.

**Required parameters:**
- `uid` (string): 14-character hexadecimal NFC tag UID
- `device` (string): Device type performing the scan
- `appVersion` (string, optional): App version

**Response:** Full validation result including authenticity status, jersey details, club, player, and marketplace information.

**Example:**
```bash
curl -X POST http://localhost:3000/api/unica/validator \
  -H "Content-Type: application/json" \
  -d '{"uid":"044BD0B2252091","device":"android"}'
```

### 2. IVI-Only Informational Lookup (No Verification)

**Endpoint:** `GET /api/unica/lookup?ivi=<IVI>`

**Purpose:** Retrieve public history URL using only the visible IVI code printed on the jersey.

**Use case:** Quick informational lookup for someone viewing a jersey in a store or online without NFC scanning capabilities.

**Required parameters:**
- `ivi` (string, query param): The visible identifier code (e.g., "FC177102")

**Response:** 
- `status: "ok"` with history URL if found
- `status: "not_found"` if IVI doesn't exist

**Important notes:**
- ⚠️ This endpoint does NOT perform authentication or verification
- ⚠️ Does NOT validate NFC tags or cryptography
- ⚠️ Does NOT return internal data (UID, keys, validation status)
- ✅ Safe for public use - only returns public history URL

**Example:**
```bash
# Found
curl http://localhost:3000/api/unica/lookup?ivi=FC177102
# Response: {"status":"ok","ivi":"FC177102","historyUrl":"https://unicahistory.com/history/FC177102"}

# Not found
curl http://localhost:3000/api/unica/lookup?ivi=INVALID
# Response: {"status":"not_found"}
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.