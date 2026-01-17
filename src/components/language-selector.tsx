"use client";

import { Button } from "@/components/ui/button";
import { useTranslation, type Language } from "@/hooks/useTranslation";
import { Globe } from "lucide-react";

export function LanguageSelector() {
  const { language, setLanguage } = useTranslation();
  
  return (
    <div className="flex items-center gap-1">
      <Globe className="h-4 w-4 text-muted-foreground mr-1" />
      <Button
        variant={language === 'es' ? 'default' : 'outline'}
        size="sm"
        onClick={() => setLanguage('es')}
        className="h-7 px-2 text-xs"
      >
        ES
      </Button>
      <Button
        variant={language === 'en' ? 'default' : 'outline'}
        size="sm"
        onClick={() => setLanguage('en')}
        className="h-7 px-2 text-xs"
      >
        EN
      </Button>
    </div>
  );
}
