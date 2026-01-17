"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Language = "es" | "en";

interface Translations {
  [key: string]: {
    es: string;
    en: string;
  };
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("es");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // Load language from localStorage on mount
    const savedLanguage = localStorage.getItem("unica_language") as Language | null;
    if (savedLanguage && (savedLanguage === "es" || savedLanguage === "en")) {
      setLanguageState(savedLanguage);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (isClient) {
      localStorage.setItem("unica_language", lang);
    }
  };

  const t = (key: string): string => {
    const translation = translations[key];
    return translation ? translation[language] || translation["es"] || key : key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return context;
}

const translations: Translations = {
  // Auth
  signIn: {
    es: "Iniciar Sesión",
    en: "Sign In",
  },
  signUp: {
    es: "Registrarse",
    en: "Sign Up",
  },
  register: {
    es: "Registrarse",
    en: "Register",
  },
  createAccount: {
    es: "Crear Cuenta",
    en: "Create Account",
  },
  email: {
    es: "Email",
    en: "Email",
  },
  password: {
    es: "Contraseña",
    en: "Password",
  },
  confirmPassword: {
    es: "Confirmar Contraseña",
    en: "Confirm Password",
  },
  name: {
    es: "Nombre / Organización",
    en: "Name / Organization",
  },
  role: {
    es: "Rol",
    en: "Role",
  },
  rememberMe: {
    es: "Recordarme",
    en: "Remember me",
  },
  alreadyHaveAccount: {
    es: "¿Ya tienes una cuenta?",
    en: "Already have an account?",
  },
  dontHaveAccount: {
    es: "¿No tienes una cuenta?",
    en: "Don't have an account?",
  },
  loggingIn: {
    es: "Iniciando sesión...",
    en: "Signing in...",
  },
  creatingAccount: {
    es: "Creando cuenta...",
    en: "Creating account...",
  },
  logout: {
    es: "Cerrar Sesión",
    en: "Sign Out",
  },
  
  // Validation errors
  invalidCredentials: {
    es: "Credenciales inválidas. Asegúrate de haber registrado una cuenta.",
    en: "Invalid credentials. Make sure you have registered an account.",
  },
  passwordMismatch: {
    es: "Las contraseñas no coinciden",
    en: "Passwords do not match",
  },
  passwordTooShort: {
    es: "La contraseña debe tener al menos 8 caracteres",
    en: "Password must be at least 8 characters",
  },
  emailExists: {
    es: "Este email ya está registrado",
    en: "This email is already registered",
  },
  registrationFailed: {
    es: "Error al crear la cuenta",
    en: "Failed to create account",
  },
  profileError: {
    es: "Error al crear el perfil de usuario",
    en: "Error creating user profile",
  },
  
  // Success messages
  registrationSuccess: {
    es: "¡Cuenta creada exitosamente!",
    en: "Account created successfully!",
  },
  loginSuccess: {
    es: "¡Inicio de sesión exitoso!",
    en: "Login successful!",
  },
  logoutSuccess: {
    es: "Sesión cerrada exitosamente",
    en: "Logged out successfully",
  },
  
  // Roles
  "role.superadmin": {
    es: "Super Admin",
    en: "Super Admin",
  },
  "role.federation": {
    es: "Certificador",
    en: "Certifier",
  },
  "role.inspector": {
    es: "Inspector",
    en: "Inspector",
  },
  "role.club": {
    es: "Organización",
    en: "Organization",
  },
  "role.player": {
    es: "Entidad",
    en: "Entity",
  },
  "role.fan": {
    es: "Coleccionista",
    en: "Collector",
  },
  
  // Role descriptions
  "roleDesc.fan": {
    es: "Compra y colecciona activos auténticos certificados",
    en: "Buy and collect authentic certified assets",
  },
  "roleDesc.player": {
    es: "Gestiona tus activos y certificaciones vinculadas",
    en: "Manage your assets and linked certifications",
  },
  "roleDesc.club": {
    es: "Administra entidades y activos de la organización",
    en: "Manage organization entities and assets",
  },
  "roleDesc.federation": {
    es: "Supervisa organizaciones y certificaciones",
    en: "Oversee organizations and certifications",
  },
  "roleDesc.superadmin": {
    es: "Visualiza estadísticas e invita inspectores",
    en: "Visualize statistics and invite inspectors",
  },
  
  // Register Page
  "register.title": {
    es: "Crear Cuenta en UN.I.C.A.",
    en: "Create UN.I.C.A. Account",
  },
  "register.subtitle": {
    es: "Únete a la plataforma global de autenticación",
    en: "Join the global authentication platform",
  },
  "register.selectRole": {
    es: "Selecciona tu perfil",
    en: "Select your profile",
  },
  
  // Login Page
  "login.title": {
    es: "Bienvenido a UN.I.C.A.",
    en: "Welcome to UN.I.C.A.",
  },
  "login.subtitle": {
    es: "Inicia sesión para acceder a tu cuenta",
    en: "Sign in to access your account",
  },
  "login.welcomeBack": {
    es: "Gestión de Activos Digitales",
    en: "Digital Asset Management",
  },
  
  // Dashboard
  dashboard: {
    es: "Panel de Control",
    en: "Dashboard",
  },
  
  // Navigation
  home: {
    es: "Inicio",
    en: "Home",
  },
  marketplace: {
    es: "Marketplace",
    en: "Marketplace",
  },
  certification: {
    es: "Certificación",
    en: "Certification",
  },
  about: {
    es: "Acerca de",
    en: "About",
  },
  
  // Marketplace
  "marketplace.title": {
    es: "Marketplace de Activos",
    en: "Asset Marketplace",
  },
  "marketplace.subtitle": {
    es: "Colecciona objetos auténticos y certificados de alto valor",
    en: "Collect authentic and certified high-value objects",
  },
  "marketplace.createAuction": {
    es: "Crear Subasta",
    en: "Create Auction",
  },
  "marketplace.activeAuctions": {
    es: "Subastas Activas",
    en: "Active Auctions",
  },
  "marketplace.endingToday": {
    es: "Finalizan Hoy",
    en: "Ending Today",
  },
  "marketplace.totalJerseys": {
    es: "Activos Totales",
    en: "Total Assets",
  },
  "marketplace.search": {
    es: "Buscar por nombre, organización, IVI...",
    en: "Search by name, organization, IVI...",
  },
  "marketplace.active": {
    es: "Activas",
    en: "Active",
  },
  "marketplace.endingSoon": {
    es: "Terminan Pronto",
    en: "Ending Soon",
  },
  "marketplace.all": {
    es: "Todas",
    en: "All",
  },
  "marketplace.loadingMarketplace": {
    es: "Cargando marketplace...",
    en: "Loading marketplace...",
  },
  "marketplace.noAuctions": {
    es: "No se encontraron subastas",
    en: "No auctions found",
  },
  "marketplace.verified": {
    es: "Verificada",
    en: "Verified",
  },
  "marketplace.legendEdition": {
    es: "Edición Leyenda",
    en: "Legend Edition",
  },
  "marketplace.matchWorn": {
    es: "Certificado Auténtico",
    en: "Certified Authentic",
  },
  "marketplace.currentBid": {
    es: "Oferta Actual",
    en: "Current Bid",
  },
  "marketplace.bid": {
    es: "oferta",
    en: "bid",
  },
  "marketplace.bids": {
    es: "ofertas",
    en: "bids",
  },
  "marketplace.buyNow": {
    es: "Comprar Ahora",
    en: "Buy Now",
  },
  "marketplace.viewDetails": {
    es: "Ver Detalles",
    en: "View Details",
  },
  "marketplace.remaining": {
    es: "restante",
    en: "remaining",
  },
  "marketplace.auctionEnded": {
    es: "Subasta Finalizada",
    en: "Auction Ended",
  },
  "marketplace.placeBid": {
    es: "Realizar Oferta",
    en: "Place Bid",
  },
  "marketplace.minimumBid": {
    es: "Oferta Mínima",
    en: "Minimum Bid",
  },
  "marketplace.bidHistory": {
    es: "Historial de Ofertas",
    en: "Bid History",
  },
  "marketplace.noBids": {
    es: "No hay ofertas aún",
    en: "No bids yet",
  },
  "marketplace.startingPrice": {
    es: "Precio Inicial",
    en: "Starting Price",
  },
  "marketplace.auctionEnds": {
    es: "Subasta Termina",
    en: "Auction Ends",
  },
  "marketplace.addMedia": {
    es: "Agregar Fotos/Videos",
    en: "Add Photos/Videos",
  },
  
  // Certification
  "certification.title": {
    es: "Verificación de Autenticidad",
    en: "Authenticity Verification",
  },
  "certification.downloadApp": {
    es: "Descarga la app Validate UNICA para verificar la autenticidad de activos en tiempo real",
    en: "Download the Validate UNICA app to verify asset authenticity in real-time",
  },
  "certification.comingSoon": {
    es: "Próximamente disponible en las tiendas de aplicaciones",
    en: "Coming soon to app stores",
  },
  "certification.subtitle": {
    es: "Verifica la autenticidad de tu activo UN.I.C.A.",
    en: "Verify the authenticity of your UN.I.C.A. asset",
  },
  "certification.scanNfc": {
    es: "Escanear Chip NFC",
    en: "Scan NFC Chip",
  },
  "certification.scanNfcDesc": {
    es: "Acerca tu dispositivo al chip NFC del activo",
    en: "Bring your device close to the asset's NFC chip",
  },
  "certification.enterIvi": {
    es: "Ingresar Código IVI",
    en: "Enter IVI Code",
  },
  "certification.enterIviDesc": {
    es: "Ingresa el código IVI único impreso o grabado en tu pieza",
    en: "Enter the unique IVI code printed or engraved on your piece",
  },
  "certification.iviCode": {
    es: "Código IVI",
    en: "IVI Code",
  },
  "certification.iviPlaceholder": {
    es: "Ej: 1771AR23",
    en: "E.g.: 1771AR23",
  },
  "certification.verify": {
    es: "Verificar",
    en: "Verify",
  },
  "certification.verifying": {
    es: "Verificando...",
    en: "Verifying...",
  },
  "certification.authentic": {
    es: "¡Activo Auténtico!",
    en: "Authentic Asset!",
  },
  "certification.notFound": {
    es: "Activo no encontrado",
    en: "Asset not found",
  },
  "certification.invalid": {
    es: "Código inválido",
    en: "Invalid code",
  },
  "certification.nfcNotSupported": {
    es: "NFC no soportado en este dispositivo",
    en: "NFC not supported on this device",
  },
  "certification.nfcScanning": {
    es: "Escaneando NFC...",
    en: "Scanning NFC...",
  },
  "certification.nfcDetected": {
    es: "Chip NFC detectado",
    en: "NFC chip detected",
  },
  "certification.enterVerificationNumber": {
    es: "Ingresa el número de verificación",
    en: "Enter the verification number",
  },
  "certification.verificationNumber": {
    es: "Número de verificación",
    en: "Verification number",
  },
  "certification.step1": {
    es: "Paso 1: Escanear NFC",
    en: "Step 1: Scan NFC",
  },
  "certification.step2": {
    es: "Paso 2: Verificar Número",
    en: "Step 2: Verify Number",
  },
  
  // Jersey details
  "jersey.details": {
    es: "Detalles del Activo",
    en: "Asset Details",
  },
  "jersey.player": {
    es: "Entidad/Autor",
    en: "Entity/Creator",
  },
  "jersey.club": {
    es: "Organización",
    en: "Organization",
  },
  "jersey.number": {
    es: "Serie/Número",
    en: "Series/Number",
  },
  "jersey.type": {
    es: "Categoría",
    en: "Category",
  },
  "jersey.size": {
    es: "Dimensiones/Talla",
    en: "Dimensions/Size",
  },
  "jersey.match": {
    es: "Evento",
    en: "Event",
  },
  "jersey.competition": {
    es: "Contexto",
    en: "Context",
  },
  "jersey.date": {
    es: "Fecha",
    en: "Date",
  },
  "jersey.venue": {
    es: "Ubicación",
    en: "Location",
  },
  "jersey.ivi": {
    es: "IVI",
    en: "IVI",
  },
  "jersey.uid": {
    es: "UID",
    en: "UID",
  },
  "jersey.hash": {
    es: "Hash SHA-256",
    en: "SHA-256 Hash",
  },
  "jersey.viewCertification": {
    es: "Ver detalles completos de certificación",
    en: "View full certification details",
  },
  "jersey.certificationHistory": {
    es: "Historial de Certificación",
    en: "Certification History",
  },
  "jersey.preMatch": {
    es: "Certificación Inicial",
    en: "Initial Certification",
  },
  "jersey.postMatch": {
    es: "Validación Final",
    en: "Final Validation",
  },
  "jersey.minutesPlayed": {
    es: "Uso/Estado",
    en: "Usage/Condition",
  },
  
  // Status
  "status.inventory": {
    es: "En Inventario",
    en: "In Inventory",
  },
  "status.assigned": {
    es: "Asignado",
    en: "Assigned",
  },
  "status.preCertified": {
    es: "Pre-Certificado",
    en: "Pre-Certified",
  },
  "status.verified": {
    es: "Verificado",
    en: "Verified",
  },
  "status.forSale": {
    es: "En Venta",
    en: "For Sale",
  },
  "status.active": {
    es: "Activo",
    en: "Active",
  },
  "status.inactive": {
    es: "Inactivo",
    en: "Inactive",
  },
  "status.pending": {
    es: "Pendiente",
    en: "Pending",
  },
  "status.completed": {
    es: "Completado",
    en: "Completed",
  },
  "status.cancelled": {
    es: "Cancelado",
    en: "Cancelled",
  },
  
  // Jersey types
  "jerseyType.home": {
    es: "Principal",
    en: "Primary",
  },
  "jerseyType.away": {
    es: "Alternativo",
    en: "Alternative",
  },
  "jerseyType.legendEdition": {
    es: "Edición Leyenda",
    en: "Legend Edition",
  },
  "jerseyType.matchWorn": {
    es: "Certificado Auténtico",
    en: "Certified Authentic",
  },
  
  // Inspector pages
  "inspector.preMatch": {
    es: "Certificación Inicial",
    en: "Initial Certification",
  },
  "inspector.postMatch": {
    es: "Validación Final",
    en: "Final Validation",
  },
  "inspector.selectMatch": {
    es: "Seleccionar Evento",
    en: "Select Event",
  },
  "inspector.selectJersey": {
    es: "Seleccionar Activo",
    en: "Select Asset",
  },
  "inspector.scanAndVerify": {
    es: "Escanear y Verificar",
    en: "Scan and Verify",
  },
  "inspector.generateHash": {
    es: "Generar Hash UN.I.C.A.",
    en: "Generate UN.I.C.A. Hash",
  },
  "inspector.certify": {
    es: "Certificar",
    en: "Certify",
  },
  "inspector.certifying": {
    es: "Certificando...",
    en: "Certifying...",
  },
  "inspector.certificationComplete": {
    es: "Certificación Completada",
    en: "Certification Complete",
  },
  "inspector.evidence": {
    es: "Evidencia Documental",
    en: "Documentary Evidence",
  },
  "inspector.notes": {
    es: "Notas",
    en: "Notes",
  },
  
  // Common
  loading: {
    es: "Cargando...",
    en: "Loading...",
  },
  error: {
    es: "Error",
    en: "Error",
  },
  success: {
    es: "Éxito",
    en: "Success",
  },
  save: {
    es: "Guardar",
    en: "Save",
  },
  cancel: {
    es: "Cancelar",
    en: "Cancel",
  },
  delete: {
    es: "Eliminar",
    en: "Delete",
  },
  edit: {
    es: "Editar",
    en: "Edit",
  },
  view: {
    es: "Ver",
    en: "View",
  },
  back: {
    es: "Volver",
    en: "Back",
  },
  next: {
    es: "Siguiente",
    en: "Next",
  },
  previous: {
    es: "Anterior",
    en: "Previous",
  },
  submit: {
    es: "Enviar",
    en: "Submit",
  },
  search: {
    es: "Buscar",
    en: "Search",
  },
  filter: {
    es: "Filtrar",
    en: "Filter",
  },
  sort: {
    es: "Ordenar",
    en: "Sort",
  },
  noResults: {
    es: "Sin resultados",
    en: "No results",
  },
  required: {
    es: "Requerido",
    en: "Required",
  },
  optional: {
    es: "Opcional",
    en: "Optional",
  },
  
  // Footer
  "footer.rights": {
    es: "Todos los derechos reservados",
    en: "All rights reserved",
  },
  "footer.privacy": {
    es: "Privacidad",
    en: "Privacy",
  },
  "footer.terms": {
    es: "Términos",
    en: "Terms",
  },
  
  // Hero
    "hero.title": {
      es: "Infraestructura de Autenticación Universal UN.I.C.A.",
      en: "UN.I.C.A. Universal Authentication Infrastructure",
    },
    "hero.subtitle": {
      es: "Certificamos la autenticidad de activos físicos de alto valor en deportes, música, lujo y arte mediante tecnología NFC y registros criptográficos inmutables.",
      en: "We certify the authenticity of high-value physical assets in sports, music, luxury, and art through NFC technology and immutable cryptographic records.",
    },
  "hero.cta": {
    es: "Explorar Marketplace",
    en: "Explore Marketplace",
  },
  "hero.verifyCta": {
    es: "Verificar Activo",
    en: "Verify Asset",
  },
  
  // Features Section
  "features.title": {
    es: "La Solución Global de Autenticidad",
    en: "Global Authenticity Solution",
  },
  "features.subtitle": {
    es: "La tecnología de Identificación Universal y Autenticación Criptográfica garantiza que cada activo físico de alto valor sea verificado y rastreable.",
    en: "Universal Identification & Cryptographic Authentication technology ensures every high-value physical asset is verified and traceable.",
  },
  "features.nfc.title": {
    es: "Autenticación NFC",
    en: "NFC Authentication",
  },
  "features.nfc.description": {
    es: "Verifica activos con chips NFC de alta seguridad usando tu smartphone",
    en: "Verify assets with high-security NFC chips using your smartphone",
  },
  "features.crypto.title": {
    es: "Seguridad Criptográfica",
    en: "Cryptographic Security",
  },
  "features.crypto.description": {
    es: "La verificación hash SHA-256 garantiza registros inmutables a prueba de manipulación",
    en: "SHA-256 hash verification ensures immutable, tamper-proof records",
  },
  "features.certification.title": {
    es: "Certificación Multidisciplinaria",
    en: "Multidisciplinary Certification",
  },
  "features.certification.description": {
    es: "Expertos e inspectores autorizados certifican el origen y estado de cada pieza",
    en: "Licensed experts and inspectors certify the origin and status of each piece",
  },
  "features.marketplace.title": {
    es: "Ecosistema de Valor",
    en: "Value Ecosystem",
  },
  "features.marketplace.description": {
    es: "Compra y vende activos autenticados con total confianza y transparencia",
    en: "Buy and sell authenticated assets with total confidence and transparency",
  },
  
  // CTA Section
  "cta.title": {
    es: "¿Listo para proteger tu activo?",
    en: "Ready to protect your asset?",
  },
  "cta.subtitle": {
    es: "Escanea el chip NFC o ingresa el código IVI para verificar la autenticidad e historia de tu pieza al instante.",
    en: "Scan the NFC chip or enter the IVI code to verify authenticity and history instantly.",
  },
  "cta.button": {
    es: "Comenzar Verificación",
    en: "Start Verification",
  },
  
  // Dashboard pages
  "dashboard.activePlayers": {
    es: "Entidades Activas",
    en: "Active Entities",
  },
  "dashboard.certifiedJerseys": {
    es: "Activos Certificados",
    en: "Certified Assets",
  },
  "dashboard.inInventory": {
    es: "En Inventario",
    en: "In Inventory",
  },
  "dashboard.totalJerseys": {
    es: "Activos Totales",
    en: "Total Assets",
  },
  "dashboard.activeClubs": {
    es: "Organizaciones Activas",
    en: "Active Organizations",
  },
  "dashboard.activeInspectors": {
    es: "Inspectores Activos",
    en: "Active Inspectors",
  },
  "dashboard.matchesThisMonth": {
    es: "Eventos Este Mes",
    en: "Events This Month",
  },
  "dashboard.certifications": {
    es: "Certificaciones",
    en: "Certifications",
  },
  "dashboard.clubs": {
    es: "Organizaciones",
    en: "Organizations",
  },
  "dashboard.inspectors": {
    es: "Inspectores",
    en: "Inspectors",
  },
  "dashboard.manageClubs": {
    es: "Gestionar organizaciones certificadas",
    en: "Manage certified organizations",
  },
  "dashboard.manageInspectors": {
    es: "Gestionar inspectores certificados",
    en: "Manage certified inspectors",
  },
  "dashboard.addClub": {
    es: "Agregar Organización",
    en: "Add Organization",
  },
  "dashboard.inviteInspector": {
    es: "Invitar Inspector",
    en: "Invite Inspector",
  },
  "dashboard.noClubsYet": {
    es: "Aún no hay organizaciones registradas",
    en: "No organizations registered yet",
  },
  "dashboard.noInspectorsYet": {
    es: "Aún no hay inspectores registrados",
    en: "No inspectors registered yet",
  },
  "dashboard.quickActions": {
    es: "Acciones Rápidas",
    en: "Quick Actions",
  },
  "dashboard.scheduleMatch": {
    es: "Programar Evento",
    en: "Schedule Event",
  },
  "dashboard.viewMarketplace": {
    es: "Ver Marketplace",
    en: "View Marketplace",
  },
  "dashboard.players": {
    es: "Entidades",
    en: "Entities",
  },
  "dashboard.jerseys": {
    es: "Activos",
    en: "Assets",
  },
  "dashboard.managePlayers": {
    es: "Gestionar entidades vinculadas",
    en: "Manage linked entities",
  },
  "dashboard.manageInventory": {
    es: "Gestionar inventario de activos",
    en: "Manage asset inventory",
  },
  "dashboard.addPlayer": {
    es: "Agregar Entidad",
    en: "Add Entity",
  },
  "dashboard.registerJersey": {
    es: "Registrar Activo",
    en: "Register Asset",
  },
  "dashboard.noPlayersYet": {
    es: "Aún no hay entidades registradas",
    en: "No entities registered yet",
  },
  "dashboard.noJerseysYet": {
    es: "Aún no hay activos registrados",
    en: "No assets registered yet",
  },
  "dashboard.viewMatches": {
    es: "Ver Eventos",
    en: "View Events",
  },
  "dashboard.verifyJersey": {
    es: "Verificar Activo",
    en: "Verify Asset",
  },
  "dashboard.myJerseys": {
    es: "Mis Activos",
    en: "My Assets",
  },
  "dashboard.certificationHistory": {
    es: "Historial de Certificaciones",
    en: "Certification History",
  },
  "dashboard.jerseysAssigned": {
    es: "Activos asignados a ti",
    en: "Assets assigned to you",
  },
  "dashboard.recentCertifications": {
    es: "Certificaciones recientes",
    en: "Recent certifications",
  },
  "dashboard.noJerseysAssigned": {
    es: "Aún no hay activos asignados",
    en: "No assets assigned yet",
  },
  "dashboard.noCertifications": {
    es: "Aún no hay certificaciones",
    en: "No certifications yet",
  },
  "dashboard.certified": {
    es: "Certificados",
    en: "Certified",
  },
  "dashboard.matchesPlayed": {
    es: "Eventos Participados",
    en: "Events Participated",
  },
  "dashboard.minutesPlayed": {
    es: "Uso/Estado",
    en: "Usage/Condition",
  },
  "dashboard.manageClubPlayers": {
    es: "Administra entidades y activos de la organización",
    en: "Manage organization entities, assets, and inventory",
  },
  "dashboard.viewCertifications": {
    es: "Ver tus activos e historial de certificaciones",
    en: "View your assets and certification history",
  },
  
  // Fan specific
  "fan.subtitle": {
    es: "Gestiona tus ofertas y colección desde tu panel",
    en: "Manage your bids and collection from your dashboard",
  },
  "fan.activeBids": {
    es: "Ofertas Activas",
    en: "Active Bids",
  },
  "fan.auctionsWon": {
    es: "Adquisiciones",
    en: "Acquisitions",
  },
  "fan.mySales": {
    es: "Mis Ventas",
    en: "My Sales",
  },
  "fan.totalBids": {
    es: "Ofertas Totales",
    en: "Total Bids",
  },
  "fan.yourActiveBids": {
    es: "Tus Ofertas Activas",
    en: "Your Active Bids",
  },
  "fan.biddingOn": {
    es: "Subastas en las que estás ofertando",
    en: "Auctions you are currently bidding on",
  },
  "fan.noActiveBids": {
    es: "No has hecho ninguna oferta todavía",
    en: "You haven't placed any bids yet",
  },
  "fan.browseMarketplace": {
    es: "Explorar Marketplace",
    en: "Browse Marketplace",
  },
  "fan.quickActions": {
    es: "Acciones Rápidas",
    en: "Quick Actions",
  },
  "fan.commonTasks": {
    es: "Tareas comunes y navegación",
    en: "Common tasks and navigation",
  },
  "fan.uploadJersey": {
    es: "Registrar mi Activo",
    en: "Register my Asset",
  },
  "fan.verifyJersey": {
    es: "Verificar un Activo",
    en: "Verify an Asset",
  },
  "fan.recentActivity": {
    es: "Actividad Reciente",
    en: "Recent Activity",
  },
  "fan.latestActions": {
    es: "Tus últimas acciones en la plataforma",
    en: "Your latest actions on the platform",
  },
  "fan.noActivity": {
    es: "Sin actividad reciente",
    en: "No recent activity",
  },
  "fan.placedBid": {
    es: "Oferta realizada en Subasta",
    en: "Placed bid on Auction",
  },
  "fan.salesDescription": {
    es: "Activos que estás vendiendo",
    en: "Assets you are selling",
  },
  "fan.noSalesYet": {
    es: "No has publicado ningún activo",
    en: "You haven't listed any assets yet",
  },
  "fan.viewAuction": {
    es: "Ver Subasta",
    en: "View Auction",
  },
  "fan.addMedia": {
    es: "Agregar Medios",
    en: "Add Media",
  },
  "fan.photos": {
    es: "fotos",
    en: "photos",
  },
  "fan.videos": {
    es: "videos",
    en: "videos",
  },
  "fan.auctionNotFound": {
    es: "Subasta no encontrada",
    en: "Auction not found",
  },
  
  // Create Auction
  "createAuction.title": {
    es: "Crear Nueva Subasta",
    en: "Create New Auction",
  },
  "createAuction.subtitle": {
    es: "Publica tu activo con certificación digital",
    en: "List your asset with digital certification",
  },
  "createAuction.jerseyDetails": {
    es: "Detalles del Activo",
    en: "Asset Details",
  },
  "createAuction.club": {
    es: "Organización",
    en: "Organization",
  },
  "createAuction.selectClub": {
    es: "Selecciona la organización de origen",
    en: "Select the issuing organization",
  },
  "createAuction.player": {
    es: "Entidad/Persona (Opcional)",
    en: "Entity/Person (Optional)",
  },
  "createAuction.selectPlayer": {
    es: "Selecciona la entidad vinculada",
    en: "Select the linked entity",
  },
  "createAuction.noPlayer": {
    es: "Sin entidad asignada",
    en: "No entity assigned",
  },
  "createAuction.ivi": {
    es: "Código IVI",
    en: "IVI Code",
  },
  "createAuction.iviPlaceholder": {
    es: "Ej: IVI-2024-001",
    en: "E.g.: IVI-2024-001",
  },
  "createAuction.jerseyNumber": {
    es: "Número de Serie/Referencia",
    en: "Series/Reference Number",
  },
  "createAuction.jerseyNumberPlaceholder": {
    es: "Ej: 001",
    en: "E.g.: 001",
  },
  "createAuction.jerseyType": {
    es: "Tipo de Activo",
    en: "Asset Type",
  },
  "createAuction.size": {
    es: "Dimensiones/Talla",
    en: "Dimensions/Size",
  },
  "createAuction.photosVideos": {
    es: "Documentación Visual",
    en: "Visual Documentation",
  },
  "createAuction.mediaDescription": {
    es: "Sube imágenes y videos que demuestren el estado del activo.",
    en: "Upload images and videos showing the asset's condition.",
  },
  "createAuction.auctionDetails": {
    es: "Configuración de Subasta",
    en: "Auction Settings",
  },
  "createAuction.startingPrice": {
    es: "Precio Inicial",
    en: "Starting Price",
  },
  "createAuction.startingPricePlaceholder": {
    es: "Ej: 100.00",
    en: "E.g.: 100.00",
  },
  "createAuction.buyNowPrice": {
    es: "Precio Compra Inmediata",
    en: "Buy Now Price",
  },
  "createAuction.buyNowPricePlaceholder": {
    es: "Ej: 500.00",
    en: "E.g.: 500.00",
  },
  "createAuction.duration": {
    es: "Duración",
    en: "Duration",
  },
  "createAuction.1day": {
    es: "1 día",
    en: "1 day",
  },
  "createAuction.3days": {
    es: "3 días",
    en: "3 days",
  },
  "createAuction.7days": {
    es: "7 días",
    en: "7 days",
  },
  "createAuction.14days": {
    es: "14 días",
    en: "14 days",
  },
  "createAuction.30days": {
    es: "30 días",
    en: "30 days",
  },
  "createAuction.create": {
    es: "Lanzar Subasta",
    en: "Launch Auction",
  },
  "createAuction.creating": {
    es: "Publicando...",
    en: "Publishing...",
  },
  "createAuction.cancel": {
    es: "Cancelar",
    en: "Cancel",
  },
  "createAuction.success": {
    es: "¡Subasta publicada con éxito!",
    en: "Auction published successfully!",
  },
  "createAuction.error": {
    es: "Error al publicar la subasta",
    en: "Error publishing auction",
  },
  "createAuction.selectClubError": {
    es: "Por favor selecciona una organización",
    en: "Please select an organization",
  },
  "createAuction.iviRequired": {
    es: "El código IVI es obligatorio",
    en: "IVI code is required",
  },
  "createAuction.invalidJerseyNumber": {
    es: "Formato de serie inválido",
    en: "Invalid series format",
  },
  "createAuction.invalidStartingPrice": {
    es: "Precio inicial no válido",
    en: "Invalid starting price",
  },
  "createAuction.photoRequired": {
    es: "Debes subir al menos una imagen",
    en: "At least one photo is required",
  },
  "createAuction.errorLoadingData": {
    es: "Error al cargar los datos",
    en: "Error loading data",
  },
  "createAuction.userNotFound": {
    es: "Usuario no identificado",
    en: "User not found",
  },
  "createAuction.errorCreatingJersey": {
    es: "Error al registrar el activo",
    en: "Error registering asset",
  },
    "createAuction.errorCreatingAuction": {
      es: "Error al crear la subasta",
      en: "Error creating auction",
    },
    // Industries
    "industries.sports.title": {
      es: "Deportes",
      en: "Sports",
    },
    "industries.sports.description": {
      es: "Autenticación de equipamiento y memorabilia deportiva de alto valor.",
      en: "Authentication of high-value sports equipment and memorabilia.",
    },
    "industries.music.title": {
      es: "Música",
      en: "Music",
    },
    "industries.music.description": {
      es: "Certificación de instrumentos y ediciones limitadas para coleccionistas.",
      en: "Certification of instruments and limited editions for collectors.",
    },
    "industries.luxury.title": {
      es: "Lujo",
      en: "Luxury",
    },
    "industries.luxury.description": {
      es: "Protección contra falsificaciones en alta relojería y moda premium.",
      en: "Protection against counterfeiting in high-end watches and premium fashion.",
    },
    "industries.art.title": {
      es: "Arte",
      en: "Art",
    },
    "industries.art.description": {
      es: "Identidad digital inmutable para obras de arte y coleccionables.",
      en: "Immutable digital identity for artworks and collectibles.",
    },
  };