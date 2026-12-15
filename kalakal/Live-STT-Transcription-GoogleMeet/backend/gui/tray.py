import pystray
from PIL import Image, ImageDraw
import threading
import sys
import os

class SystemTray:
    def __init__(self, app):
        self.app = app
        self.icon = None
        self.running = False
        
    def _create_icon_image(self):
        width = 64
        height = 64
        image = Image.new('RGB', (width, height), (44, 62, 80))
        dc = ImageDraw.Draw(image)
        
        dc.rectangle([16, 16, 48, 48], fill=(52, 152, 219))
        dc.rectangle([22, 22, 42, 42], fill=(44, 62, 80))
        
        return image

    def _on_quit(self, icon, item):
        icon.stop()
        self.running = False
        if self.app and hasattr(self.app, 'root'):
            self.app.root.quit()
        os._exit(0)
        
    def _on_show(self, icon, item):
        if self.app and hasattr(self.app, 'root'):
            self.app.root.deiconify()
            self.app.root.attributes('-topmost', True)
    
    def _on_start_recording(self, icon, item):
        if self.app and hasattr(self.app, 'root'):
            self.app.start_recording()
    
    def _on_stop_recording(self, icon, item):
        if self.app and hasattr(self.app, 'root'):
            self.app.stop_recording()
    
    def run(self):
        if self.running:
            return
        
        self.running = True
        
        
        menu = pystray.Menu(
            pystray.MenuItem("Meeting Assistant", None, enabled=False),
            pystray.Menu.SEPARATOR,
            pystray.MenuItem("▶ Start Recording", self._on_start_recording),
            pystray.MenuItem("⏹ Stop Recording", self._on_stop_recording),
            pystray.Menu.SEPARATOR,
            pystray.MenuItem("📂 Show", self._on_show),
            pystray.MenuItem("❌ Quit", self._on_quit)
        )
         
        self.icon = pystray.Icon(
            "meeting_assistant",
            self._create_icon_image(),
            "Meeting Assistant",
            menu
        )
        
        self.icon.run()
        
    def stop(self):
        self.running = False
        if self.icon:
            self.icon.stop()
        