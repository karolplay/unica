try:
    from importlib.metadata import version
    from PyQt6.QtWidgets import QApplication
    import smartcard
    print(f"pyscard version: {version('pyscard')}")
    print(f"PyQt6 version: {version('PyQt6')}")
    print("All imports successful!")
except Exception as e:
    print(f"Verification failed: {e}")
