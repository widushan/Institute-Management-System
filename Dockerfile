# =============================================================================
# Stage 1: Build React + TypeScript + Tailwind CSS v4 frontend bundle with Vite
# =============================================================================
FROM node:22-alpine AS frontend

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public

RUN npm run build

# =============================================================================
# Stage 2: Production PHP 8.2 + Apache image for Render + TiDB Cloud
# =============================================================================
FROM php:8.2-apache-bookworm

# Install required PHP extensions (including intl for Filament & gd for images) + CA certs for TiDB TLS
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    unzip \
    libicu-dev \
    libzip-dev \
    libpng-dev \
    libjpeg62-turbo-dev \
    libwebp-dev \
    libfreetype6-dev \
    libonig-dev \
    && update-ca-certificates \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql intl zip gd bcmath mbstring exif opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Install Composer 2
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# PHP production limits (supports 5MB institute logos & 1MB student avatars)
RUN { \
    echo "upload_max_filesize=8M"; \
    echo "post_max_size=10M"; \
    echo "memory_limit=256M"; \
    echo "max_execution_time=60"; \
    echo "expose_php=Off"; \
} > /usr/local/etc/php/conf.d/instivra.ini

WORKDIR /var/www/html

# Copy Laravel application files & prepare writable cache/storage directories
COPY . /var/www/html
RUN rm -f /var/www/html/public/hot \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

# Install production PHP dependencies & publish Filament assets
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist

# Copy compiled React/Vite frontend assets from Stage 1
COPY --from=frontend /app/public/build /var/www/html/public/build

# Configure Apache vhost and container entrypoint (strip Windows CRLF line endings)
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY docker/start.sh /usr/local/bin/start-container
RUN sed -i 's/\r$//' /usr/local/bin/start-container \
    && chmod +x /usr/local/bin/start-container \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

EXPOSE 10000

CMD ["/usr/local/bin/start-container"]
