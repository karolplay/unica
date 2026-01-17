# -*- mode: python ; coding: utf-8 -*-


from PyInstaller.utils.hooks import collect_all

datas_qt, binaries_qt, hiddenimports_qt = collect_all('PyQt6')

a = Analysis(
    ['unica-nfc-initializer\\main.py'],
    pathex=['unica-nfc-initializer'],
    binaries=binaries_qt,
    datas=datas_qt,
    hiddenimports=hiddenimports_qt,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='UNICA-NFC-Initializer',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
