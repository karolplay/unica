import requests
import json
import os
from datetime import datetime

class UnicaAPIClient:
    def __init__(self, base_url="http://localhost:3001"):
        self.base_url = base_url

    def register_tag(self, ivi, chip_uid, chip_type, station_id="WIN-FACTORY-01"):
        url = f"{self.base_url}/api/unica/register-tag"
        headers = {
            "Content-Type": "application/json"
        }
        payload = {
            "ivi": ivi,
            "chipUid": chip_uid,
            "chipType": chip_type,
            "timestamp": datetime.now().isoformat(),
            "stationId": station_id
        }

        try:
            response = requests.post(url, json=payload, headers=headers, timeout=15)
            if response.status_code == 200:
                return True, "Tag registered successfully", response.json()
            else:
                try:
                    error_data = response.json()
                    return False, error_data.get("error", "Registration failed"), None
                except:
                    return False, f"Server error: {response.status_code}", None
        except Exception as e:
            return False, f"Connection error: {str(e)}", None

    def health_check(self):
        try:
            response = requests.get(f"{self.base_url}/api/unica/validator", timeout=5)
            return response.status_code == 200
        except:
            return False

    def get_nfc_keys(self):
        url = f"{self.base_url}/api/admin/nfc-keys"
        headers = {
            "Content-Type": "application/json"
        }
        
        try:
            response = requests.get(url, headers=headers, timeout=10)
            if response.status_code == 200:
                return response.json(), None
            else:
                return None, f"Failed to get keys: {response.status_code}"
        except Exception as e:
            return None, f"Connection error: {str(e)}"

    def get_test_sun_url(self, chip_uid, counter=None):
        """
        Get a simulated SUN URL for testing anti-copy verification.
        Returns a URL with valid UID, CTR, and CMAC parameters.
        """
        url = f"{self.base_url}/api/unica/test-sun"
        params = {
            "action": "simulate",
            "uid": chip_uid
        }
        if counter is not None:
            params["counter"] = str(counter)
        
        try:
            response = requests.get(url, params=params, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    return True, data, None
                return False, None, data.get("error", "Unknown error")
            else:
                return False, None, f"Server error: {response.status_code}"
        except Exception as e:
            return False, None, f"Connection error: {str(e)}"

    def verify_sun(self, uid, ctr, cmac):
        """
        Verify a SUN (Secure Unique NFC) URL.
        Returns verification result including authenticity status.
        """
        url = f"{self.base_url}/api/unica/verify-sun"
        params = {
            "uid": uid,
            "ctr": ctr,
            "cmac": cmac
        }
        
        try:
            response = requests.get(url, params=params, timeout=10)
            data = response.json()
            return data.get("isAuthentic", False), data, None
        except Exception as e:
            return False, None, f"Connection error: {str(e)}"

    def list_ntag424_tags(self):
        """List all NTAG424 DNA tags registered in the system."""
        url = f"{self.base_url}/api/unica/test-sun"
        params = {"action": "list"}
        
        try:
            response = requests.get(url, params=params, timeout=10)
            if response.status_code == 200:
                data = response.json()
                return data.get("tags", []), None
            return [], f"Server error: {response.status_code}"
        except Exception as e:
            return [], f"Connection error: {str(e)}"
