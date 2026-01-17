import Link from "next/link";
import { Header } from "@/components/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Smartphone, Nfc, ArrowLeft, ShieldQuestion } from "lucide-react";

interface Props {
  ivi: string;
}

export function ScanTagPrompt({ ivi }: Props) {
  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>

        <div className="max-w-lg mx-auto mt-12">
          <Card className="border-2 border-amber-500/30">
            <CardContent className="pt-8 pb-8">
              <div className="text-center space-y-6">
                <div className="h-20 w-20 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto">
                  <ShieldQuestion className="h-10 w-10 text-amber-500" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold mb-2">Verificación Requerida</h1>
                  <p className="text-muted-foreground">
                    Para verificar la autenticidad de este jersey, necesitas escanear el chip NFC embebido.
                  </p>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    <strong>IVI:</strong> {ivi}
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">
                    Este código IVI existe en nuestro sistema, pero para confirmar que tienes el jersey físico, 
                    debes escanearlo con tu teléfono NFC.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                    <Nfc className="h-8 w-8 text-primary" />
                    <div className="text-left">
                      <p className="font-medium">Escanear con NFC</p>
                      <p className="text-sm text-muted-foreground">
                        Acerca tu teléfono al chip NFC del jersey
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                    <Smartphone className="h-8 w-8 text-primary" />
                    <div className="text-left">
                      <p className="font-medium">App UN.I.C.A.</p>
                      <p className="text-sm text-muted-foreground">
                        Descarga nuestra app para una mejor experiencia
                      </p>
                    </div>
                  </div>
                </div>

                <Button asChild className="w-full">
                  <Link href={`/history/${ivi}`}>
                    Ver información pública (sin verificar)
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8 mt-auto bg-background">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} UN.I.C.A. Todos los derechos reservados
        </div>
      </footer>
    </div>
  );
}
