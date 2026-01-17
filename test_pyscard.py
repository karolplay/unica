try:
    import smartcard
    print(f"pyscard version: {smartcard.__version__}")
    print("SUCCESS: smartcard module imported.")
except ImportError as e:
    print(f"ERROR: Could not import smartcard: {e}")
except Exception as e:
    print(f"ERROR: An unexpected error occurred: {e}")
