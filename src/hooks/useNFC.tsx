"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";

interface NFCReadResult {
  uid: string;
  serialNumber: Uint8Array;
  data: string;
  tagType?: "NTAG213" | "NTAG424DNA";
}

interface NFCError {
  name: string;
  message: string;
}

// Web NFC API types
declare global {
  interface Window {
    NDEFReader: typeof NDEFReader;
  }
}

declare class NDEFReader {
  scan(): Promise<void>;
  addEventListener(
    type: "reading" | "readingerror",
    listener: (event: NDEFReadingEvent | Event) => void
  ): void;
  removeEventListener(
    type: "reading" | "readingerror",
    listener: (event: NDEFReadingEvent | Event) => void
  ): void;
}

interface NDEFReadingEvent extends Event {
  message: NDEFMessage;
  serialNumber: string;
}

interface NDEFMessage {
  records: NDEFRecord[];
}

interface NDEFRecord {
  recordType: string;
  mediaType?: string;
  id?: DataView;
  data?: DataView;
  encoding?: string;
  lang?: string;
}

export function useNFC() {
  const [isScanning, setIsScanning] = useState(false);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [lastRead, setLastRead] = useState<NFCReadResult | null>(null);

  // Check if NFC is supported
  const checkSupport = useCallback(() => {
    const supported = typeof window !== "undefined" && "NDEFReader" in window;
    setIsSupported(supported);
    return supported;
  }, []);

  // Convert serial number to UID hex format
  const serialToUid = (serialNumber: string): string => {
    // serialNumber comes as a hex string like "04:eb:b3:02:5a:13:90"
    // or as raw bytes that we need to convert
    if (serialNumber.includes(":")) {
      return serialNumber.toUpperCase();
    }
    
    // Convert to hex format with colons
    const bytes: string[] = [];
    for (let i = 0; i < serialNumber.length; i += 2) {
      bytes.push(serialNumber.substring(i, i + 2).toUpperCase());
    }
    return bytes.join(":");
  };

  // Detect tag type from data or URL
  const detectTagType = (data: string): "NTAG213" | "NTAG424DNA" => {
    // NTAG424 DNA typically has SDM (Secure Dynamic Messaging) URLs
    if (data.includes("?sdm=") || data.includes("&ctr=") || data.includes("&msg=")) {
      return "NTAG424DNA";
    }
    // Default to NTAG213 (basic UID-only)
    return "NTAG213";
  };

  // Scan NFC tag
  const scanNFC = useCallback(async (): Promise<NFCReadResult | null> => {
    console.log("🔍 [useNFC] Starting NFC scan...");

    // Check support
    if (!checkSupport()) {
      console.log("❌ [useNFC] NFC not supported");
      toast.error("NFC not supported on this device");
      return null;
    }

    setIsScanning(true);

    try {
      const ndef = new window.NDEFReader();
      
      console.log("📡 [useNFC] Requesting NFC scan permission...");
      await ndef.scan();
      console.log("✅ [useNFC] NFC scan started, waiting for tag...");

      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          console.log("⏱️ [useNFC] Scan timeout after 30 seconds");
          setIsScanning(false);
          resolve(null);
        }, 30000);

        ndef.addEventListener("reading", (event: Event) => {
          const readingEvent = event as NDEFReadingEvent;
          clearTimeout(timeout);
          console.log("📱 [useNFC] Tag detected!");

          const { message, serialNumber } = readingEvent;

          // Convert serial number to UID format
          const uid = serialToUid(serialNumber);
          console.log("✅ [useNFC] UID converted:", uid);

          // Read NDEF message data
          let data = "";
          if (message?.records) {
            for (const record of message.records) {
              if (record.recordType === "text" && record.data) {
                const decoder = new TextDecoder(record.encoding || "utf-8");
                data += decoder.decode(record.data);
              } else if (record.recordType === "url" && record.data) {
                const decoder = new TextDecoder();
                data = decoder.decode(record.data);
              }
            }
          }

          console.log("📄 [useNFC] NDEF data:", data || "(empty)");

          // Detect tag type
          const tagType = detectTagType(data);
          console.log("🏷️ [useNFC] Tag type:", tagType);

          const result: NFCReadResult = {
            uid,
            serialNumber: new Uint8Array(
              serialNumber.split(":").map((b) => parseInt(b, 16))
            ),
            data,
            tagType,
          };

          setLastRead(result);
          setIsScanning(false);
          resolve(result);
        });

        ndef.addEventListener("readingerror", (event: Event) => {
          clearTimeout(timeout);
          console.error("❌ [useNFC] Read error:", event);
          toast.error("Error reading NFC tag");
          setIsScanning(false);
          resolve(null);
        });
      });
    } catch (error) {
      const nfcError = error as NFCError;
      console.error("❌ [useNFC] Error:", nfcError);

      // Handle specific error types
      if (nfcError.name === "NotAllowedError") {
        toast.error("NFC permission denied");
      } else if (nfcError.name === "NotSupportedError") {
        toast.error("NFC not supported on this device");
      } else if (nfcError.name === "NotReadableError") {
        toast.error("NFC tag not readable");
      } else {
        toast.error("NFC error: " + nfcError.message);
      }

      setIsScanning(false);
      return null;
    }
  }, [checkSupport]);

  // Stop scanning (for UI purposes, actual stop requires page reload)
  const stopScan = useCallback(() => {
    setIsScanning(false);
  }, []);

  return {
    scanNFC,
    stopScan,
    isScanning,
    isSupported,
    lastRead,
    checkSupport,
  };
}
