#!/bin/bash

# Setup PM2 auto-start on Linux/Mac
# Run with: bash scripts/setup-autostart-linux.sh

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "Project directory: $PROJECT_DIR"

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "Installing PM2 globally..."
    npm install -g pm2
fi

# Setup PM2 to start on boot
echo "Setting up PM2 auto-start..."
pm2 startup

# Create desktop entry for Linux
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    DESKTOP_DIR="$HOME/.local/share/applications"
    mkdir -p "$DESKTOP_DIR"
    
    cat > "$DESKTOP_DIR/homeopms.desktop" << EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=HomeoPMS
Comment=Homeopathic Patient Management System
Exec=bash -c 'cd "$PROJECT_DIR" && pm2 start ecosystem.config.js && sleep 3 && xdg-open http://localhost:3000'
Icon=utilities-terminal
Terminal=false
Categories=Utility;
EOF
    
    chmod +x "$DESKTOP_DIR/homeopms.desktop"
    echo "Desktop entry created at: $DESKTOP_DIR/homeopms.desktop"
    
    # Create desktop shortcut
    cp "$DESKTOP_DIR/homeopms.desktop" "$HOME/Desktop/HomeoPMS.desktop" 2>/dev/null || true
    chmod +x "$HOME/Desktop/HomeoPMS.desktop" 2>/dev/null || true
fi

# Create Mac app launcher if on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    APPS_DIR="$HOME/Applications"
    mkdir -p "$APPS_DIR"
    
    cat > "$APPS_DIR/HomeoPMS.command" << EOF
#!/bin/bash
cd "$PROJECT_DIR"
pm2 start ecosystem.config.js
sleep 3
open http://localhost:3000
EOF
    
    chmod +x "$APPS_DIR/HomeoPMS.command"
    echo "Mac launcher created at: $APPS_DIR/HomeoPMS.command"
fi

# Save PM2 process list
echo "Saving PM2 process list..."
cd "$PROJECT_DIR"
pm2 save

echo "Setup complete!"
echo "PM2 will auto-start on system reboot"
echo "Click the HomeoPMS shortcut to start the application"
