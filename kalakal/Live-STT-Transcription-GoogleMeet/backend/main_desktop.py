import threading
from gui.overlay import FloatingOverlay
from gui.tray import SystemTray

def main():
    
    app = FloatingOverlay()
    
    tray = SystemTray(app)
    tray_thread = threading.Thread(target=tray.run, daemon=True)
    tray_thread.start()
    
    app.run()
    
if __name__ == "__main__":
    main()