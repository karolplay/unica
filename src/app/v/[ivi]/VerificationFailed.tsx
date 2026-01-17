"use client";

import Link from "next/link";
import { Header } from "@/components/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShieldX, AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  error: string;
  message: string;
  ivi: string;
}

export function VerificationFailed({ error, message, ivi }: Props) {
  const getErrorDetails = () => {
    switch (error) {
      case "TAG_NOT_FOUND":
        return {
          title: "Tag No Registrado",
          description: "Este chip NFC no está registrado en el sistema UN.I.C.A.",
          icon: ShieldX,
          color: "red",
        };
      case "INVALID_SIGNATURE":
        return {
          title: "Firma Inválida",
          description: "La firma criptográfica no coincide. Este podría ser un tag clonado o alterado.",
          icon: ShieldX,
          color: "red",
        };
      case "REPLAY_ATTACK":
        return {
          title: "Posible Ataque de Repetición",
          description: "El contador del tag no ha incrementado. Esto puede indicar un intento de clonar la URL o un tag falsificado.",
          icon: AlertTriangle,
          color: "amber",
        };
      case "JERSEY_NOT_FOUND":
        return {
          title: "Jersey No Encontrado",
          description: "El tag está registrado pero no hay un jersey asociado en el sistema.",
          icon: AlertTriangle,
          color: "amber",
        };
      default:
        return {
          title: "Error de Verificación",
          description: message,
          icon: ShieldX,
          color: "red",
        };
    }
  };

  const details = getErrorDetails();
  const Icon = details.icon;
  const colorClasses = details.color === "red" 
    ? "bg-red-500/10 border-red-500/30 text-red-500"
    : "bg-amber-500/10 border-amber-500/30 text-amber-500";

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
          <Card className={`border-2 ${details.color === "red" ? "border-red-500/30" : "border-amber-500/30"}`}>
            <CardContent className="pt-8 pb-8">
              <div className="text-center space-y-6">
                <div className={`h-20 w-20 rounded-full flex items-center justify-center mx-auto ${colorClasses}`}>
                  <Icon className="h-10 w-10" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold mb-2">{details.title}</h1>
                  <p className="text-muted-foreground">
                    {details.description}
                  </p>
                </div>

                <div className={`${details.color === "red" ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800" : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"} border rounded-lg p-4`}>
                  <p className="text-sm">
                    <strong>IVI:</strong> {ivi}
                  </p>
                  <p className="text-sm mt-1">
                    <strong>Código de error:</strong> {error}
                  </p>
                </div>

                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => window.location.reload()}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Escanear de nuevo
                  </Button>

                  <Button asChild variant="ghost" className="w-full">
                    <Link href="/">
                      Volver al inicio
                    </Link>
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Si crees que esto es un error, contacta a soporte@unicahistory.com
                </p>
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
