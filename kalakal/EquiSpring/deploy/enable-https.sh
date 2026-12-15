#!/usr/bin/env bash
# Enable HTTPS for EquiSpring so the camera (getUserMedia) works.
# Idempotent: safe to re-run. Validates config and rolls back on failure.
#
#   sudo bash /var/www/html/EquiSpring/deploy/enable-https.sh
#
set -euo pipefail

DOMAIN=dio.equicomservices.com
IP=10.11.1.135
CERTDIR=/etc/ssl/equispring
VHOST80=/etc/apache2/sites-enabled/000-default.conf
REPO=/var/www/html/EquiSpring
STAMP=$(date +%Y%m%d%H%M%S)

[ "$(id -u)" -eq 0 ] || { echo "Run me with sudo." >&2; exit 1; }

echo "==> 1/6  Enabling apache modules (ssl, rewrite, headers, proxy)"
a2enmod ssl rewrite headers proxy proxy_http >/dev/null

echo "==> 2/6  Generating self-signed certificate for $DOMAIN"
if [ -f "$CERTDIR/$DOMAIN.crt" ]; then
    echo "    cert already exists, keeping it (delete $CERTDIR to regenerate)"
else
    install -d -m 0755 "$CERTDIR"
    # SANs matter: modern browsers ignore CN entirely. Include the hostname,
    # the short name, and the LAN IP so any of them validate.
    openssl req -x509 -nodes -newkey rsa:2048 -sha256 -days 825 \
        -keyout "$CERTDIR/$DOMAIN.key" \
        -out    "$CERTDIR/$DOMAIN.crt" \
        -subj   "/C=PH/O=Equicom Services/CN=$DOMAIN" \
        -addext "subjectAltName=DNS:$DOMAIN,DNS:eqs-pccfinder2,IP:$IP" \
        -addext "basicConstraints=critical,CA:TRUE" \
        -addext "keyUsage=digitalSignature,keyEncipherment,keyCertSign" \
        -addext "extendedKeyUsage=serverAuth" 2>/dev/null
    chmod 0600 "$CERTDIR/$DOMAIN.key"
    chmod 0644 "$CERTDIR/$DOMAIN.crt"
    echo "    created $CERTDIR/$DOMAIN.crt (valid 825 days)"
fi

echo "==> 3/6  Installing the :443 vhost"
cp "$REPO/deploy/apache-equispring-ssl.conf" /etc/apache2/sites-available/equispring-ssl.conf
a2ensite equispring-ssl >/dev/null

echo "==> 4/6  Pointing the :80 vhost at the redirect stub"
cp -a "$VHOST80" "$VHOST80.bak.$STAMP"
echo "    backup: $VHOST80.bak.$STAMP"
if grep -q 'apache-equispring-http-redirect.conf' "$VHOST80"; then
    echo "    already switched, nothing to do"
else
    sed -i 's#Include /var/www/html/EquiSpring/deploy/apache-equispring.conf#Include /var/www/html/EquiSpring/deploy/apache-equispring-http-redirect.conf#' "$VHOST80"
    grep -q 'apache-equispring-http-redirect.conf' "$VHOST80" \
        || { echo "    !! Include line not found; restoring backup" >&2; cp -a "$VHOST80.bak.$STAMP" "$VHOST80"; exit 1; }
fi

echo "==> 5/6  Updating backend CORS origin to https"
ENVF="$REPO/backend/.env"
if grep -q '^CLIENT_URL=http://' "$ENVF" 2>/dev/null; then
    cp -a "$ENVF" "$ENVF.bak.$STAMP"
    sed -i 's#^CLIENT_URL=http://#CLIENT_URL=https://#'   "$ENVF"
    sed -i 's#^FRONTEND_URL=http://#FRONTEND_URL=https://#' "$ENVF"
    echo "    updated (backup: $ENVF.bak.$STAMP)"
    RESTART_BACKEND=1
else
    echo "    already https, skipping"
    RESTART_BACKEND=0
fi

echo "==> 6/6  Validating config and reloading"
if ! apache2ctl configtest 2>&1 | tee /tmp/equispring-configtest.log | grep -q 'Syntax OK'; then
    echo "!! configtest FAILED — rolling back the :80 vhost, apache NOT reloaded" >&2
    cat /tmp/equispring-configtest.log >&2
    cp -a "$VHOST80.bak.$STAMP" "$VHOST80"
    a2dissite equispring-ssl >/dev/null
    exit 1
fi
systemctl reload apache2
[ "$RESTART_BACKEND" -eq 1 ] && systemctl restart equispring-backend && echo "    backend restarted"

echo
echo "Done. Open  https://$DOMAIN/EquiSpring/"
echo "You will get a one-time certificate warning until $CERTDIR/$DOMAIN.crt"
echo "is pushed to client trust stores. Accept it, then the camera will work."
