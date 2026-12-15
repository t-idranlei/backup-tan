#!/usr/bin/env bash
# One-time install of EquiSpring on eqs-pccfinder2. Run: sudo bash deploy/install.sh
# Re-running it is safe; use deploy/redeploy.sh for routine code updates.
set -euo pipefail
APP=/var/www/html/EquiSpring
VHOST=/etc/apache2/sites-enabled/000-default.conf
LINE="    Include $APP/deploy/apache-equispring.conf"

# The SPA must be built before Apache can serve it (frontend/dist is gitignored).
if [ ! -f "$APP/frontend/dist/index.html" ]; then
  echo "frontend/dist is missing — run: cd $APP/frontend && npm ci && npm run build" >&2
  exit 1
fi

# www-data runs the API: it must read backend/.env and write uploads/.
chgrp www-data "$APP/backend/.env" && chmod 640 "$APP/backend/.env"
mkdir -p "$APP/backend/uploads"/{photos,signatures,qrcodes}
chown -R www-data:www-data "$APP/backend/uploads" && chmod -R 770 "$APP/backend/uploads"

install -m 644 "$APP/deploy/equispring-backend.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now equispring-backend

a2enmod proxy proxy_http rewrite headers >/dev/null

if ! grep -qF "apache-equispring.conf" "$VHOST"; then
  cp "$VHOST" "$VHOST.bak.$(date +%Y%m%d%H%M%S)"
  sed -i "\#apache-claimsocr.conf#a\\$LINE" "$VHOST"
fi
apache2ctl configtest
systemctl reload apache2

sleep 2
curl -fsS http://127.0.0.1/EquiSpring/api/health && echo && echo "EquiSpring is live at http://10.11.1.135/EquiSpring/"
