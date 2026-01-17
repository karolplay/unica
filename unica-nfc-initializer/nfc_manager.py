from smartcard.System import readers
from smartcard.util import toHexString, toBytes
from smartcard.Exceptions import NoCardException
from smartcard.CardConnection import CardConnection
import time
import hashlib
import os
import logging

logger = logging.getLogger(__name__)

try:
    from Crypto.Cipher import AES
    HAS_CRYPTO = True
except ImportError:
    HAS_CRYPTO = False
    logger.error("PyCryptodome not found. NFC encryption features will be disabled.")

class NFCManager:
    def __init__(self):
        self.reader = None
        self.connection = None
        self.last_uid = None
        self.last_tag_type = None

    def find_reader(self):
        r = readers()
        if len(r) > 0:
            self.reader = r[0]
            return True, str(self.reader)
        return False, "No NFC readers found"

    def connect(self):
        if not self.reader:
            return False, "No reader selected"
        
        for attempt in range(3):
            try:
                self.connection = self.reader.createConnection()
                protocols = [
                    CardConnection.T1_protocol,
                    CardConnection.T0_protocol,
                    CardConnection.T0_protocol | CardConnection.T1_protocol,
                ]
                last_error = None
                for protocol in protocols:
                    try:
                        self.connection.connect(protocol)
                        return True, "Connected to tag"
                    except Exception as e:
                        last_error = e
                        continue
                try:
                    self.connection.connect()
                    return True, "Connected to tag"
                except Exception as e:
                    last_error = e
                
                error_msg = str(last_error)
                if "0x80100069" in error_msg or "0x80100066" in error_msg:
                    time.sleep(0.2)
                    continue
                    
                if attempt == 2:
                    if "0x80100066" in error_msg:
                        self.disconnect()
                        return False, "Tag not responding. Please:\n1. Remove the tag from the reader\n2. Wait 2 seconds\n3. Place the tag back centered on the reader\n4. Try again"
                    if "0x80100069" in error_msg:
                        self.disconnect()
                        return False, "Tag was removed or connection lost. Please:\n1. Keep the tag steady on the reader\n2. Do not move it during initialization\n3. Try again"
                    return False, f"Connection failed: {error_msg}"
            
            except NoCardException:
                if attempt == 2:
                    self.disconnect()
                    return False, "No tag present on reader"
                time.sleep(0.2)
            except Exception as e:
                error_msg = str(e)
                if attempt == 2:
                    self.disconnect()
                    if "0x80100066" in error_msg:
                        return False, "Tag not responding. Please:\n1. Remove the tag from the reader\n2. Wait 2 seconds\n3. Place the tag back centered on the reader\n4. Try again"
                    if "0x80100069" in error_msg:
                        return False, "Tag was removed or connection lost. Please keep the tag steady and try again."
                    return False, error_msg
                time.sleep(0.2)
        
        return False, "Connection failed after multiple retries"

    def _reconnect(self):
        logger.info("Attempting reconnect to tag...")
        self.disconnect()
        time.sleep(0.3)
        return self.connect()

    def get_tag_uid(self):
        apdu = [0xFF, 0xCA, 0x00, 0x00, 0x00]
        try:
            logger.debug(f"TX GetUID: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            logger.debug(f"RX GetUID: {sw1:02X}{sw2:02X} Data: {toHexString(data)}")
            if sw1 == 0x90 and sw2 == 0x00:
                self.last_uid = toHexString(data).replace(" ", "")
                return self.last_uid
            logger.error(f"Failed to get UID. SW: {sw1:02X}{sw2:02X}")
            return None
        except Exception as e:
            logger.error(f"UID Error: {e}")
            return None

    def get_ats(self):
        apdu = [0xFF, 0xCA, 0x01, 0x00, 0x00]
        try:
            data, sw1, sw2 = self.connection.transmit(apdu)
            if sw1 == 0x90 and sw2 == 0x00 and len(data) > 0:
                return data
            return None
        except:
            return None

    def select_ndef_application(self, retry_on_fail=True):
        apdu = [0x00, 0xA4, 0x04, 0x00, 0x07, 
                0xD2, 0x76, 0x00, 0x00, 0x85, 0x01, 0x01, 
                0x00]
        try:
            logger.info(f"TX Select NDEF AID: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            status = f"{sw1:02X}{sw2:02X}"
            logger.info(f"RX Select NDEF AID: {status}")
            
            if sw1 == 0x90 and sw2 == 0x00:
                return True, "NDEF Application selected"
            
            if retry_on_fail:
                logger.warning(f"SELECT NDEF AID failed with {status}, reconnecting and retrying once...")
                ok, msg = self._reconnect()
                if ok:
                    return self.select_ndef_application(retry_on_fail=False)
                return False, f"SELECT failed ({status}) and reconnect failed: {msg}"
            
            logger.error(f"SELECT NDEF AID failed: {status}. ABORTING.")
            return False, f"SELECT NDEF AID failed: {status}"
        except Exception as e:
            logger.error(f"SELECT NDEF AID exception: {e}")
            return False, f"SELECT exception: {str(e)}"

    def _select_picc_context(self):
        """Attempts to return the tag to the PICC/Root context for authentication."""
        logger.info("Attempting to switch to DESFire/PICC context...")
        
        # 1. Try Native Select PICC (90 5A 00 00 03 00 00 00 00)
        try:
            apdu_native = [0x90, 0x5A, 0x00, 0x00, 0x03, 0x00, 0x00, 0x00, 0x00]
            logger.debug(f"TX Native Select PICC: {toHexString(apdu_native)}")
            data, sw1, sw2 = self.connection.transmit(apdu_native)
            logger.debug(f"RX Native Select PICC: {sw1:02X}{sw2:02X}")
            if sw1 == 0x91 and sw2 == 0x00:
                logger.info("Context verified with 'Native Select PICC'")
                return True
        except:
            pass

        # 2. Try ISO Select PICC (00 A4 04 00 00)
        try:
            apdu_iso = [0x00, 0xA4, 0x04, 0x00, 0x00]
            logger.debug(f"TX ISO Select PICC: {toHexString(apdu_iso)}")
            data, sw1, sw2 = self.connection.transmit(apdu_iso)
            logger.debug(f"RX ISO Select PICC: {sw1:02X}{sw2:02X}")
        except:
            pass

        return True # Best effort

    def select_ndef_cc_file(self):
        apdu = [0x00, 0xA4, 0x00, 0x0C, 0x02, 0xE1, 0x03]
        try:
            logger.debug(f"TX Select CC: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            logger.debug(f"RX Select CC: {sw1:02X}{sw2:02X}")
            return sw1 == 0x90 and sw2 == 0x00
        except:
            return False

    def read_cc_file(self):
        apdu = [0x00, 0xB0, 0x00, 0x00, 0x0F]
        try:
            data, sw1, sw2 = self.connection.transmit(apdu)
            if sw1 == 0x90 and sw2 == 0x00:
                return data
            return None
        except:
            return None

    def identify_tag_type(self):
        uid = self.get_tag_uid()
        if not uid:
            return "ERROR", "Could not read UID"

        uid_len = len(uid) // 2
        ats = self.get_ats()
        has_ats = ats is not None and len(ats) > 0
        
        select_ok, _ = self.select_ndef_application(retry_on_fail=False)
        
        version_data = self._try_get_version()
        
        if version_data:
            tag_type, desc = self._parse_version(version_data)
            self.last_tag_type = tag_type
            return tag_type, desc

        if select_ok:
            if self.select_ndef_cc_file():
                cc_data = self.read_cc_file()
                if cc_data and len(cc_data) >= 5:
                    version = cc_data[1] if len(cc_data) > 1 else 0
                    
                    if uid_len == 7:
                        self.last_tag_type = "NTAG424DNA"
                        return "NTAG424DNA", f"NTAG 424 DNA (NDEF v{version >> 4}.{version & 0x0F})"

            if uid_len == 7:
                self.last_tag_type = "NTAG424DNA"
                return "NTAG424DNA", "NTAG 424 DNA (7-byte UID)"
            else:
                self.last_tag_type = "TYPE4_GENERIC"
                return "TYPE4_GENERIC", f"Type 4 Tag ({uid_len}-byte UID)"

        if uid_len == 7:
            if has_ats:
                self.last_tag_type = "NTAG424DNA"
                return "NTAG424DNA", "NTAG 424 DNA (ATS detected)"
            self.last_tag_type = "NTAG_UNKNOWN"
            return "NTAG_UNKNOWN", "7-byte UID, possible NTAG"
        elif uid_len == 4:
            self.last_tag_type = "MIFARE_CLASSIC"
            return "MIFARE_CLASSIC", "4-byte UID (MIFARE Classic)"

        self.last_tag_type = "UNKNOWN"
        return "UNKNOWN", f"Unknown tag ({uid_len}-byte UID)"

    def _try_get_version(self):
        apdu = [0x90, 0x60, 0x00, 0x00, 0x00]
        try:
            logger.debug(f"TX GetVersion: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            logger.debug(f"RX GetVersion: {sw1:02X}{sw2:02X} Data: {toHexString(data)}")
            if sw1 == 0x91 and sw2 in [0xAF, 0x00]:
                if len(data) >= 7:
                    return data
            elif sw1 == 0x61:
                data_more, sw1, sw2 = self.connection.transmit([0x00, 0xC0, 0x00, 0x00, sw2])
                if len(data_more) >= 7:
                    return data_more
        except:
            pass
        return None

    def _parse_version(self, data):
        if len(data) < 7:
            return "UNKNOWN", "Invalid version"
        if data[0] == 0x00 and data[1] == 0x04:
            product_variant = data[6]
            if product_variant in [0x17, 0x12, 0x14, 0x02]:
                return "NTAG424DNA", f"NTAG 424 DNA"
            elif product_variant == 0x0F:
                return "NTAG213", "NTAG 213"
            elif product_variant == 0x11:
                return "NTAG215", "NTAG 215"
            elif product_variant == 0x13:
                return "NTAG216", "NTAG 216"
        return "NTAG_UNKNOWN", "Unknown NTAG"

    def select_ndef_data_file(self):
        apdu = [0x00, 0xA4, 0x00, 0x0C, 0x02, 0xE1, 0x04]
        try:
            logger.debug(f"TX Select NDEF File: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            logger.debug(f"RX Select NDEF File: {sw1:02X}{sw2:02X}")
            return sw1 == 0x90 and sw2 == 0x00
        except:
            return False

    def write_ndef_file(self, offset, data_bytes):
        apdu = [0x00, 0xD6, (offset >> 8) & 0xFF, offset & 0xFF, len(data_bytes)] + list(data_bytes)
        try:
            logger.debug(f"TX WriteNDEF: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            logger.debug(f"RX WriteNDEF: {sw1:02X}{sw2:02X}")
            return sw1 == 0x90 and sw2 == 0x00
        except:
            return False

    def initialize_ntag_213(self, ivi):
        try:
            uid = self.get_tag_uid()
            if not uid:
                return False, "Could not read UID"

            domain = "unicahistory.com"
            url = f"https://{domain}/v/{ivi}"
            
            url_payload = url.encode('utf-8')
            ndef_data = [0x03, len(url_payload) + 5, 0xD1, 0x01, len(url_payload) + 1, 0x55, 0x00] + list(url_payload) + [0xFE]
            
            for i in range(0, len(ndef_data), 4):
                page = 4 + (i // 4)
                chunk = ndef_data[i:i+4]
                if len(chunk) < 4:
                    chunk += [0x00] * (4 - len(chunk))
                
                apdu = [0xFF, 0xD6, 0x00, page, 0x04] + chunk
                data, sw1, sw2 = self.connection.transmit(apdu)
                if sw1 != 0x90 or sw2 != 0x00:
                    return False, f"Failed to write page {page}"

            return True, f"NTAG 213 Initialized. UID: {uid}"
        except Exception as e:
            return False, str(e)

    def initialize_ntag_424_dna(self, ivi, keys=None):
        logger.info(f"Starting NTAG 424 DNA initialization for IVI: {ivi}")
        try:
            uid = self.get_tag_uid()
            if not uid:
                logger.error("Failed to read UID")
                return False, "Could not read UID"
            
            logger.info(f"Target Tag UID: {uid}")

            select_ok, select_msg = self.select_ndef_application(retry_on_fail=True)
            if not select_ok:
                logger.error(f"CRITICAL: {select_msg}")
                return False, f"Cannot proceed: {select_msg}"

            domain = "unicahistory.com"
            url_path = f"v/{ivi}"
            placeholders = "?uid=00000000000000&ctr=000000&cmac=0000000000000000"
            full_url_payload = f"{domain}/{url_path}{placeholders}"
            
            payload_bytes = full_url_payload.encode('utf-8')
            ndef_record = [0xD1, 0x01, len(payload_bytes) + 1, 0x55, 0x03] + list(payload_bytes)
            ndef_file_content = [0x00, len(ndef_record)] + ndef_record

            uid_offset = 7 + len(domain) + 1 + len(url_path) + 5
            ctr_offset = uid_offset + 14 + 5
            cmac_offset = ctr_offset + 6 + 6
            
            if not self.select_ndef_data_file():
                select_ok, _ = self.select_ndef_application(retry_on_fail=True)
                if not select_ok or not self.select_ndef_data_file():
                    return False, "Failed to select NDEF file (E104)"
            
            if not self.write_ndef_file(0, ndef_file_content):
                return False, "Failed to write NDEF URL"

            logger.info("NDEF URL written. Proceeding to SDM configuration...")
            time.sleep(0.1) 
            
            sdm_success, sdm_msg = self._configure_sdm(
                uid_offset=uid_offset,
                ctr_offset=ctr_offset,
                cmac_offset=cmac_offset,
                mac_input_offset=uid_offset,
                keys=keys
            )
            
            if not sdm_success:
                return False, f"SDM Config Failed: {sdm_msg}"

            seal_success, seal_msg = self._seal_ntag424(keys)
            if not seal_success:
                return False, f"Seal Failed: {seal_msg}"

            return True, f"NTAG 424 DNA Initialized & Sealed. UID: {uid}"

        except Exception as e:
            logger.exception("Unexpected error during NTAG 424 DNA initialization")
            return False, f"Error: {str(e)}"

    def initialize_ntag_424_dna_simplified(self, ivi, keys=None):
        """Minimum format: Just write URL. Skip sealing for now to verify basic functionality."""
        logger.info(f"Starting SIMPLIFIED NTAG 424 DNA initialization for IVI: {ivi}")
        try:
            uid = self.get_tag_uid()
            if not uid:
                return False, "Could not read UID"
            
            logger.info("Step 1: Writing NDEF URL...")
            select_ok, select_msg = self.select_ndef_application(retry_on_fail=True)
            if not select_ok:
                return False, select_msg

            domain = "unicahistory.com"
            url = f"{domain}/v/{ivi}"
            payload_bytes = url.encode('utf-8')
            ndef_record = [0xD1, 0x01, len(payload_bytes) + 1, 0x55, 0x03] + list(payload_bytes)
            ndef_file_content = [0x00, len(ndef_record)] + ndef_record
            
            if not self.select_ndef_data_file():
                return False, "Failed to select NDEF data file (E104)"
            
            if not self.write_ndef_file(0, ndef_file_content):
                time.sleep(0.2)
                if not self.write_ndef_file(0, ndef_file_content):
                    return False, "Failed to write URL to NDEF file"

            logger.info(f"SUCCESS: Tag {uid} initialized with URL (NOT SEALED - test mode).")
            return True, f"NTAG 424 DNA URL Written (Test Mode). UID: {uid}\nURL: https://{url}"
            
        except Exception as e:
            logger.exception("Unexpected error in simplified initialization")
            return False, f"Simplified Init Error: {str(e)}"

    def initialize_ntag_424_dna_with_sun(self, ivi, keys=None):
        """
        Full initialization with SUN (Secure Unique NFC) for anti-copy protection.
        Configures SDM to generate dynamic URLs with UID, Counter, and CMAC.
        """
        logger.info(f"Starting NTAG 424 DNA SUN initialization for IVI: {ivi}")
        try:
            uid = self.get_tag_uid()
            if not uid:
                return False, "Could not read UID", None
            
            logger.info(f"Target Tag UID: {uid}")

            select_ok, select_msg = self.select_ndef_application(retry_on_fail=True)
            if not select_ok:
                return False, f"Cannot proceed: {select_msg}", None

            domain = "unicahistory.com"
            url_path = f"v/{ivi}"
            placeholders = "?uid=00000000000000&ctr=000000&cmac=0000000000000000"
            full_url_payload = f"{domain}/{url_path}{placeholders}"
            
            payload_bytes = full_url_payload.encode('utf-8')
            ndef_record = [0xD1, 0x01, len(payload_bytes) + 1, 0x55, 0x03] + list(payload_bytes)
            ndef_file_content = [0x00, len(ndef_record)] + ndef_record

            uid_offset = 7 + len(domain) + 1 + len(url_path) + 5
            ctr_offset = uid_offset + 14 + 5
            cmac_offset = ctr_offset + 6 + 6
            
            logger.info(f"URL Template: https://{full_url_payload}")
            logger.info(f"SDM Offsets - UID: {uid_offset}, CTR: {ctr_offset}, CMAC: {cmac_offset}")

            if not self.select_ndef_data_file():
                select_ok, _ = self.select_ndef_application(retry_on_fail=True)
                if not select_ok or not self.select_ndef_data_file():
                    return False, "Failed to select NDEF file (E104)", None
            
            if not self.write_ndef_file(0, ndef_file_content):
                return False, "Failed to write NDEF URL template", None

            logger.info("NDEF URL template written. Configuring SDM...")
            time.sleep(0.1) 
            
            sdm_success, sdm_msg = self._configure_sdm_sun(
                uid_offset=uid_offset,
                ctr_offset=ctr_offset,
                cmac_offset=cmac_offset,
                mac_input_offset=uid_offset,
                keys=keys
            )
            
            if not sdm_success:
                logger.warning(f"SDM Config skipped/failed: {sdm_msg}")

            seal_success, seal_msg = self._seal_ntag424(keys)
            if not seal_success:
                logger.warning(f"Seal skipped: {seal_msg}")

            result_data = {
                'uid': uid,
                'ivi': ivi,
                'tag_type': 'NTAG424',
                'sdm_enabled': sdm_success,
                'sealed': seal_success,
                'url_template': f"https://{full_url_payload}",
                'offsets': {
                    'uid': uid_offset,
                    'ctr': ctr_offset,
                    'cmac': cmac_offset
                }
            }

            status = "SUN Enabled" if sdm_success else "Basic URL"
            return True, f"NTAG 424 DNA Initialized ({status}). UID: {uid}", result_data
            
        except Exception as e:
            logger.exception("Error in SUN initialization")
            return False, f"SUN Init Error: {str(e)}", None

    def _configure_sdm_sun(self, uid_offset, ctr_offset, cmac_offset, mac_input_offset, keys=None):
        """Configure SDM for SUN (Secure Unique NFC) with UID mirroring, counter, and CMAC."""
        logger.info(f"Configuring SDM/SUN. Offsets: UID={uid_offset}, CTR={ctr_offset}, CMAC={cmac_offset}")
        try:
            self._select_picc_context()

            default_key = bytes([0x00] * 16)
            prod_key = None
            if keys and 'aes_key_0' in keys:
                try:
                    prod_key = bytes.fromhex(keys['aes_key_0'])
                except: 
                    pass

            logger.info("Attempting authentication for SDM configuration...")
            auth_ok, auth_msg = self._authenticate_ev2_first(0, default_key)
            if not auth_ok:
                if prod_key:
                    logger.info("Default key failed. Trying production key...")
                    auth_ok, auth_msg = self._authenticate_ev2_first(0, prod_key)
                    if not auth_ok:
                        return False, f"Auth failed: {auth_msg}"
                else:
                    return False, f"Auth failed: {auth_msg}"

            self.select_ndef_application(retry_on_fail=True)

            logger.info("Authentication successful. Configuring SDM file settings...")
            
            settings = [
                0x40,
                0xE0, 0x00,
                0xC6,
                0x21, 0x00,
                uid_offset & 0xFF, (uid_offset >> 8) & 0xFF, (uid_offset >> 16) & 0xFF,
                ctr_offset & 0xFF, (ctr_offset >> 8) & 0xFF, (ctr_offset >> 16) & 0xFF,
                cmac_offset & 0xFF, (cmac_offset >> 8) & 0xFF, (cmac_offset >> 16) & 0xFF,
            ]
            
            lc = len(settings) + 1
            apdu = [0x90, 0x5F, 0x00, 0x00, lc, 0x02] + settings + [0x00]
            logger.info(f"TX ChangeFileSettings (SDM): {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            status = f"{sw1:02X}{sw2:02X}"
            logger.info(f"RX ChangeFileSettings: {status}")
            
            if sw1 == 0x91 and sw2 == 0x00:
                return True, "SDM/SUN Configured"
            
            return False, f"SDM Config Failed: {status}"
        except Exception as e:
            logger.exception("SDM/SUN config exception")
            return False, str(e)

    def _configure_sdm(self, uid_offset, ctr_offset, cmac_offset, mac_input_offset, keys=None):
        logger.info(f"Configuring SDM. Offsets: UID={uid_offset}, CTR={ctr_offset}, MAC={cmac_offset}")
        try:
            self._select_picc_context()

            default_key = bytes([0x00] * 16)
            prod_key = None
            if keys and 'aes_key_0' in keys:
                try:
                    prod_key = bytes.fromhex(keys['aes_key_0'])
                except: 
                    pass

            logger.info("Attempting authentication with default key...")
            auth_ok, auth_msg = self._authenticate_ev2_first(0, default_key)
            if not auth_ok:
                if prod_key:
                    logger.info("Default key failed. Trying production key...")
                    auth_ok, auth_msg = self._authenticate_ev2_first(0, prod_key)
                    if not auth_ok:
                        return False, f"Auth failed (Default & Production): {auth_msg}"
                else:
                    return False, f"Auth failed (Default): {auth_msg}"

            # After auth, we need to be back in the NDEF application context to change file settings
            self.select_ndef_application(retry_on_fail=True)

            logger.info("Authentication successful. Changing file settings...")
            settings = [
                0x40,           # File Option (SDM enabled)
                0xE0, 0x00,     # Access Rights (Read: Free, Write/RW/Chg: Key 0)
                0xE6,           # SDM Options (UID, ReadCtr, MAC enabled)
                0xE1, 0xE0,     # SDM Access Rights (MetaRead: Key 1, FileRead: Free, CtrRet: Key 0)
                uid_offset & 0xFF, (uid_offset >> 8) & 0xFF, (uid_offset >> 16) & 0xFF,
                ctr_offset & 0xFF, (ctr_offset >> 8) & 0xFF, (ctr_offset >> 16) & 0xFF,
                cmac_offset & 0xFF, (cmac_offset >> 8) & 0xFF, (cmac_offset >> 16) & 0xFF,
            ]
            
            lc = len(settings) + 1  # +1 for FileNo
            apdu = [0x90, 0x5F, 0x00, 0x00, lc, 0x02] + settings + [0x00]
            logger.info(f"TX ChangeFileSettings: {toHexString(apdu)}")
            data, sw1, sw2 = self.connection.transmit(apdu)
            status = f"{sw1:02X}{sw2:02X}"
            logger.info(f"RX ChangeFileSettings: {status}")
            
            if sw1 == 0x91 and sw2 == 0x00:
                return True, "SDM Configured"
            
            return False, f"Config Failed: {status}"
        except Exception as e:
            logger.exception("SDM config exception")
            return False, str(e)

    def _seal_ntag424(self, keys=None):
        try:
            if not keys or 'aes_key_0' not in keys or 'aes_key_1' not in keys:
                return False, "Keys not provided. Cannot seal tag."
            
            try:
                key0 = bytes.fromhex(keys['aes_key_0'])
                key1 = bytes.fromhex(keys['aes_key_1'])
            except Exception as e:
                return False, f"Invalid key format: {e}"
            
            self._select_picc_context()
            default_key = bytes([0x00] * 16)
            
            auth_res, auth_msg = self._authenticate_ev2_first(0, default_key)
            if auth_res:
                logger.info("Authenticated with default key. Changing keys...")
                if not self._change_key(0, key0, default_key):
                    return False, "Failed to change Master Key"
                
                auth_res2, _ = self._authenticate_ev2_first(0, key0)
                if not auth_res2:
                    return False, "Failed to re-authenticate after key change"
                
                if not self._change_key(1, key1, key0):
                    return False, "Failed to change Key 1"
                return True, "Tag Sealed"
            else:
                logger.info("Default key failed. Checking if already sealed...")
                auth_prod, _ = self._authenticate_ev2_first(0, key0)
                if auth_prod:
                    return True, "Tag already sealed"
                return False, f"Authentication failed: {auth_msg}"
        except Exception as e:
            logger.exception("Seal exception")
            return False, str(e)

    def _authenticate_ev2_first(self, key_num, key):
        if not HAS_CRYPTO:
            return False, "PyCryptodome not installed"
        
        key_no_byte = key_num & 0xFF
        # Try multiple Lc formats for compatibility:
        # 0x02: [KeyNo, LenCap=00] - Standard
        # 0x03: [KeyNo, LenCap=00, PCD_Cap=00] - Extended
        # 0x01: [KeyNo] - Minimal
        for lc in [0x02, 0x03, 0x01]:
            if lc == 0x03:
                data_field = [key_no_byte, 0x00, 0x00]
            elif lc == 0x02:
                data_field = [key_no_byte, 0x00]
            else:
                data_field = [key_no_byte]
            
            apdu = [0x90, 0x71, 0x00, 0x00, lc] + data_field + [0x00]
            logger.info(f"TX AuthEV2First P1: {toHexString(apdu)} (Lc={lc})")
            
            try:
                data, sw1, sw2 = self.connection.transmit(apdu)
                status = f"{sw1:02X}{sw2:02X}"
                
                # If we get 91AF, proceed to phase 2
                if sw1 == 0x91 and sw2 == 0xAF:
                    return self._authenticate_ev2_first_phase2(key, data)
                
                # If we get 917E, try the other Lc
                if sw1 == 0x91 and sw2 == 0x7E:
                    logger.warning(f"Auth P1 failed with 917E (Length Error) for Lc={lc}, trying next...")
                    continue
                
                # If we get 911C, try changing CLA to 00 (Native wrapped in ISO)
                if sw1 == 0x91 and sw2 == 0x1C or (sw1 == 0x6D and sw2 == 0x00):
                    logger.warning(f"Auth P1 failed with {status}, trying wrapped command (CLA=00)...")
                    apdu_wrapped = [0x00, 0x71, 0x00, 0x00, lc] + data_field + [0x00]
                    data, sw1, sw2 = self.connection.transmit(apdu_wrapped)
                    if sw1 == 0x91 and sw2 == 0xAF:
                        return self._authenticate_ev2_first_phase2(key, data)
                    status = f"{sw1:02X}{sw2:02X}"
                
                # If still failing, try next Lc
                logger.warning(f"Auth P1 attempt failed with {status} for Lc={lc}")
                continue
                
            except Exception as e:
                logger.error(f"Auth P1 exception with Lc={lc}: {e}")
                continue
                
        return False, "Auth P1 failed all attempts"

    def _authenticate_ev2_first_phase2(self, key, p1_data):
        try:
            ek_rnd_b = bytes(p1_data)
            cipher_dec = AES.new(key, AES.MODE_CBC, iv=bytes(16))
            rnd_b = cipher_dec.decrypt(ek_rnd_b)
            
            rnd_a = os.urandom(16)
            rnd_b_rot = rnd_b[1:] + rnd_b[:1]
            plaintext = rnd_a + rnd_b_rot
            
            cipher_enc = AES.new(key, AES.MODE_CBC, iv=ek_rnd_b)
            ek_payload = cipher_enc.encrypt(plaintext)
            
            lc = len(ek_payload)
            # Try CLA=90 then CLA=00
            for cla in [0x90, 0x00]:
                apdu = [cla, 0xAF, 0x00, 0x00, lc] + list(ek_payload) + [0x00]
                logger.info(f"TX AuthEV2First P2: {toHexString(apdu[:5])}... (CLA={cla:02X})")
                data, sw1, sw2 = self.connection.transmit(apdu)
                if sw1 == 0x91 and sw2 == 0x00:
                    logger.info("AuthEV2First SUCCESS")
                    return True, "Success"
                if sw1 == 0x91 and sw2 == 0xAF: # If we need another phase (rare for EV2First)
                    return False, "Unexpected P2 response 91AF"
            
            return False, f"P2 rejected: {sw1:02X}{sw2:02X}"
        except Exception as e:
            return False, str(e)

    def _change_key(self, key_num, new_key, current_key):
        try:
            # For NTAG 424 DNA ChangeKey (0xC4):
            # When changing own key (key_num == authenticated key), data is:
            # [NewKey (16 bytes)] [KeyVersion (1 byte)] -> encrypted with session key
            # Total plaintext = 17 bytes, padded to 32 bytes for AES block alignment
            # However, for simplicity without full session key derivation, 
            # we use a simpler approach: NewKey + padding to 16 bytes
            
            key_version = 0x01  # Set version to 1 for new key
            
            # For NTAG 424 DNA, when changing Key 0 while authenticated with Key 0:
            # CmdData = Enc(NewKey || KeyVer || Padding) where total is 32 bytes
            plaintext = bytes(new_key) + bytes([key_version])
            # Pad to 32 bytes (2 AES blocks)
            plaintext += bytes([0x00] * (32 - len(plaintext)))
            
            cipher = AES.new(current_key, AES.MODE_CBC, iv=bytes(16))
            encrypted = cipher.encrypt(plaintext)
            
            # Command: 90 C4 00 00 Lc KeyNo EncData 00
            # Lc = 1 (KeyNo) + 32 (EncData) = 33? No, Lc is just the data length after Lc byte
            # Format: [CLA=90] [INS=C4] [P1=00] [P2=00] [Lc] [KeyNo] [EncryptedData] [Le=00]
            lc = 1 + len(encrypted)  # KeyNo (1) + EncData (32)
            cmd = [0x90, 0xC4, 0x00, 0x00, lc, key_num] + list(encrypted) + [0x00]
            logger.info(f"TX ChangeKey {key_num}: {toHexString(cmd[:7])}... (Lc={lc}, EncLen={len(encrypted)})")
            data, sw1, sw2 = self.connection.transmit(cmd)
            status = f"{sw1:02X}{sw2:02X}"
            logger.info(f"RX ChangeKey {key_num}: {status}")
            
            if sw1 == 0x91 and sw2 == 0x00:
                return True
            
            # Try without Le byte
            if sw1 == 0x91 and sw2 == 0x7E:
                logger.warning(f"ChangeKey {key_num} got 917E, trying without Le...")
                cmd_no_le = [0x90, 0xC4, 0x00, 0x00, lc, key_num] + list(encrypted)
                data, sw1, sw2 = self.connection.transmit(cmd_no_le)
                status = f"{sw1:02X}{sw2:02X}"
                logger.info(f"RX ChangeKey {key_num} (no Le): {status}")
                return sw1 == 0x91 and sw2 == 0x00
            
            return False
        except Exception as e:
            logger.exception(f"ChangeKey {key_num} exception")
            return False

    def disconnect(self):
        if self.connection:
            try:
                logger.info("Disconnecting from tag")
                self.connection.disconnect()
            except:
                pass
            self.connection = None
        self.last_uid = None
        self.last_tag_type = None
