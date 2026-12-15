#!/usr/bin/env bash
# Routine redeploy after a git pull. Run: sudo bash deploy/redeploy.sh
set -euo pipefail
APP=/var/www/html/EquiSpring

# Build as the repo owner, not root, so node_modules/dist stay owned by webadmin.
sudo -u webadmin bash -c "cd $APP/frontend && npm ci && npm run build"
sudo -u webadmin bash -c "cd $APP/backend  && npm ci --omit=dev"

systemctl restart equispring-backend
sleep 2
curl -fsS http://127.0.0.1/EquiSpring/api/health && echo && echo "EquiSpring redeployed."
