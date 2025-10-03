#!/bin/bash

# ============================================================================
# Скрипт деплоя проекта Advertising Agent на Docker Hub
# ============================================================================
# Использование: ./deploy.sh [version]
# Пример: ./deploy.sh v1.0.0 или ./deploy.sh (использует latest)
# ============================================================================

set -e  # Остановка при любой ошибке

# ============================================================================
# КОНФИГУРАЦИЯ - ИЗМЕНИТЕ ПОД ВАШИ НУЖДЫ
# ============================================================================

# Docker Hub username - ОБЯЗАТЕЛЬНО ИЗМЕНИТЕ
DOCKER_HUB_USER="elena1204"

# Имена образов
BACKEND_IMAGE="$DOCKER_HUB_USER/backend"
FRONTEND_IMAGE="$DOCKER_HUB_USER/frontend"

# Версия (по умолчанию latest)
VERSION=${1:-latest}

# Пути к Dockerfile'ам
BACKEND_DOCKERFILE="Backend-Dockerfile"
FRONTEND_DOCKERFILE="frontend/Dockerfile"

# Контексты сборки
BACKEND_CONTEXT="."
FRONTEND_CONTEXT="./frontend"

# ============================================================================
# ФУНКЦИИ
# ============================================================================

# Функция логирования
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

# Функция проверки Docker
check_docker() {
    if ! command -v docker &> /dev/null; then
        log "ERROR: Docker не установлен!"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log "ERROR: Docker daemon не запущен!"
        exit 1
    fi
}

# Функция проверки авторизации Docker Hub
check_docker_login() {
    if ! docker info | grep -q "Username: $DOCKER_HUB_USER"; then
        log "WARNING: Не авторизованы в Docker Hub как $DOCKER_HUB_USER"
        log "Выполните: docker login"
        read -p "Продолжить без авторизации? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
}

# Функция сборки образа
build_image() {
    local image_name=$1
    local dockerfile=$2
    local context=$3
    local full_image="$image_name:$VERSION"
    
    log "Сборка образа $full_image..."
    
    # Сборка с кешированием
    docker build \
        -f "$dockerfile" \
        -t "$full_image" \
        --build-arg BUILDKIT_INLINE_CACHE=1 \
        "$context"
    
    # Также тегируем как latest если версия не latest
    if [ "$VERSION" != "latest" ]; then
        docker tag "$full_image" "$image_name:latest"
        log "Создан тег $image_name:latest"
    fi
    
    log "Образ $full_image успешно собран"
}

# Функция пуша образа
push_image() {
    local image_name=$1
    local full_image="$image_name:$VERSION"
    
    log "Отправка образа $full_image на Docker Hub..."
    
    # Пуш версии
    docker push "$full_image"
    
    # Пуш latest если версия не latest
    if [ "$VERSION" != "latest" ]; then
        docker push "$image_name:latest"
        log "Отправлен тег $image_name:latest"
    fi
    
    log "Образ $full_image успешно отправлен"
}

# ============================================================================
# ОСНОВНАЯ ЛОГИКА
# ============================================================================

log "Начало деплоя версии $VERSION"

# Проверка Docker
log "Проверка Docker..."
check_docker

# Проверка авторизации
log "Проверка авторизации Docker Hub..."
check_docker_login

# Сборка backend образа
log "=== СБОРКА BACKEND ==="
build_image "$BACKEND_IMAGE" "$BACKEND_DOCKERFILE" "$BACKEND_CONTEXT"

# Сборка frontend образа
log "=== СБОРКА FRONTEND ==="
build_image "$FRONTEND_IMAGE" "$FRONTEND_DOCKERFILE" "$FRONTEND_CONTEXT"

# Отправка образов на Docker Hub
log "=== ОТПРАВКА НА DOCKER HUB ==="
push_image "$BACKEND_IMAGE"
push_image "$FRONTEND_IMAGE"

# Очистка неиспользуемых образов
log "=== ОЧИСТКА ==="
docker image prune -f
log "Неиспользуемые образы удалены"

# Вывод информации об образах
log "=== РЕЗУЛЬТАТ ==="
echo ""
echo "✅ Образы успешно опубликованы на Docker Hub:"
echo "   🔧 Backend:  $BACKEND_IMAGE:$VERSION"
echo "   🌐 Frontend: $FRONTEND_IMAGE:$VERSION"
echo ""
echo "📋 Команды для запуска:"
echo "   docker-compose -f docker-compose.prod.yml pull"
echo "   docker-compose -f docker-compose.prod.yml up -d"
echo ""
echo "🔗 Docker Hub URLs:"
echo "   https://hub.docker.com/r/$DOCKER_HUB_USER/backend"
echo "   https://hub.docker.com/r/$DOCKER_HUB_USER/frontend"

log "Деплой завершен успешно!"
