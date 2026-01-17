from PyQt6.QtWidgets import (QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, 
                             QLabel, QLineEdit, QPushButton, QStackedWidget, 
                             QMessageBox, QFrame, QProgressBar, QTextEdit)
from PyQt6.QtCore import Qt, QSize, pyqtSignal, QThread
from PyQt6.QtGui import QFont, QPixmap, QColor, QPalette

class LoginScreen(QWidget):
    login_requested = pyqtSignal(str, str)

    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        layout.setContentsMargins(50, 50, 50, 50)
        layout.setSpacing(20)

        logo_label = QLabel("UN.I.C.A.")
        logo_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        logo_label.setStyleSheet("font-size: 32px; font-weight: bold; color: #D4AF37;")
        layout.addWidget(logo_label)

        title = QLabel("NFC Initializer Login")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        title.setStyleSheet("font-size: 18px; color: white;")
        layout.addWidget(title)

        self.username = QLineEdit()
        self.username.setPlaceholderText("Username / Email")
        self.username.setMinimumHeight(40)
        self.username.setStyleSheet("padding: 5px; background: #1B263B; color: white; border: 1px solid #415A77;")
        layout.addWidget(self.username)

        self.password = QLineEdit()
        self.password.setPlaceholderText("Password")
        self.password.setEchoMode(QLineEdit.EchoMode.Password)
        self.password.setMinimumHeight(40)
        self.password.setStyleSheet("padding: 5px; background: #1B263B; color: white; border: 1px solid #415A77;")
        layout.addWidget(self.password)

        self.login_btn = QPushButton("LOGIN")
        self.login_btn.setMinimumHeight(45)
        self.login_btn.setStyleSheet("""
            QPushButton {
                background: #D4AF37; color: #0D1B2A; font-weight: bold; border-radius: 4px;
            }
            QPushButton:hover {
                background: #C5A028;
            }
        """)
        self.login_btn.clicked.connect(lambda: self.login_requested.emit(self.username.text(), self.password.text()))
        layout.addWidget(self.login_btn)

        self.setLayout(layout)

class MainScreen(QWidget):
    init_requested = pyqtSignal(str)

    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        layout.setContentsMargins(30, 30, 30, 30)
        layout.setSpacing(15)

        top_bar = QHBoxLayout()
        
        self.status_label = QLabel("Ready to Initialize")
        self.status_label.setStyleSheet("color: #D4AF37; font-size: 16px;")
        top_bar.addWidget(self.status_label)
        
        top_bar.addStretch()
        
        self.online_indicator = QLabel("OFFLINE")
        self.online_indicator.setStyleSheet("""
            background: #E74C3C; 
            color: white; 
            font-weight: bold; 
            font-size: 11px;
            padding: 4px 10px; 
            border-radius: 10px;
        """)
        top_bar.addWidget(self.online_indicator)
        
        layout.addLayout(top_bar)

        self.ivi_input = QLineEdit()
        self.ivi_input.setPlaceholderText("Enter IVI (e.g. 1771AR23)")
        self.ivi_input.setMinimumHeight(40)
        self.ivi_input.setStyleSheet("padding: 5px; background: #1B263B; color: white; border: 1px solid #415A77;")
        layout.addWidget(self.ivi_input)

        sun_info = QLabel("🔐 SUN (Secure Unique NFC) - Anti-copy protection enabled")
        sun_info.setWordWrap(True)
        sun_info.setStyleSheet("color: #27AE60; font-size: 11px;")
        layout.addWidget(sun_info)

        warning = QLabel("⚠️ This operation is irreversible and will permanently seal the tag.")
        warning.setWordWrap(True)
        warning.setStyleSheet("color: #E74C3C; font-size: 12px;")
        layout.addWidget(warning)

        self.init_btn = QPushButton("INITIALIZE & SEAL NFC TAG")
        self.init_btn.setMinimumHeight(50)
        self.init_btn.setStyleSheet("""
            QPushButton {
                background: #D4AF37; color: #0D1B2A; font-weight: bold; border-radius: 4px;
            }
            QPushButton:hover {
                background: #C5A028;
            }
        """)
        self.init_btn.clicked.connect(lambda: self.init_requested.emit(self.ivi_input.text()))
        layout.addWidget(self.init_btn)

        self.progress = QProgressBar()
        self.progress.setVisible(False)
        layout.addWidget(self.progress)

        self.log_area = QTextEdit()
        self.log_area.setReadOnly(True)
        self.log_area.setStyleSheet("""
            background: #0D1B2A; 
            color: #7FB069; 
            padding: 10px; 
            border-radius: 4px;
            font-family: 'Consolas', 'Monaco', monospace;
            font-size: 11px;
        """)
        self.log_area.setMinimumHeight(150)
        self.log_area.setPlaceholderText("Initialization logs will appear here...")
        layout.addWidget(self.log_area)

        layout.addStretch()
        self.setLayout(layout)
    
    def setText(self, text):
        self.log_area.setPlainText(text)

class UnicaApp(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("UN.I.C.A. NFC Initializer")
        self.setFixedSize(400, 600)
        self.setStyleSheet("background-color: #0D1B2A;") # Dark Navy

        self.central_widget = QStackedWidget()
        self.setCentralWidget(self.central_widget)

        self.login_screen = LoginScreen()
        self.main_screen = MainScreen()

        self.central_widget.addWidget(self.login_screen)
        self.central_widget.addWidget(self.main_screen)

    def show_login(self):
        self.central_widget.setCurrentWidget(self.login_screen)

    def show_main(self):
        self.central_widget.setCurrentWidget(self.main_screen)

    def set_online_status(self, is_online: bool):
        if is_online:
            self.main_screen.online_indicator.setText("ONLINE")
            self.main_screen.online_indicator.setStyleSheet("""
                background: #27AE60; 
                color: white; 
                font-weight: bold; 
                font-size: 11px;
                padding: 4px 10px; 
                border-radius: 10px;
            """)
        else:
            self.main_screen.online_indicator.setText("OFFLINE")
            self.main_screen.online_indicator.setStyleSheet("""
                background: #E74C3C; 
                color: white; 
                font-weight: bold; 
                font-size: 11px;
                padding: 4px 10px; 
                border-radius: 10px;
            """)
