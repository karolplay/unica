"use client";

import { useState } from "react";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Trash2,
  RefreshCw,
  Server,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface ApiLog {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  status: number;
  duration: number;
  requestBody?: any;
  responseBody?: any;
  error?: string;
  headers?: Record<string, string>;
}

const API_ENDPOINTS = [
  { name: "Auctions - List", method: "GET", path: "/api/auctions" },
  { name: "Auctions - Get by ID", method: "GET", path: "/api/auctions/6" },
  { name: "Jerseys - List", method: "GET", path: "/api/jerseys" },
  { name: "Jerseys - Get by ID", method: "GET", path: "/api/jerseys/11" },
  { name: "Players - List", method: "GET", path: "/api/players" },
  { name: "Players - Get by ID", method: "GET", path: "/api/players/8" },
  { name: "Clubs - List", method: "GET", path: "/api/clubs" },
  { name: "Clubs - Get by ID", method: "GET", path: "/api/clubs/6" },
  { name: "Matches - List", method: "GET", path: "/api/matches" },
  { name: "NFC Tags - List", method: "GET", path: "/api/nfc-tags" },
  { name: "NFC Tags - By UID", method: "GET", path: "/api/nfc-tags/by-uid/044bd0b2252091" },
  { name: "UNICA Validator", method: "POST", path: "/api/unica/validator", body: { uid: "044bd0b2252091", device: "android" } },
  { name: "Bids - List", method: "GET", path: "/api/bids?auctionId=6" },
  { name: "Jersey History", method: "GET", path: "/api/jersey-history?jerseyId=11" },
  { name: "UNICA Hash", method: "GET", path: "/api/unica-hash?jerseyId=11" },
  { name: "Users - List", method: "GET", path: "/api/users" },
  { name: "Session", method: "GET", path: "/api/auth/get-session" },
];

export default function ApiTestPage() {
  const [logs, setLogs] = useState<ApiLog[]>([]);
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [customMethod, setCustomMethod] = useState("GET");
  const [customBody, setCustomBody] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const testEndpoint = async (
    name: string,
    method: string,
    path: string,
    body?: any
  ) => {
    const startTime = Date.now();
    const logId = `${Date.now()}-${Math.random()}`;

    try {
      const token = localStorage.getItem("bearer_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const options: RequestInit = {
        method,
        headers,
      };

      if (body && method !== "GET") {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(path, options);
      const duration = Date.now() - startTime;

      let responseBody;
      const contentType = response.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        responseBody = await response.json();
      } else {
        responseBody = await response.text();
      }

      const log: ApiLog = {
        id: logId,
        timestamp: new Date().toISOString(),
        method,
        endpoint: `${name} - ${path}`,
        status: response.status,
        duration,
        requestBody: body,
        responseBody,
        headers: Object.fromEntries(response.headers.entries()),
      };

      setLogs((prev) => [log, ...prev]);
      return log;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const log: ApiLog = {
        id: logId,
        timestamp: new Date().toISOString(),
        method,
        endpoint: `${name} - ${path}`,
        status: 0,
        duration,
        requestBody: body,
        error: error.message,
      };

      setLogs((prev) => [log, ...prev]);
      return log;
    }
  };

  const testAllEndpoints = async () => {
    setIsTestingAll(true);
    toast.info("Probando todos los endpoints...");

    for (const endpoint of API_ENDPOINTS) {
      await testEndpoint(
        endpoint.name,
        endpoint.method,
        endpoint.path,
        endpoint.body
      );
      // Small delay to avoid overwhelming the server
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    setIsTestingAll(false);
    toast.success("Pruebas completadas");
  };

  const testCustomEndpoint = async () => {
    if (!customEndpoint) {
      toast.error("Ingresa un endpoint");
      return;
    }

    let body = undefined;
    if (customBody.trim()) {
      try {
        body = JSON.parse(customBody);
      } catch (e) {
        toast.error("JSON inválido en el body");
        return;
      }
    }

    await testEndpoint("Custom", customMethod, customEndpoint, body);
    toast.success("Request enviado");
  };

  const clearLogs = () => {
    setLogs([]);
    toast.success("Logs limpiados");
  };

  const getStatusColor = (status: number) => {
    if (status === 0) return "bg-gray-500";
    if (status >= 200 && status < 300) return "bg-green-500";
    if (status >= 400 && status < 500) return "bg-yellow-500";
    if (status >= 500) return "bg-red-500";
    return "bg-blue-500";
  };

  const getStatusIcon = (status: number) => {
    if (status === 0) return <XCircle className="h-4 w-4" />;
    if (status >= 200 && status < 300) return <CheckCircle2 className="h-4 w-4" />;
    if (status >= 400) return <AlertCircle className="h-4 w-4" />;
    return <Server className="h-4 w-4" />;
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copiado al portapapeles");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const successCount = logs.filter((l) => l.status >= 200 && l.status < 300).length;
  const errorCount = logs.filter((l) => l.status >= 400 || l.status === 0).length;
  const avgDuration = logs.length > 0
    ? Math.round(logs.reduce((sum, l) => sum + l.duration, 0) / logs.length)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">🔧 API Testing Dashboard</h1>
          <p className="text-muted-foreground">
            Página temporal para probar y verificar comunicaciones del API
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Server className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{logs.length}</p>
                  <p className="text-xs text-muted-foreground">Total Requests</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{successCount}</p>
                  <p className="text-xs text-muted-foreground">Exitosos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{errorCount}</p>
                  <p className="text-xs text-muted-foreground">Errores</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{avgDuration}ms</p>
                  <p className="text-xs text-muted-foreground">Promedio</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Controls */}
          <div className="space-y-6">
            {/* Quick Test */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Pruebas Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  onClick={testAllEndpoints}
                  disabled={isTestingAll}
                  className="w-full"
                >
                  {isTestingAll ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Probando...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Probar Todos los Endpoints
                    </>
                  )}
                </Button>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {API_ENDPOINTS.map((endpoint, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        testEndpoint(
                          endpoint.name,
                          endpoint.method,
                          endpoint.path,
                          endpoint.body
                        )
                      }
                      className="w-full justify-start text-xs"
                    >
                      <Badge variant="secondary" className="mr-2 text-xs">
                        {endpoint.method}
                      </Badge>
                      <span className="truncate">{endpoint.name}</span>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Custom Request */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Request Personalizado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Método</Label>
                  <select
                    value={customMethod}
                    onChange={(e) => setCustomMethod(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                </div>

                <div>
                  <Label>Endpoint</Label>
                  <Input
                    value={customEndpoint}
                    onChange={(e) => setCustomEndpoint(e.target.value)}
                    placeholder="/api/..."
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Body (JSON)</Label>
                  <Textarea
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    placeholder='{"key": "value"}'
                    rows={4}
                    className="mt-1 font-mono text-xs"
                  />
                </div>

                <Button onClick={testCustomEndpoint} className="w-full">
                  <Send className="mr-2 h-4 w-4" />
                  Enviar Request
                </Button>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="p-4">
                <Button
                  variant="destructive"
                  onClick={clearLogs}
                  className="w-full"
                  disabled={logs.length === 0}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Limpiar Logs
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Logs */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Logs de Comunicación</CardTitle>
              </CardHeader>
              <CardContent>
                {logs.length === 0 ? (
                  <div className="text-center py-12">
                    <Server className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">
                      No hay logs aún. Prueba un endpoint para comenzar.
                    </p>
                  </div>
                ) : (
                  <Accordion type="single" collapsible className="space-y-2">
                    {logs.map((log) => (
                      <AccordionItem
                        key={log.id}
                        value={log.id}
                        className="border rounded-lg px-4"
                      >
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-3 flex-1">
                            <Badge className={getStatusColor(log.status)}>
                              {getStatusIcon(log.status)}
                              <span className="ml-1">{log.status || "ERR"}</span>
                            </Badge>

                            <Badge variant="outline">{log.method}</Badge>

                            <span className="text-sm font-medium truncate flex-1 text-left">
                              {log.endpoint}
                            </span>

                            <span className="text-xs text-muted-foreground">
                              {log.duration}ms
                            </span>

                            <span className="text-xs text-muted-foreground">
                              {new Date(log.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-4 pt-4">
                            {/* Request */}
                            {log.requestBody && (
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <Label className="text-xs font-semibold">
                                    Request Body
                                  </Label>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      copyToClipboard(
                                        JSON.stringify(log.requestBody, null, 2),
                                        `req-${log.id}`
                                      )
                                    }
                                  >
                                    {copiedId === `req-${log.id}` ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </Button>
                                </div>
                                <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
                                  {JSON.stringify(log.requestBody, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Response */}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <Label className="text-xs font-semibold">
                                  Response Body
                                </Label>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    copyToClipboard(
                                      typeof log.responseBody === "string"
                                        ? log.responseBody
                                        : JSON.stringify(log.responseBody, null, 2),
                                      `res-${log.id}`
                                    )
                                  }
                                >
                                  {copiedId === `res-${log.id}` ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </Button>
                              </div>
                              <pre className="bg-muted p-3 rounded text-xs overflow-x-auto max-h-96">
                                {typeof log.responseBody === "string"
                                  ? log.responseBody
                                  : JSON.stringify(log.responseBody, null, 2)}
                              </pre>
                            </div>

                            {/* Error */}
                            {log.error && (
                              <div>
                                <Label className="text-xs font-semibold text-red-500">
                                  Error
                                </Label>
                                <pre className="bg-red-50 dark:bg-red-950 p-3 rounded text-xs text-red-600 dark:text-red-400 mt-2">
                                  {log.error}
                                </pre>
                              </div>
                            )}

                            {/* Headers */}
                            {log.headers && (
                              <div>
                                <Label className="text-xs font-semibold">
                                  Response Headers
                                </Label>
                                <pre className="bg-muted p-3 rounded text-xs overflow-x-auto mt-2 max-h-40">
                                  {JSON.stringify(log.headers, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Metadata */}
                            <div className="flex gap-4 text-xs text-muted-foreground pt-2 border-t">
                              <span>
                                <strong>Timestamp:</strong>{" "}
                                {new Date(log.timestamp).toLocaleString()}
                              </span>
                              <span>
                                <strong>Duration:</strong> {log.duration}ms
                              </span>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 mt-auto bg-background">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          ⚠️ Página temporal de prueba - Eliminar después de configuración
        </div>
      </footer>
    </div>
  );
}
