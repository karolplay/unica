import { createCipheriv } from 'crypto';

/**
 * AES-CMAC implementation based on RFC 4493
 */
export class AesCmac {
  private static readonly BLOCK_SIZE = 16;

  private static xor(a: Buffer, b: Buffer): Buffer {
    const res = Buffer.alloc(a.length);
    for (let i = 0; i < a.length; i++) {
      res[i] = a[i] ^ b[i];
    }
    return res;
  }

  private static bitShiftLeft(buffer: Buffer): Buffer {
    const res = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      res[i] = buffer[i] << 1;
      if (i < buffer.length - 1) {
        res[i] |= buffer[i + 1] >>> 7;
      }
    }
    return res;
  }

  private static generateSubkeys(key: Buffer): { k1: Buffer; k2: Buffer } {
    const zero = Buffer.alloc(this.BLOCK_SIZE, 0);
    const cipher = createCipheriv('aes-128-cbc', key, zero);
    cipher.setAutoPadding(false);
    const l = Buffer.concat([cipher.update(zero), cipher.final()]);

    const rb = Buffer.alloc(this.BLOCK_SIZE, 0);
    rb[this.BLOCK_SIZE - 1] = 0x87;

    let k1 = this.bitShiftLeft(l);
    if (l[0] & 0x80) {
      k1 = this.xor(k1, rb);
    }

    let k2 = this.bitShiftLeft(k1);
    if (k1[0] & 0x80) {
      k2 = this.xor(k2, rb);
    }

    return { k1, k2 };
  }

  public static calculate(key: Buffer, message: Buffer): Buffer {
    console.log(`[AesCmac] Calculating for message: ${message.toString('hex')} with key: ${key.toString('hex')}`);
    const { k1, k2 } = this.generateSubkeys(key);
    const n = Math.ceil(message.length / this.BLOCK_SIZE) || 1;
    let lastBlockComplete = message.length > 0 && message.length % this.BLOCK_SIZE === 0;
    
    // Fix for empty message or non-multiple
    if (message.length === 0) lastBlockComplete = false;

    const lastBlock = Buffer.alloc(this.BLOCK_SIZE, 0);
    const start = (n - 1) * this.BLOCK_SIZE;
    
    if (lastBlockComplete) {
      message.copy(lastBlock, 0, start);
      const mLast = this.xor(lastBlock, k1);
      const result = this.aesCbcMac(key, message.subarray(0, start), mLast);
      console.log(`[AesCmac] Result (complete): ${result.toString('hex')}`);
      return result;
    } else {
      message.copy(lastBlock, 0, start);
      lastBlock[message.length % this.BLOCK_SIZE] = 0x80;
      const mLast = this.xor(lastBlock, k2);
      const result = this.aesCbcMac(key, message.subarray(0, start), mLast);
      console.log(`[AesCmac] Result (incomplete/padded): ${result.toString('hex')}`);
      return result;
    }
  }

  private static aesCbcMac(key: Buffer, data: Buffer, lastBlock: Buffer): Buffer {
    let iv = Buffer.alloc(this.BLOCK_SIZE, 0);
    const cipher = createCipheriv('aes-128-cbc', key, iv);
    cipher.setAutoPadding(false);

    let output = iv;
    if (data.length > 0) {
      output = Buffer.concat([cipher.update(data), cipher.final()]);
      iv = output.subarray(output.length - this.BLOCK_SIZE);
    }

    const finalCipher = createCipheriv('aes-128-cbc', key, iv);
    finalCipher.setAutoPadding(false);
    const finalOutput = Buffer.concat([finalCipher.update(lastBlock), finalCipher.final()]);
    return finalOutput.subarray(0, this.BLOCK_SIZE);
  }
}

/**
 * Validates NTAG 424 DNA SUN CMAC using the logic from GoToTags manual
 * @param uid Tag UID (14 hex chars)
 * @param ctr Scan counter (6 hex chars, e.g. "000001")
 * @param cmac CMAC from URL (16 hex chars)
 * @param keyHex AES Key 1 (SDM Key) (32 hex chars)
 * @param url Full URL containing the parameters
 * @returns boolean
 */
export function verifyNtag424Sun(uid: string, ctr: string, cmac: string, keyHex: string, url?: string): boolean {
  console.log(`[SUN-Verify] Starting verification for UID: ${uid}, CTR: ${ctr}, CMAC: ${cmac}`);
  try {
    const kSdm = Buffer.from(keyHex, 'hex');
    const uidBytes = Buffer.from(uid, 'hex');
    
    // 1. Derivar KSes (Session Key)
    // SV2 = 3C C3 00 01 00 80 + UID + CTR(Little Endian)
    const ctrBytes = Buffer.from(ctr, 'hex'); // Assuming Big Endian input "000001"
    const ctrLe = Buffer.alloc(3);
    ctrLe[0] = ctrBytes[2];
    ctrLe[1] = ctrBytes[1];
    ctrLe[2] = ctrBytes[0];
    
    const sv2 = Buffer.concat([
      Buffer.from([0x3C, 0xC3, 0x00, 0x01, 0x00, 0x80]),
      uidBytes,
      ctrLe
    ]);
    console.log(`[SUN-Verify] SV2: ${sv2.toString('hex')}`);
    
    const kSes = AesCmac.calculate(kSdm, sv2);
    console.log(`[SUN-Verify] Derived KSes: ${kSes.toString('hex')}`);
    
    // 2. Construir el mensaje a firmar
    // Según el manual: desde el primer hex del UID hasta '...&cmac='
    let messageToSign: Buffer;
    if (url) {
      const uidIndex = url.indexOf(uid);
      const cmacIndex = url.indexOf('cmac=');
      if (uidIndex !== -1 && cmacIndex !== -1) {
        // Incluye hasta 'cmac='
        const msgStr = url.substring(uidIndex, cmacIndex + 5);
        messageToSign = Buffer.from(msgStr, 'ascii');
        console.log(`[SUN-Verify] Message to sign (from URL): "${msgStr}" (${messageToSign.toString('hex')})`);
      } else {
        // Fallback si no se encuentra en el URL
        const msgStr = `${uid}&ctr=${ctr}&cmac=`;
        messageToSign = Buffer.from(msgStr, 'ascii');
        console.log(`[SUN-Verify] Message to sign (fallback URL): "${msgStr}" (${messageToSign.toString('hex')})`);
      }
    } else {
      const msgStr = `${uid}&ctr=${ctr}&cmac=`;
      messageToSign = Buffer.from(msgStr, 'ascii');
      console.log(`[SUN-Verify] Message to sign (no URL): "${msgStr}" (${messageToSign.toString('hex')})`);
    }
    
    // 3. Calcular CMAC
    const fullCmac = AesCmac.calculate(kSes, messageToSign);
    console.log(`[SUN-Verify] Full calculated CMAC: ${fullCmac.toString('hex')}`);
    
    // 4. Truncamiento estándar (Primeros 8 bytes del CMAC)
    const truncatedCmac = fullCmac.subarray(0, 8);
    console.log(`[SUN-Verify] Truncated calculated CMAC: ${truncatedCmac.toString('hex')}`);
    
    const receivedCmac = Buffer.from(cmac, 'hex');
    console.log(`[SUN-Verify] Received CMAC: ${receivedCmac.toString('hex')}`);
    
    const isValid = truncatedCmac.equals(receivedCmac);
    console.log(`[SUN-Verify] Final result: ${isValid ? 'VALID' : 'INVALID'}`);
    
    return isValid;
  } catch (e) {
    console.error('Error verifying NTAG 424 SUN:', e);
    return false;
  }
}
