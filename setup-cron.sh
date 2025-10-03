#!/bin/bash

# ============================================================================
# Скрипт настройки cron job для автоматического обновления контейнеров
# ============================================================================
# Добавляет задачу в crontab для запуска update-containers.sh каждый час
# ============================================================================

set -e

# ============================================================================
# КОНФИГУРАЦИЯ - ИЗМЕНИТЕ ПОД ВАШИ НУЖДЫ
# ============================================================================

# Абсолютный путь к проекту - ОБЯЗАТЕЛЬНО ИЗМЕНИТЕ
PROJECT_PATH="/path/to/your/advertising-agent"

# Абсолютный путь к скрипту обновления
UPDATE_SCRIPT="$PROJECT_PATH/update-containers.sh"

# Расписание cron (каждый час в 0 минут)
# Формат: минута час день_месяца месяц день_недели
# Примеры:
# "0 * * * *"     - каждый час
# "0 */2 * * *"   - каждые 2 часа  
# "30 */6 * * *"  - каждые 6 часов в 30 минут
# "0 2 * * *"     - каждый день в 2:00
CRON_SCHEDULE="0 * * * *"

# Описание задачи
CRON_COMMENT="# Автоматическое обновление контейнеров Advertising Agent"

# ============================================================================
# ФУНКЦИИ
# ============================================================================

# Функция логирования
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

# Функция проверки cron
check_cron() {
    if ! command -v crontab &> /dev/null; then
        log "ERROR: crontab не установлен!"
        exit 1
    fi
}

# Функция проверки файлов
check_files() {
    if [[ ! -f "$UPDATE_SCRIPT" ]]; then
        log "ERROR: Скрипт $UPDATE_SCRIPT не найден!"
        log "Убедитесь, что путь PROJECT_PATH указан правильно"
        exit 1
    fi
    
    # Делаем скрипт исполняемым
    chmod +x "$UPDATE_SCRIPT"
    log "Права на выполнение установлены для $UPDATE_SCRIPT"
}

# Функция добавления cron задачи
setup_cron() {
    local temp_cron=$(mktemp)
    
    # Получаем текущий crontab
    crontab -l > "$temp_cron" 2>/dev/null || true
    
    # Проверяем, не существует ли уже такая задача
    if grep -q "$UPDATE_SCRIPT" "$temp_cron"; then
        log "WARNING: Задача для $UPDATE_SCRIPT уже существует в crontab"
        log "Удаляем старую задачу..."
        
        # Удаляем старые записи
        grep -v "$UPDATE_SCRIPT" "$temp_cron" > "${temp_cron}.new" || true
        mv "${temp_cron}.new" "$temp_cron"
    fi
    
    # Добавляем новую задачу
    echo "" >> "$temp_cron"
    echo "$CRON_COMMENT" >> "$temp_cron"
    echo "$CRON_SCHEDULE $UPDATE_SCRIPT >> $PROJECT_PATH/cron.log 2>&1" >> "$temp_cron"
    
    # Устанавливаем новый crontab
    crontab "$temp_cron"
    
    # Удаляем временный файл
    rm "$temp_cron"
    
    log "Cron задача успешно добавлена"
}

# Функция проверки cron задачи
verify_cron() {
    log "Проверка установленной cron задачи..."
    echo ""
    echo "=== ТЕКУЩИЙ CRONTAB ==="
    crontab -l | grep -A1 -B1 "$UPDATE_SCRIPT" || {
        log "ERROR: Задача не найдена в crontab!"
        return 1
    }
    echo "========================"
    echo ""
}

# ============================================================================
# ОСНОВНАЯ ЛОГИКА
# ============================================================================

log "Настройка cron job для автоматического обновления контейнеров"

# Проверяем наличие cron
log "Проверка cron..."
check_cron

# Проверяем файлы
log "Проверка файлов..."
check_files

# Настраиваем cron
log "Настройка cron задачи..."
setup_cron

# Проверяем результат
verify_cron

# Показываем информацию
log "=== НАСТРОЙКА ЗАВЕРШЕНА ==="
echo ""
echo "✅ Cron job успешно настроен!"
echo ""
echo "📋 Параметры:"
echo "   📅 Расписание: $CRON_SCHEDULE (каждый час)"
echo "   📁 Проект: $PROJECT_PATH"
echo "   🔧 Скрипт: $UPDATE_SCRIPT"
echo "   📝 Логи: $PROJECT_PATH/cron.log"
echo ""
echo "🔧 Полезные команды:"
echo "   Просмотр crontab:     crontab -l"
echo "   Редактирование:       crontab -e"
echo "   Удаление crontab:     crontab -r"
echo "   Просмотр логов:       tail -f $PROJECT_PATH/cron.log"
echo "   Статус cron:          systemctl status cron"
echo ""
echo "⚠️  ВАЖНО:"
echo "   1. Убедитесь, что PROJECT_PATH в update-containers.sh указан правильно"
echo "   2. Проверьте, что Docker Hub username настроен корректно"
echo "   3. Первый запуск произойдет в следующий час"
echo ""

log "Настройка cron завершена успешно!"
