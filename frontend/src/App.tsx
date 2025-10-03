import React, { useState } from 'react'
import axios from 'axios'
import { motion, AnimatePresence } from 'framer-motion'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8010/llm'
console.log('DEBUG: API_BASE is:', API_BASE)
console.log('DEBUG: VITE_API_BASE env:', import.meta.env.VITE_API_BASE)

type FinalAny = Record<string, any>

type ApiResponse = {
  source_url: string
  steps: string[]
  intermediate_results: string[]
  final: FinalAny | string
  final_advertising_post?: string
  post_length?: number
}

// Translation dictionary for API response keys
const keyTranslations: Record<string, string> = {
  'brief': 'Краткий анализ',
  'website_text': 'Текст сайта',
  'instructions_for_ads': 'Инструкции для рекламы',
  'post_examples': 'Примеры постов',
  'title': 'Заголовок',
  'content': 'Содержание',
  'analysis': 'Анализ',
  'sample posts': 'Примеры постов',
  'sample_posts': 'Примеры постов',
  'summary': 'Краткий обзор',
  'instructions': 'Инструкции',
  'marketing_post_ad_creation': 'Создание рекламных постов',
  'overview': 'Обзор',
  'competitors': 'Конкуренты',
  'customer_acquisition': 'Привлечение клиентов',
  'type': 'Тип',
  'promotional': 'Рекламный',
  'sales_promotion': 'Продвижение продаж',
  'engagement': 'Вовлечение',
  'advertising instructions': 'Инструкции для рекламы',
  'example posts': 'Примеры постов',
  'postinstructions': 'Инструкции для рекламы',
  'exampleposts': 'Примеры постов',
  'call_to_action': 'Призыв к действию',
  'content': 'Содержание',
  'instructions for ad posts': 'Инструкции для рекламных постов',
  'instructionsforadposts': 'Инструкции для рекламных постов',
  'post instructions': 'Инструкции для постов',
  'postinstructions': 'Инструкции для постов',
  'guidelines': 'Руководящие принципы',
  'purchase_options': 'Варианты покупки',
  'purchaseoptions': 'Варианты покупки',
  'blog': 'Блог',
  'post_structure': 'Структура поста',
  'poststructure': 'Структура поста',
  'website': 'Веб-сайт',
  'location': 'Местоположение',
  'key_features': 'Ключевые особенности',
  'keyfeatures': 'Ключевые особенности',
  'target_audience': 'Целевая аудитория',
  'targetaudience': 'Целевая аудитория',
  'popular_search_terms': 'Популярные поисковые запросы',
  'popularsearchterms': 'Популярные поисковые запросы',
  'website_text': 'Текст веб-сайта',
  'websitetext': 'Текст веб-сайта',
  // Common analysis fields
  'description': 'Описание',
  'features': 'Особенности',
  'benefits': 'Преимущества',
  'advantages': 'Преимущества',
  'services': 'Услуги',
  'products': 'Продукты',
  'company': 'Компания',
  'business': 'Бизнес',
  'industry': 'Отрасль',
  'market': 'Рынок',
  'audience': 'Аудитория',
  'customers': 'Клиенты',
  'users': 'Пользователи',
  'target': 'Цель',
  'goals': 'Цели',
  'objectives': 'Задачи',
  'strategy': 'Стратегия',
  'approach': 'Подход',
  'methods': 'Методы',
  'techniques': 'Техники',
  'tools': 'Инструменты',
  'resources': 'Ресурсы',
  'solutions': 'Решения',
  'results': 'Результаты',
  'outcomes': 'Итоги',
  'performance': 'Производительность',
  'effectiveness': 'Эффективность',
  'success': 'Успех',
  'growth': 'Рост',
  'development': 'Развитие',
  'improvement': 'Улучшение',
  'optimization': 'Оптимизация',
  'innovation': 'Инновации',
  'technology': 'Технология',
  'digital': 'Цифровой',
  'online': 'Онлайн',
  'internet': 'Интернет',
  'web': 'Веб',
  'platform': 'Платформа',
  'system': 'Система',
  'software': 'Программное обеспечение',
  'application': 'Приложение',
  'app': 'Приложение',
  'mobile': 'Мобильный',
  'desktop': 'Десктоп',
  'interface': 'Интерфейс',
  'design': 'Дизайн',
  'layout': 'Макет',
  'structure': 'Структура',
  'navigation': 'Навигация',
  'menu': 'Меню',
  'header': 'Заголовок',
  'footer': 'Подвал',
  'sidebar': 'Боковая панель',
  'main': 'Основной',
  'primary': 'Основной',
  'secondary': 'Вторичный',
  'additional': 'Дополнительный',
  'extra': 'Дополнительный',
  'special': 'Специальный',
  'unique': 'Уникальный',
  'exclusive': 'Эксклюзивный',
  'premium': 'Премиум',
  'professional': 'Профессиональный',
  'advanced': 'Продвинутый',
  'basic': 'Базовый',
  'standard': 'Стандартный',
  'custom': 'Настраиваемый',
  'personal': 'Персональный',
  'individual': 'Индивидуальный',
  'corporate': 'Корпоративный',
  'enterprise': 'Корпоративный',
  'commercial': 'Коммерческий',
  'business': 'Бизнес',
  'professional': 'Профессиональный',
  'quality': 'Качество',
  'price': 'Цена',
  'cost': 'Стоимость',
  'value': 'Ценность',
  'benefit': 'Выгода',
  'advantage': 'Преимущество',
  'feature': 'Особенность',
  'characteristic': 'Характеристика',
  'property': 'Свойство',
  'attribute': 'Атрибут',
  'parameter': 'Параметр',
  'specification': 'Спецификация',
  'requirement': 'Требование',
  'condition': 'Условие',
  'term': 'Термин',
  'rule': 'Правило',
  'policy': 'Политика',
  'procedure': 'Процедура',
  'process': 'Процесс',
  'workflow': 'Рабочий процесс',
  'operation': 'Операция',
  'function': 'Функция',
  'capability': 'Возможность',
  'ability': 'Способность',
  'skill': 'Навык',
  'expertise': 'Экспертиза',
  'experience': 'Опыт',
  'knowledge': 'Знания',
  'information': 'Информация',
  'data': 'Данные',
  'details': 'Детали',
  'facts': 'Факты',
  'statistics': 'Статистика',
  'numbers': 'Цифры',
  'metrics': 'Метрики',
  'analytics': 'Аналитика',
  'reports': 'Отчеты',
  'insights': 'Инсайты',
  'trends': 'Тренды',
  'patterns': 'Паттерны',
  'behavior': 'Поведение',
  'preferences': 'Предпочтения',
  'interests': 'Интересы',
  'needs': 'Потребности',
  'wants': 'Желания',
  'demands': 'Требования',
  'expectations': 'Ожидания',
  'satisfaction': 'Удовлетворение',
  'happiness': 'Счастье',
  'joy': 'Радость',
  'pleasure': 'Удовольствие',
  'comfort': 'Комфорт',
  'convenience': 'Удобство',
  'ease': 'Легкость',
  'simplicity': 'Простота',
  'efficiency': 'Эффективность',
  'speed': 'Скорость',
  'fast': 'Быстрый',
  'quick': 'Быстрый',
  'instant': 'Мгновенный',
  'immediate': 'Немедленный',
  'urgent': 'Срочный',
  'important': 'Важный',
  'critical': 'Критический',
  'essential': 'Существенный',
  'necessary': 'Необходимый',
  'required': 'Требуемый',
  'mandatory': 'Обязательный',
  'optional': 'Опциональный',
  'available': 'Доступный',
  'accessible': 'Доступный',
  'free': 'Бесплатный',
  'paid': 'Платный',
  'premium': 'Премиум',
  'subscription': 'Подписка',
  'membership': 'Членство',
  'account': 'Аккаунт',
  'profile': 'Профиль',
  'settings': 'Настройки',
  'preferences': 'Предпочтения',
  'configuration': 'Конфигурация',
  'setup': 'Настройка',
  'installation': 'Установка',
  'download': 'Загрузка',
  'upload': 'Загрузка',
  'import': 'Импорт',
  'export': 'Экспорт',
  'backup': 'Резервная копия',
  'restore': 'Восстановление',
  'update': 'Обновление',
  'upgrade': 'Обновление',
  'version': 'Версия',
  'release': 'Релиз',
  'launch': 'Запуск',
  'start': 'Начало',
  'begin': 'Начать',
  'end': 'Конец',
  'finish': 'Финиш',
  'complete': 'Завершить',
  'done': 'Готово',
  'ready': 'Готов',
  'active': 'Активный',
  'inactive': 'Неактивный',
  'enabled': 'Включен',
  'disabled': 'Отключен',
  'on': 'Включен',
  'off': 'Выключен',
  'yes': 'Да',
  'no': 'Нет',
  'true': 'Истина',
  'false': 'Ложь',
  // Additional common words
  'post': 'Пост',
  'posts': 'Посты',
  'instruction': 'Инструкция',
  'instructions': 'Инструкции',
  'example': 'Пример',
  'examples': 'Примеры',
  'guideline': 'Руководящий принцип',
  'purchase': 'Покупка',
  'option': 'Вариант',
  'options': 'Варианты',
  'text': 'Текст',
  'overview': 'Обзор',
  'summary': 'Краткое содержание',
  'analysis': 'Анализ',
  'краткий_анализ': 'Краткий анализ',
  'инструкции_для_создания_рекламных_постов': 'Инструкции для создания рекламных постов',
  'примеры_постов': 'Примеры постов',
  'текст': 'Текст',
  'название': 'Название',
  'местоположение': 'Местоположение',
  'услуги': 'Услуги',
  'категории': 'Категории',
  'контакт': 'Контакт',
  'особенности': 'Особенности'
}

// Function to translate keys
const translateKey = (key: string): string => {
  // Try exact match first
  if (keyTranslations[key]) return keyTranslations[key]
  
  // Try lowercase match
  const lowerKey = key.toLowerCase()
  if (keyTranslations[lowerKey]) return keyTranslations[lowerKey]
  
  // Try with spaces instead of underscores
  const spacedKey = key.replace(/_/g, ' ').toLowerCase()
  if (keyTranslations[spacedKey]) return keyTranslations[spacedKey]
  
  // Try removing spaces and lowercase
  const noSpaceKey = key.replace(/\s+/g, '').toLowerCase()
  if (keyTranslations[noSpaceKey]) return keyTranslations[noSpaceKey]
  
  // Try camelCase to space separation
  const camelToSpace = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim()
  if (keyTranslations[camelToSpace]) return keyTranslations[camelToSpace]
  
  // Try with "For" and "Posts" handling
  const forPostsKey = key.replace(/For/g, ' for ').replace(/Posts/g, ' posts').toLowerCase().trim()
  if (keyTranslations[forPostsKey]) return keyTranslations[forPostsKey]
  
  // Try removing all non-alphanumeric characters
  const cleanKey = key.replace(/[^a-zA-Zа-яА-Я0-9]/g, '').toLowerCase()
  if (keyTranslations[cleanKey]) return keyTranslations[cleanKey]
  
  // Try partial matching for common patterns
  // Используем уже существующую переменную lowerKey из строки 287
  if (lowerKey.includes('instruction') && lowerKey.includes('post')) {
    return 'Инструкции для постов'
  }
  if (lowerKey.includes('example') && lowerKey.includes('post')) {
    return 'Примеры постов'
  }
  if (lowerKey.includes('guideline')) {
    return 'Руководящие принципы'
  }
  if (lowerKey.includes('purchase') && lowerKey.includes('option')) {
    return 'Варианты покупки'
  }
  
  // Try word-by-word translation
  const words = key.split(/[\s_-]+/)
  const translatedWords = words.map(word => {
    const wordLower = word.toLowerCase()
    return keyTranslations[wordLower] || word
  })
  
  // If any words were translated, use the result
  if (translatedWords.some((word, index) => word !== words[index])) {
    return translatedWords.join(' ')
  }
  
  // Fallback: format the key nicely
  return key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').replace(/\b\w/g, l => l.toUpperCase()).trim()
}

function App() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ApiResponse | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url) { setError('Пожалуйста, введите URL'); return }
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const apiUrl = API_BASE + '/analyze-site'
      console.log('DEBUG: Making request to:', apiUrl)
      const res = await axios.post<ApiResponse>(apiUrl, { url })
      const payload = res.data
      console.log('DEBUG: Full API response:', payload)
      console.log('DEBUG: final_advertising_post:', payload.final_advertising_post)
      console.log('DEBUG: post_length:', payload.post_length)
      
      if (typeof payload.final === 'string') {
        const start = payload.final.indexOf('{')
        const end = payload.final.lastIndexOf('}') + 1
        if (start !== -1 && end > start) {
          try {
            payload.final = JSON.parse(payload.final.substring(start, end))
          } catch (e) {
            console.warn('Could not parse final as JSON:', e)
          }
        }
      }
      setResult(payload)
    } catch (err: any) {
      console.error('DEBUG: Request failed:', err)
      setError(err.response?.data?.detail || err.message || 'Ошибка сети')
    } finally {
      setLoading(false)
    }
  }

  const renderFinalAnalysis = (final: FinalAny) => {
    return Object.entries(final).map(([key, value]) => (
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-md p-6 mb-4"
      >
        <h3 className="text-lg font-semibold mb-3 text-gray-800">
          {translateKey(key)}
        </h3>
        {(key.toLowerCase().includes('example') || key.toLowerCase().includes('пост') || key.toLowerCase().includes('примеры')) && Array.isArray(value) ? (
          <div className="grid gap-3">
            {value.map((item: any, idx: number) => (
              <motion.div 
                key={idx} 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border-l-4 border-blue-500"
              >
                {typeof item === 'object' && item !== null ? (
                  <div className="space-y-2">
                    {item.текст && <p className="text-gray-800 leading-relaxed font-medium">{item.текст}</p>}
                    {item.text && <p className="text-gray-800 leading-relaxed font-medium">{item.text}</p>}
                    {item.title && <h4 className="text-blue-700 font-semibold">{item.title}</h4>}
                    {item.content && <p className="text-gray-700">{item.content}</p>}
                    {item.hashtags && <p className="text-blue-600 text-sm">{item.hashtags}</p>}
                    {!item.текст && !item.text && !item.title && !item.content && (
                      <pre className="text-sm text-gray-600 whitespace-pre-wrap bg-gray-100 p-2 rounded">
                        {JSON.stringify(item, null, 2)}
                      </pre>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-800 leading-relaxed">{String(item)}</p>
                )}
              </motion.div>
            ))}
          </div>
        ) : Array.isArray(value) ? (
          <div className="space-y-2">
            {value.map((item: any, idx: number) => (
              <div key={idx} className="bg-gray-50 rounded p-3 text-gray-700">
                • {String(item)}
              </div>
            ))}
          </div>
        ) : typeof value === 'object' && value !== null ? (
          <div className="text-gray-700">
            {Object.entries(value).map(([subKey, subValue]) => (
              <div key={subKey} className="mb-3 p-3 bg-gray-50 rounded">
                <h4 className="font-medium text-gray-800 mb-2">{translateKey(subKey)}:</h4>
                <div className="text-gray-700">
                  {Array.isArray(subValue) ? (
                    <ul className="list-disc list-inside space-y-1">
                      {subValue.map((item, idx) => (
                        <li key={idx}>{typeof item === 'object' ? JSON.stringify(item, null, 2) : String(item)}</li>
                      ))}
                    </ul>
                  ) : typeof subValue === 'object' ? (
                    <pre className="text-sm bg-white p-2 rounded border whitespace-pre-wrap">
                      {JSON.stringify(subValue, null, 2)}
                    </pre>
                  ) : (
                    <p>{String(subValue)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-gray-700 whitespace-pre-wrap">
            {String(value)}
          </div>
        )}
      </motion.div>
    ))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 font-sans">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Анализатор Сайтов</h1>
          <p className="text-gray-600">Вставьте ссылку на сайт. Мы проанализируем его и создадим рекламные идеи.</p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg shadow-lg p-6 mb-8"
        >
          <div className="flex gap-4">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !url}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Анализируем...' : 'Анализировать'}
            </button>
          </div>
        </motion.form>

        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-8"
            >
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
              <p className="text-gray-600">Анализируем сайт...</p>
            </motion.div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4"
            >
              {error}
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-bold mb-4 text-gray-800">Результаты Анализа</h2>
                <p className="text-gray-600 mb-2">
                  <strong>Источник:</strong> {result.source_url}
                </p>
                <p className="text-gray-600">
                  <strong>Этапы:</strong> Выполнено {result.steps.length} этапов анализа
                </p>
              </div>

              {(result.final_advertising_post || result.post_length) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl shadow-xl p-8 mb-8 text-white"
                >
                  <div className="flex items-center mb-4">
                    <div className="bg-white bg-opacity-20 rounded-full p-3 mr-4">
                      <span className="text-2xl">🎯</span>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">Готовый Рекламный Пост</h2>
                      <p className="text-blue-100">
                        {result.post_length} символов • Готов к публикации
                      </p>
                    </div>
                  </div>
                  
                  <div className="bg-white bg-opacity-10 rounded-lg p-6 mb-4">
                    <p className="text-lg leading-relaxed whitespace-pre-wrap">
                      {result.final_advertising_post || 'Рекламный пост создается... Попробуйте с другим сайтом, если пост не появляется.'}
                    </p>
                    {!result.final_advertising_post && (
                      <div className="mt-4 text-sm text-blue-200">
                        <p>Debug info:</p>
                        <p>• post_length: {result.post_length}</p>
                        <p>• final_advertising_post: {result.final_advertising_post ? 'exists' : 'missing'}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => navigator.clipboard.writeText(result.final_advertising_post!)}
                      className="flex items-center gap-2 bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-all"
                    >
                      📋 Копировать
                    </button>
                    <button
                      onClick={() => {
                        const text = encodeURIComponent(result.final_advertising_post!)
                        window.open(`https://vk.com/share.php?url=${window.location.href}&title=${text}`, '_blank')
                      }}
                      className="flex items-center gap-2 bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-all"
                    >
                      📱 Поделиться в VK
                    </button>
                    <button
                      onClick={() => {
                        const text = encodeURIComponent(result.final_advertising_post!)
                        window.open(`https://t.me/share/url?url=${window.location.href}&text=${text}`, '_blank')
                      }}
                      className="flex items-center gap-2 bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-all"
                    >
                      ✈️ Поделиться в Telegram
                    </button>
                  </div>
                </motion.div>
              )}

              {result.final && typeof result.final === 'object' && (
                <div>
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">Детальный Анализ</h2>
                  {renderFinalAnalysis(result.final)}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default App
