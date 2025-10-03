# 🚀 Руководство по деплою Advertising Agent

Полное руководство по развертыванию проекта с автоматическими обновлениями через Docker Hub.

## 📋 Содержание

1. [Быстрый старт](#быстрый-старт)
2. [Первоначальная настройка](#первоначальная-настройка)
3. [Деплой на Docker Hub](#деплой-на-docker-hub)
4. [Автоматические обновления](#автоматические-обновления)
5. [Мониторинг и логи](#мониторинг-и-логи)
6. [Устранение неполадок](#устранение-неполадок)

## ⚡ Быстрый старт

### Для разработчика (публикация образов):

```bash
# 1. Настройка конфигурации
nano deploy.sh  # Измените DOCKER_HUB_USER на ваш username

# 2. Авторизация в Docker Hub
docker login

# 3. Деплой
chmod +x deploy.sh
./deploy.sh v1.0.0  # или ./deploy.sh для latest
```

### Для сервера (запуск контейнеров):

```bash
# 1. Настройка конфигурации
nano update-containers.sh  # Измените PROJECT_PATH и DOCKER_HUB_USER

# 2. Первый запуск
docker-compose -f docker-compose.prod.yml up -d

# 3. Настройка автообновлений
chmod +x setup-cron.sh update-containers.sh
./setup-cron.sh
```

---

## 🔧 Первоначальная настройка

### 1. Настройка Docker Hub username

В **ВСЕХ** следующих файлах замените `elena1204` на ваш Docker Hub username:

- `deploy.sh` → строка `DOCKER_HUB_USER="elena1204"`
- `update-containers.sh` → строка `DOCKER_HUB_USER="elena1204"`
- `docker-compose.prod.yml` → строки `image: elena1204/backend:latest` и `image: elena1204/frontend:latest`

### 2. Настройка путей на сервере

В файле `update-containers.sh` и `setup-cron.sh` измените:

```bash
PROJECT_PATH="/path/to/your/advertising-agent"
```

На абсолютный путь к вашему проекту, например:

```bash
PROJECT_PATH="/home/user/advertising-agent"
```

### 3. Настройка портов (опционально)

В `docker-compose.prod.yml` можете изменить порты:

```yaml
ports:
  - "8010:8010"  # backend: хост_порт:контейнер_порт
  - "5173:5173"  # frontend: хост_порт:контейнер_порт
```

---

## 🐳 Деплой на Docker Hub

### Подготовка

1. **Авторизация в Docker Hub:**
   ```bash
   docker login
   ```

2. **Настройка скрипта деплоя:**
   ```bash
   chmod +x deploy.sh
   nano deploy.sh  # Проверьте DOCKER_HUB_USER
   ```

### Деплой

```bash
# Деплой с тегом latest
./deploy.sh

# Деплой с версией
./deploy.sh v1.0.0
./deploy.sh v2.1.3
```

### Что происходит при деплое:

1. ✅ Проверка Docker и авторизации
2. 🔨 Сборка backend образа из `Backend-Dockerfile`
3. 🔨 Сборка frontend образа из `frontend/Dockerfile`
4. 📤 Отправка образов на Docker Hub
5. 🧹 Очистка локальных неиспользуемых образов
6. 📋 Вывод информации и ссылок

---

## 🔄 Автоматические обновления

### Настройка на сервере

1. **Скопируйте файлы на сервер:**
   ```bash
   scp docker-compose.prod.yml user@server:/path/to/project/
   scp update-containers.sh user@server:/path/to/project/
   scp setup-cron.sh user@server:/path/to/project/
   ```

2. **Настройте пути:**
   ```bash
   nano update-containers.sh  # PROJECT_PATH и DOCKER_HUB_USER
   nano setup-cron.sh        # PROJECT_PATH
   ```

3. **Установите права:**
   ```bash
   chmod +x update-containers.sh setup-cron.sh
   ```

4. **Настройте cron:**
   ```bash
   ./setup-cron.sh
   ```

### Первый запуск контейнеров

```bash
# Скачивание образов и запуск
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d

# Проверка статуса
docker-compose -f docker-compose.prod.yml ps
```

### Как работают автообновления

**Каждый час cron запускает `update-containers.sh`, который:**

1. 🔍 Проверяет наличие новых версий на Docker Hub
2. 📥 Скачивает новые образы (если есть)
3. 🔄 Перезапускает контейнеры с новыми образами
4. 🧹 Удаляет старые неиспользуемые образы
5. 📝 Записывает подробные логи

---

## 📊 Мониторинг и логи

### Просмотр логов

```bash
# Логи автообновлений
tail -f /path/to/project/update.log

# Логи cron
tail -f /path/to/project/cron.log

# Логи контейнеров
docker-compose -f docker-compose.prod.yml logs -f
docker-compose -f docker-compose.prod.yml logs backend
docker-compose -f docker-compose.prod.yml logs frontend
```

### Мониторинг контейнеров

```bash
# Статус контейнеров
docker-compose -f docker-compose.prod.yml ps

# Использование ресурсов
docker stats advertising_backend advertising_frontend

# Health check
curl http://localhost:8010/health
curl http://localhost:5173
```

### Управление cron

```bash
# Просмотр задач cron
crontab -l

# Редактирование задач
crontab -e

# Удаление всех задач
crontab -r

# Статус службы cron
systemctl status cron
```

---

## 🔧 Устранение неполадок

### Проблема: Контейнеры не запускаются

**Решение:**
```bash
# Проверить логи
docker-compose -f docker-compose.prod.yml logs

# Проверить образы
docker images | grep elena1204

# Принудительный pull
docker-compose -f docker-compose.prod.yml pull
```

### Проблема: Автообновления не работают

**Решение:**
```bash
# Проверить cron
crontab -l | grep update-containers

# Проверить логи cron
tail -20 /path/to/project/cron.log

# Запустить скрипт вручную
./update-containers.sh

# Проверить права
ls -la update-containers.sh
```

### Проблема: Ошибки авторизации Docker Hub

**Решение:**
```bash
# Повторная авторизация
docker login

# Проверить авторизацию
docker info | grep Username

# Проверить образы на Docker Hub
docker search elena1204/backend
```

### Проблема: Порты заняты

**Решение:**
```bash
# Найти процесс, использующий порт
lsof -i :8010
lsof -i :5173

# Изменить порты в docker-compose.prod.yml
nano docker-compose.prod.yml
```

### Проблема: Недостаточно места на диске

**Решение:**
```bash
# Очистка Docker
docker system prune -af

# Удаление старых образов
docker image prune -af

# Удаление неиспользуемых томов
docker volume prune -f
```

---

## 📝 Настройка расписания cron

По умолчанию обновления проверяются каждый час. Для изменения отредактируйте `setup-cron.sh`:

```bash
# Каждый час (по умолчанию)
CRON_SCHEDULE="0 * * * *"

# Каждые 2 часа
CRON_SCHEDULE="0 */2 * * *"

# Каждые 6 часов в 30 минут
CRON_SCHEDULE="30 */6 * * *"

# Каждый день в 2:00
CRON_SCHEDULE="0 2 * * *"

# Каждые 10 минут (для тестирования)
CRON_SCHEDULE="*/10 * * * *"
```

---

## 🔗 Полезные ссылки

- **Docker Hub репозиторий:** https://hub.docker.com/u/elena1204
- **Docker Compose документация:** https://docs.docker.com/compose/
- **Cron формат:** https://crontab.guru/

---

## ✅ Чеклист деплоя

### Разработчик:
- [ ] Изменил `DOCKER_HUB_USER` во всех файлах
- [ ] Выполнил `docker login`
- [ ] Запустил `./deploy.sh`
- [ ] Проверил образы на Docker Hub

### Администратор сервера:
- [ ] Скопировал файлы на сервер
- [ ] Настроил `PROJECT_PATH` в скриптах
- [ ] Установил права на выполнение
- [ ] Запустил `./setup-cron.sh`
- [ ] Проверил первый запуск контейнеров
- [ ] Настроил мониторинг логов

---

**🎉 Готово! Ваш проект автоматически обновляется каждый час!**
