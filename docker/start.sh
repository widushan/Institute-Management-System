#!/usr/bin/env bash
set -e

PORT="${PORT:-10000}"

# Bind Apache dynamically to Render's $PORT
sed -i "s/^Listen .*/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]\+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

cd /var/www/html

# Ensure Vite dev hot file is never present in production
rm -f public/hot

# Ensure storage directories & public symlink exist
mkdir -p storage/framework/cache/data \
         storage/framework/sessions \
         storage/framework/views \
         storage/logs \
         storage/app/public \
         bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache
chmod -R 775 storage bootstrap/cache

php artisan storage:link --force || true

# Cache Laravel config, routes, and views for fast production boot
php artisan config:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Run any pending database migrations safely against TiDB Cloud
php artisan migrate --force || echo "Warning: php artisan migrate skipped or failed; check DB env vars."

exec apache2-foreground
