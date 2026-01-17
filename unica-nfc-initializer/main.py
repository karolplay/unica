import sys
import os
import logging
from PyQt6.QtWidgets import QApplication, QMessageBox
from PyQt6.QtCore import QTimer
from api_client import UnicaAPIClient
from nfc_manager import NFCManager
from sync_manager import SyncManager
from ui_manager import UnicaApp

# Configure logging - use exe directory for log file
if getattr(sys, 'frozen', False):
    _app_dir = os.path.dirname(sys.executable)
else:
    _app_dir = os.path.dirname(os.path.abspath(__file__))

LOG_FILE = os.path.join(_app_dir, "nfc_errors.log")

# Configure root logger so all modules use this config
root_logger = logging.getLogger()
root_logger.setLevel(logging.DEBUG)

file_handler = logging.FileHandler(LOG_FILE, encoding='utf-8')
file_handler.setLevel(logging.DEBUG)
file_handler.setFormatter(logging.Formatter(
    "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
))
root_logger.addHandler(file_handler)

console_handler = logging.StreamHandler()
console_handler.setLevel(logging.INFO)
console_handler.setFormatter(logging.Formatter("[%(levelname)s] %(message)s"))
root_logger.addHandler(console_handler)

logger = logging.getLogger(__name__)

class InitializerController:
    def __init__(self):
        logger.info("Starting UNICA NFC Initializer")
        self.app = QApplication(sys.argv)
        self.window = UnicaApp()
        self.api = UnicaAPIClient(base_url="https://unicahistory.com")
        self.nfc = NFCManager()
        self.sync = SyncManager()
        self.is_online = False
        self.nfc_keys = None
        
        self.window.main_screen.init_requested.connect(self.handle_initialization)
        
        self.health_timer = QTimer()
        self.health_timer.timeout.connect(self.check_online_status)
        self.health_timer.start(10000)

    def check_online_status(self):
        self.is_online = self.api.health_check()
        self.window.set_online_status(self.is_online)
        
        if self.is_online and self.sync.get_queue_size() > 0:
            self.process_offline_queue()

    def process_offline_queue(self):
        pending = self.sync.get_pending()
        for item in pending:
            success, _, _ = self.api.register_tag(item[1], item[2], item[3])
            if success:
                self.sync.mark_as_synced(item[0])

    def handle_initialization(self, ivi):
        if not ivi:
            QMessageBox.warning(self.window, "Validation Error", "Please enter a valid IVI.")
            return

        if not self.is_online:
            QMessageBox.critical(self.window, "Connection Required", 
                "Cannot initialize tags while OFFLINE.\nPlease connect to the network first.")
            return

        success, msg = self.nfc.find_reader()
        if not success:
            QMessageBox.critical(self.window, "Hardware Error", msg)
            return

        success, msg = self.nfc.connect()
        if not success:
            QMessageBox.warning(self.window, "Tag Error", msg)
            return

        try:
            uid = self.nfc.get_tag_uid()
            tag_type, tag_desc = self.nfc.identify_tag_type()
            
            self.window.main_screen.log_area.setPlainText(f"Detected: {tag_type}\n{tag_desc}\nUID: {uid}")

            keys, err = self.api.get_nfc_keys()
            if keys:
                keys = {
                    'aes_key_0': keys.get('ntag424dna', {}).get('key_0_factory', '00112233445566778899AABBCCDDEEFF'),
                    'aes_key_1': keys.get('ntag424dna', {}).get('key_1_production_sdm', 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2')
                }
            else:
                keys = {
                    'aes_key_0': '00112233445566778899AABBCCDDEEFF',
                    'aes_key_1': 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2'
                }

            result_data = None
            if tag_type == "NTAG424DNA":
                success, msg, result_data = self.nfc.initialize_ntag_424_dna_with_sun(ivi, keys=keys)
            elif tag_type in ["NTAG213", "NTAG215", "NTAG216"]:
                success, msg = self.nfc.initialize_ntag_213(ivi)
            elif tag_type == "NTAG_UNKNOWN" and uid and len(uid) == 14:
                success, msg, result_data = self.nfc.initialize_ntag_424_dna_with_sun(ivi, keys=keys)
            else:
                success, msg = False, f"Unsupported tag type: {tag_type}"

            if success:
                logger.info(f"Successfully initialized tag. IVI: {ivi}, UID: {uid}, Type: {tag_type}")
                sync_success, sync_msg, reg_data = self.api.register_tag(ivi, uid, tag_type)
                
                if not sync_success:
                    logger.warning(f"Registration failed for {uid}, adding to offline queue: {sync_msg}")
                    self.sync.add_to_queue(ivi, uid, tag_type, "WIN-FACTORY-01")
                    self.window.main_screen.log_area.setPlainText(
                        f"INITIALIZED but queued for sync.\n"
                        f"Offline queue: {self.sync.get_queue_size()}"
                    )
                else:
                    logger.info(f"Successfully registered tag {uid} on server.")
                    
                    test_success, test_data, test_err = self.api.get_test_sun_url(uid)
                    
                    log_text = (
                        f"INITIALIZED & REGISTERED!\n"
                        f"IVI: {ivi}\n"
                        f"UID: {uid}\n"
                        f"Type: {tag_type}\n"
                    )
                    
                    if result_data and result_data.get('sdm_enabled'):
                        log_text += f"SUN: Enabled (Anti-copy active)\n"
                    
                    if test_success and test_data:
                        urls = test_data.get('urls', {})
                        log_text += f"\n--- Test URLs ---\n"
                        log_text += f"Public: {urls.get('public', 'N/A')}\n"
                    
                    self.window.main_screen.log_area.setPlainText(log_text)
                
                QMessageBox.information(self.window, "Success", 
                    f"Tag initialized successfully!\n\n"
                    f"UID: {uid}\n"
                    f"IVI: {ivi}\n"
                    f"SUN: {'Enabled' if result_data and result_data.get('sdm_enabled') else 'Basic URL'}")
            else:
                logger.error(f"Initialization failed for IVI {ivi}, UID {uid if 'uid' in locals() else 'Unknown'}: {msg}")
                QMessageBox.critical(self.window, "Error", msg)

        finally:
            self.nfc.disconnect()

    def run(self):
        self.window.show_main()
        self.check_online_status()
        self.window.show()
        return self.app.exec()

if __name__ == "__main__":
    controller = InitializerController()
    sys.exit(controller.run())
