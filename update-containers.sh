#!/bin/bash

# ============================================================================
# Скрипт автоматического обновления контейнеров Advertising Agent
# ============================================================================
# Проверяет новые версии на Docker Hub и обновляет контейнеры при необходимости
# Запускается через cron каждый час
# ============================================================================

set -e  # Остановка при любой ошибке

# ============================================================================
# КОНФИГУРАЦИЯ - ИЗМЕНИТЕ ПОД ВАШИ НУЖДЫ
# ============================================================================

# Docker Hub username - ОБЯЗАТЕЛЬНО ИЗМЕНИТЕ
DOCKER_HUB_USER="elena1204"

# Имена образов
BACKEND_IMAGE="$DOCKER_HUB_USER/backend:latest"
FRONTEND_IMAGE="$DOCKER_HUB_USER/frontend:latest"

# Путь к docker-compose файлу - ИЗМЕНИТЕ ПРИ НЕОБХОДИМОСТИ
COMPOSE_FILE="docker-compose.prod.yml"

# Путь к проекту - ИЗМЕНИТЕ НА АБСОЛЮТНЫЙ ПУТЬ К ВАШЕМУ ПРОЕКТУ
PROJECT_PATH="/path/to/your/advertising-agent"

# Файл логов - ИЗМЕНИТЕ ПРИ НЕОБХОДИМОСТИ
LOG_FILE="$PROJECT_PATH/update.log"

# Максимальный размер лог файла (в байтах)
MAX_LOG_SIZE=10485760  # 10MB

# ============================================================================
# ФУНКЦИИ
# ============================================================================

# Функция логирования с ротацией логов
log() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    local message="[$timestamp] $1"
    
    echo "$message"
    echo "$message" >> "$LOG_FILE"
    
    # Ротация логов при превышении размера
    if [[ -f "$LOG_FILE" && $(stat -f%z "$LOG_FILE" 2>/dev/null || stat -c%s "$LOG_FILE" 2>/dev/null) -gt $MAX_LOG_SIZE ]]; then
        mv "$LOG_FILE" "${LOG_FILE}.old"
        echo "[$timestamp] Лог файл ротирован" >> "$LOG_FILE"
    fi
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

# Функция получения digest образа с Docker Hub
get_remote_digest() {
    local image=$1
    local digest
    
    # Получаем digest с Docker Hub через API
    digest=$(docker manifest inspect "$image" 2>/dev/null | grep -o '"digest":"sha256:[^"]*' | cut -d'"' -f4)
    
    if [[ -z "$digest" ]]; then
        # Fallback: пробуем через docker pull --dry-run (не всегда работает)
        digest=$(docker inspect --format='{{index .RepoDigests 0}}' "$image" 2>/dev/null | cut -d'@' -f2)
    fi
    
    echo "$digest"
}

# Функция получения digest локального образа
get_local_digest() {
    local image=$1
    local digest
    
    # Получаем digest локального образа
    digest=$(docker inspect --format='{{index .RepoDigests 0}}' "$image" 2>/dev/null | cut -d'@' -f2)
    
    if [[ -z "$digest" ]]; then
        # Если нет RepoDigests, используем Id образа
        digest=$(docker inspect --format='{{.Id}}' "$image" 2>/dev/null)
    fi
    
    echo "$digest"
}

# Функция проверки обновлений образа
check_image_updates() {
    local image=$1
    local image_name=$(echo "$image" | cut -d':' -f1)
    
    log "Проверка обновлений для $image..."
    
    # Проверяем, существует ли образ локально
    if ! docker inspect "$image" &> /dev/null; then
        log "Образ $image не найден локально, требуется первичное скачивание"
        return 0  # Нужно обновление
    fi
    
    # Получаем информацию о новой версии
    log "Получение информации о новой версии $image..."
    if ! docker manifest inspect "$image" &> /dev/null; then
        log "WARNING: Не удалось получить информацию о $image с Docker Hub"
        return 1  # Обновление не нужно
    fi
    
    # Получаем digest'ы
    local remote_digest=$(get_remote_digest "$image")
    local local_digest=$(get_local_digest "$image")
    
    log "Локальный digest: ${local_digest:-'отсутствует'}"
    log "Удаленный digest: ${remote_digest:-'отсутствует'}"
    
    # Сравниваем digest'ы
    if [[ -n "$remote_digest" && -n "$local_digest" && "$remote_digest" != "$local_digest" ]]; then
        log "Найдена новая версия $image"
        return 0  # Нужно обновление
    elif [[ -z "$remote_digest" || -z "$local_digest" ]]; then
        log "Не удалось сравнить версии, принудительное обновление $image"
        return 0  # Нужно обновление
    else
        log "Образ $image актуален"
        return 1  # Обновление не нужно
    fi
}

# Функция обновления образа
update_image() {
    local image=$1
    
    log "Скачивание новой версии $image..."
    
    # Скачиваем новую версию
    if docker pull "$image"; then
        log "Образ $image успешно обновлен"
        return 0
    else
        log "ERROR: Не удалось скачать $image"
        return 1
    fi
}

# Функция перезапуска контейнеров
restart_containers() {
    log "Перезапуск контейнеров..."
    
    # Переходим в директорию проекта
    cd "$PROJECT_PATH" || {
        log "ERROR: Не удалось перейти в директорию $PROJECT_PATH"
        exit 1
    }
    
    # Останавливаем контейнеры
    if docker-compose -f "$COMPOSE_FILE" down; then
        log "Контейнеры остановлены"
    else
        log "WARNING: Ошибка при остановке контейнеров"
    fi
    
    # Запускаем контейнеры с новыми образами
    if docker-compose -f "$COMPOSE_FILE" up -d; then
        log "Контейнеры запущены с новыми образами"
        
        # Ждем запуска и проверяем статус
        sleep 10
        docker-compose -f "$COMPOSE_FILE" ps
        
        return 0
    else
        log "ERROR: Не удалось запустить контейнеры"
        return 1
    fi
}

# Функция очистки старых образов
cleanup_old_images() {
    log "Очистка старых неиспользуемых образов..."
    
    # Удаляем неиспользуемые образы
    if docker image prune -f; then
        log "Старые образы удалены"
    else
        log "WARNING: Ошибка при очистке образов"
    fi
}

# ============================================================================
# ОСНОВНАЯ ЛОГИКА
# ============================================================================

# Создаем лог файл если не существует
mkdir -p "$(dirname "$LOG_FILE")"
touch "$LOG_FILE"

log "=== НАЧАЛО ПРОВЕРКИ ОБНОВЛЕНИЙ ==="

# Проверка Docker
check_docker

# Флаги для отслеживания обновлений
backend_updated=false
frontend_updated=false
any_updates=false

# Проверка обновлений backend
log "=== ПРОВЕРКА BACKEND ==="
if check_image_updates "$BACKEND_IMAGE"; then
    if update_image "$BACKEND_IMAGE"; then
        backend_updated=true
        any_updates=true
    fi
else
    log "Backend образ актуален, обновление не требуется"
fi

# Проверка обновлений frontend
log "=== ПРОВЕРКА FRONTEND ==="
if check_image_updates "$FRONTEND_IMAGE"; then
    if update_image "$FRONTEND_IMAGE"; then
        frontend_updated=true
        any_updates=true
    fi
else
    log "Frontend образ актуален, обновление не требуется"
fi

# Перезапуск контейнеров если есть обновления
if [[ "$any_updates" == true ]]; then
    log "=== ПЕРЕЗАПУСК КОНТЕЙНЕРОВ ==="
    if restart_containers; then
        log "Контейнеры успешно обновлены и перезапущены"
    else
        log "ERROR: Ошибка при перезапуске контейнеров"
        exit 1
    fi
    
    # Очистка старых образов
    log "=== ОЧИСТКА ==="
    cleanup_old_images
else
    log "Обновления не найдены, контейнеры остаются без изменений"
fi

# Итоговый отчет
log "=== ИТОГОВЫЙ ОТЧЕТ ==="
log "Backend обновлен: $([ "$backend_updated" == true ] && echo 'ДА' || echo 'НЕТ')"
log "Frontend обновлен: $([ "$frontend_updated" == true ] && echo 'ДА' || echo 'НЕТ')"
log "Общий статус: $([ "$any_updates" == true ] && echo 'ОБНОВЛЕНИЯ ПРИМЕНЕНЫ' || echo 'ОБНОВЛЕНИЙ НЕТ')"

log "=== ПРОВЕРКА ЗАВЕРШЕНА ==="

exit 0
