"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageSelector } from "@/components/language-selector";
import { useTranslation } from "@/hooks/useTranslation";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import { Loader2, Users, Trophy, Building2, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "fan" | "player" | "club" | "federation";

const roles: {id: Role;icon: React.ReactNode;}[] = [
{ id: "fan", icon: <User className="h-5 w-5" /> },
{ id: "player", icon: <Trophy className="h-5 w-5" /> },
{ id: "club", icon: <Users className="h-5 w-5" /> },
{ id: "federation", icon: <Building2 className="h-5 w-5" /> }];


export default function RegisterPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>("fan");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (formData.password.length < 8) {
      toast.error(t("passwordTooShort"));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }

    setIsLoading(true);

    try {
      // Register with better-auth
      const { error } = await authClient.signUp.email({
        email: formData.email,
        name: formData.name,
        password: formData.password
      });

      if (error?.code) {
        if (error.code === "USER_ALREADY_EXISTS") {
          toast.error(t("emailExists"));
        } else {
          toast.error(t("registrationFailed"));
        }
        setIsLoading(false);
        return;
      }

      // Create profile in our users table
      const profileResponse = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email.toLowerCase(),
          password: formData.password, // Will be hashed by API
          role: selectedRole,
          status: "active"
        })
      });

      if (!profileResponse.ok) {
        const profileError = await profileResponse.json();
        if (profileError.code === "DUPLICATE_EMAIL") {



          // Profile already exists, that's fine
        } else {console.error("Profile creation error:", profileError);}}

      toast.success(t("registrationSuccess"));
      router.push("/login?registered=true");
    } catch (err) {
      console.error("Registration error:", err);
      toast.error(t("registrationFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <header className="w-full border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/logo-unicattt-1764998301183.png?width=8000&height=8000&resize=contain"
              alt="UN.I.C.A. Logo"
              width={100}
              height={32}
              className="h-8 w-auto"
            />
          </Link>
          <LanguageSelector />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 py-8">
        <Card className="w-full max-w-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Image
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/logo-unicattt-1764998301183.png?width=8000&height=8000&resize=contain"
                  alt="UN.I.C.A. Logo"
                  width={40}
                  height={40}
                  className="h-8 w-8 object-contain"
                />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">{t("register.title")}</CardTitle>
            <CardDescription>{t("register.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Role Selection */}
              <div className="space-y-3">
                <Label>{t("register.selectRole")}</Label>
                <div className="grid grid-cols-2 gap-3">
                  {roles.map((role) =>
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all",
                      selectedRole === role.id ?
                      "border-primary bg-primary/5" :
                      "border-muted hover:border-muted-foreground/30"
                    )}>

                      <div className={cn(
                      "h-10 w-10 rounded-full flex items-center justify-center",
                      selectedRole === role.id ?
                      "bg-primary text-primary-foreground" :
                      "bg-muted"
                    )}>
                        {role.icon}
                      </div>
                      <span className="font-medium text-sm">{t(`role.${role.id}`)}</span>
                      <span className="text-xs text-muted-foreground text-center">
                        {t(`roleDesc.${role.id}`)}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">{t("name")}</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  autoComplete="name" />

              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="email@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  autoComplete="email" />

              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">{t("password")}</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  autoComplete="off"
                  minLength={8} />

              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  autoComplete="off" />

              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ?
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("creatingAccount")}
                  </> :

                t("createAccount")
                }
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">{t("alreadyHaveAccount")} </span>
              <Link href="/login" className="text-primary hover:underline font-medium">
                {t("signIn")}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t py-4">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} UN.I.C.A. {t("footer.rights")}
        </div>
      </footer>
    </div>);

}