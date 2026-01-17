"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/language-selector";
import { useTranslation } from "@/hooks/useTranslation";
import { authClient, useSession } from "@/lib/auth-client";
import { toast } from "sonner";
import {
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard } from
"lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger } from
"@/components/ui/dropdown-menu";

interface HeaderProps {
  transparent?: boolean;
  initialSession?: any;
}

export function Header({ transparent = false, initialSession }: HeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: sessionData, isPending: sessionPending, refetch } = useSession();
  
  // Use session from prop if available, otherwise from hook
  const session = sessionData || initialSession;
  const isPending = sessionPending && !initialSession;
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(initialSession?.user?.role || null);

  useEffect(() => {
    if (session?.user?.email) {
      fetchUserRole();
    }
  }, [session?.user?.email]);

  const fetchUserRole = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch(`/api/users?search=${encodeURIComponent(session?.user?.email || "")}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const users = await res.json();
      const currentUser = users.find((u: any) => u.email === session?.user?.email?.toLowerCase());
      if (currentUser?.role) {
        setUserRole(currentUser.role);
      }
    } catch (err) {
      console.error("Error fetching user role:", err);
    }
  };

  const getDashboardLink = () => {
    switch (userRole) {
      case "superadmin":return "/admin";
      case "federation":return "/federation";
      case "inspector":return "/inspector";
      case "club":return "/club";
      case "player":return "/player";
      case "fan":
      default:return "/fan";
    }
  };

  const handleSignOut = async () => {
    const token = localStorage.getItem("bearer_token");

    const { error } = await authClient.signOut({
      fetchOptions: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    });

    if (error?.code) {
      toast.error(error.code);
    } else {
      localStorage.removeItem("bearer_token");
      refetch();
      toast.success(t("logoutSuccess"));
      router.push("/");
    }
  };

  const navLinks = [
  { href: "/", label: t("home") },
  { href: "/marketplace", label: t("marketplace") },
  { href: "/certificacion", label: t("certification") }];


  return (
    <header
      className={`w-full border-b ${
      transparent ?
      "bg-transparent absolute top-0 left-0 right-0 z-50 border-transparent" :
      "bg-background/80 backdrop-blur-sm sticky top-0 z-50"}`
      }>

      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/logo-unicattt-1764998301183.png?width=8000&height=8000&resize=contain"
              alt="UN.I.C.A. Logo"
              width={120}
              height={40}
              className={`h-10 w-auto ${transparent ? "brightness-0 invert" : ""}`}
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) =>
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-medium transition-colors hover:text-primary ${
              transparent ? "text-white/90 hover:text-white" : "text-muted-foreground"}`
              }>

                {link.label}
              </Link>
            )}
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <LanguageSelector />
            </div>

            {isPending ?
            <div className="h-9 w-20 bg-muted animate-pulse rounded-md" /> :
            session?.user ?
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline max-w-[100px] truncate">
                      {session.user.name || session.user.email}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href={getDashboardLink()} className="cursor-pointer">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      {t("dashboard")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    {t("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu> :

            <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">{t("signIn")}</Link>
                </Button>
                <Button size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/register">{t("register")}</Link>
                </Button>
              </div>
            }

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>

              {mobileMenuOpen ?
              <X className="h-5 w-5" /> :

              <Menu className="h-5 w-5" />
              }
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen &&
        <div className="md:hidden pt-4 pb-2 border-t mt-4">
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) =>
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">

                  {link.label}
                </Link>
            )}
              <div className="px-3 py-2">
                <LanguageSelector />
              </div>
            </nav>
          </div>
        }
      </div>
    </header>);

}