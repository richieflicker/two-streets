# Two streets, two worlds (self-hosted)

## Run locally
    npm install && npm start        # http://localhost:8787

## Deploy on the VPS
1. Point a subdomain's DNS A record at the server.
2. Upload this folder, then: `docker compose up -d --build`
3. Copy `nginx.conf` into your Nginx sites, set the domain, reload.
4. `certbot --nginx -d your.subdomain`

## Play
Send friends the URL. For a private group add `?room=anyname` and share that full link.

## Limits
- No accounts or saved games; reloading starts a new life.
- Game rules run in each browser, so a player can cheat. Fine for friends.
