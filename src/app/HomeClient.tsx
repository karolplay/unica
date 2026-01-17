"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/header";
import { useTranslation } from "@/hooks/useTranslation";
import { 
  CheckCircle2, 
  Smartphone, 
  Lock, 
  TrendingUp,
  ArrowRight,
  Trophy,
  Music,
  Watch,
  Palette
} from "lucide-react";

const LOGO_URL = "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/logo-unicattt-1764998301183.png?width=8000&height=8000&resize=contain";

export function HomeClient({ session }: { session: any }) {
  const { t } = useTranslation();

  const industries = [
    {
      icon: <Trophy className="h-8 w-8" />,
      title: t("industries.sports.title"),
      subtitle: "NBA, NFL, FIFA, MLB",
      description: t("industries.sports.description"),
      color: "bg-blue-500/10 text-blue-500"
    },
    {
      icon: <Music className="h-8 w-8" />,
      title: t("industries.music.title"),
      subtitle: "Instrumentos, Merch",
      description: t("industries.music.description"),
      color: "bg-purple-500/10 text-purple-500"
    },
    {
      icon: <Watch className="h-8 w-8" />,
      title: t("industries.luxury.title"),
      subtitle: "Relojes, Bolsos",
      description: t("industries.luxury.description"),
      color: "bg-amber-500/10 text-amber-500"
    },
    {
      icon: <Palette className="h-8 w-8" />,
      title: t("industries.art.title"),
      subtitle: "Cuadros, Esculturas",
      description: t("industries.art.description"),
      color: "bg-emerald-500/10 text-emerald-500"
    }
  ];

  const features = [
    {
      icon: <Smartphone className="h-6 w-6" />,
      title: t("features.nfc.title"),
      description: t("features.nfc.description")
    },
    {
      icon: <Lock className="h-6 w-6" />,
      title: t("features.crypto.title"),
      description: t("features.crypto.description")
    },
    {
      icon: <CheckCircle2 className="h-6 w-6" />,
      title: t("features.certification.title"),
      description: t("features.certification.description")
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: t("features.marketplace.title"),
      description: t("features.marketplace.description")
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header initialSession={session} />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary/90 via-primary to-primary/80 text-primary-foreground">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="container mx-auto px-4 py-24 md:py-32 relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="flex justify-center mb-6">
              <div className="h-20 w-20 rounded-full bg-white/10 backdrop-blur flex items-center justify-center">
                <Image
                  src={LOGO_URL}
                  alt="UN.I.C.A. Logo"
                  width={60}
                  height={60}
                  className="h-12 w-12 object-contain brightness-0 invert"
                />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              {t("hero.title")}
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
              {t("hero.subtitle")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" asChild>
                <Link href="/marketplace">
                  {t("hero.cta")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-transparent border-white/30 hover:bg-white/10" asChild>
                <Link href="/certificacion">
                  {t("hero.verifyCta")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Industries Grid */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Soluciones por Industria</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              UN.I.C.A. adapta su tecnología de autenticación para satisfacer las necesidades específicas de cada mercado de alto valor.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {industries.map((industry, index) => (
              <div 
                key={index}
                className="group p-8 rounded-2xl border bg-card hover:shadow-xl transition-all duration-300 flex flex-col items-center text-center"
              >
                <div className={`p-4 rounded-xl mb-6 transition-transform group-hover:scale-110 ${industry.color}`}>
                  {industry.icon}
                </div>
                <h3 className="text-xl font-bold mb-2">{industry.title}</h3>
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-4 block">
                  {industry.subtitle}
                </span>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {industry.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">{t("features.title")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("features.subtitle")}
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="bg-background rounded-xl p-6 shadow-sm border hover:shadow-md transition-shadow"
              >
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="bg-gradient-to-r from-primary to-primary/80 rounded-2xl p-8 md:p-12 text-center text-primary-foreground">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              {t("cta.title")}
            </h2>
            <p className="text-primary-foreground/80 mb-6 max-w-xl mx-auto">
              {t("cta.subtitle")}
            </p>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/certificacion">
                {t("cta.button")}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 mt-auto">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Image
                src={LOGO_URL}
                alt="UN.I.C.A. Logo"
                width={80}
                height={24}
                className="h-6 w-auto"
              />
            </div>
            <div className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} UN.I.C.A. {t("footer.rights")}
            </div>
            <div className="flex gap-4 text-sm">
              <Link href="#" className="text-muted-foreground hover:text-foreground">
                {t("footer.privacy")}
              </Link>
              <Link href="#" className="text-muted-foreground hover:text-foreground">
                {t("footer.terms")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
