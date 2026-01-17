import { CertificacionClient } from "./CertificacionClient";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export default async function CertificacionPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return <CertificacionClient session={session} />;
}
