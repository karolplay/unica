import sqlite3
import json
import os
from datetime import datetime

class SyncManager:
    def __init__(self, db_path="offline_queue.db"):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS queue (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ivi TEXT NOT NULL,
                chip_uid TEXT NOT NULL,
                chip_type TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                station_id TEXT NOT NULL,
                synced INTEGER DEFAULT 0
            )
        ''')
        conn.commit()
        conn.close()

    def add_to_queue(self, ivi, chip_uid, chip_type, station_id):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO queue (ivi, chip_uid, chip_type, timestamp, station_id)
            VALUES (?, ?, ?, ?, ?)
        ''', (ivi, chip_uid, chip_type, datetime.now().isoformat(), station_id))
        conn.commit()
        conn.close()

    def get_pending(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM queue WHERE synced = 0')
        rows = cursor.fetchall()
        conn.close()
        return rows

    def mark_as_synced(self, item_id):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('UPDATE queue SET synced = 1 WHERE id = ?', (item_id,))
        conn.commit()
        conn.close()

    def get_queue_size(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) FROM queue WHERE synced = 0')
        size = cursor.fetchone()[0]
        conn.close()
        return size
