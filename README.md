# 🎯 Advertising Agent

Автоматический анализатор сайтов с генерацией рекламных постов на базе ИИ.

## ⚡ Быстрый старт

### Локальная разработка:
```bash
docker-compose up -d
```
- Backend: http://localhost:8010
- Frontend: http://localhost:5173

### Production деплой:
```bash
# 1. Настройте elena1204 на ваш Docker Hub username в файлах
# 2. Деплой на Docker Hub
./deploy.sh

# 3. На сервере
docker-compose -f docker-compose.prod.yml up -d
./setup-cron.sh  # автообновления каждый час
```

## 🏗️ Архитектура

- **Backend:** FastAPI + LLM интеграция
- **Frontend:** React + Vite + Tailwind
- **Деплой:** Docker + автоматические обновления

## 📚 Документация

Подробное руководство: [DEPLOYMENT.md](DEPLOYMENT.md)

## 🔧 Основные файлы

- `docker-compose.yml` - локальная разработка
- `docker-compose.prod.yml` - production
- `deploy.sh` - деплой на Docker Hub
- `update-containers.sh` - автообновления
- `setup-cron.sh` - настройка cron

---

**🚀 Готов к работе из коробки!**
