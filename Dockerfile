FROM php:8.3-cli

# pdo_sqlite et fileinfo sont déjà compilés dans l'image officielle.
# GD et exif (extensions officielles de PHP, pas des dépendances Composer), pour les photos envoyées (D21) :
# exif lit le sens de la photo de téléphone, GD la redresse et la ré-encode (EXIF et position GPS supprimés).
# Les bibliothèques système donnent à GD le JPEG, le PNG et le WebP.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libjpeg62-turbo-dev libpng-dev libwebp-dev \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" gd exif \
    && rm -rf /var/lib/apt/lists/*

# Pas de TZ ici : le fuseau est fixé à un seul endroit, backend/bootstrap.php.

WORKDIR /app
COPY backend/ backend/
COPY frontend/ frontend/
COPY database/ database/

# Dossier du fichier SQLite et des photos (D21), monté en volume par docker-compose.yml.
RUN mkdir -p database/data

EXPOSE 8000

# Si l'initialisation de la base échoue (ou si init.php manque), le conteneur s'arrête.
CMD ["sh", "-c", "php database/init.php || { echo 'ERREUR : initialisation de la base impossible, arrêt du conteneur.' >&2; exit 1; }; exec php -S 0.0.0.0:8000 -t backend/public backend/public/index.php"]
