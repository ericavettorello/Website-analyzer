import json
from typing import List, Dict, Any
import requests
from bs4 import BeautifulSoup
from app.services.Ilm_client import LLMClient

MAX_TEXT_CHARS = 8000

ANALYSIS_STEPS_RU = [
    "Анализировать конкурентов по ключевым словам и ценам на аналогичные товары.",
    "Изучить отзывы о продукте и выписать основные положительные и отрицательные аспекты.",
    "Определить целевую аудиторию и ее потребности связанные с использованием данных продуктов.",
    "Исследовать популярные запросы пользователей по данному продукту в аналогичных системах.",
    "Собрать информацию о дополнительных медицинских продуктах, которые могут заинтересовать покупателей.",
    "Создать привлекательные рекламные тексты, основываясь на интересах и проблемах целевой аудитории.",
]


def _clean_html(html: str) -> str:
    soup = BeautifulSoup(html, 'html.parser')
    text = soup.get_text(separator=' ', strip=True)
    return text[:MAX_TEXT_CHARS] if len(text) > MAX_TEXT_CHARS else text

def _try_parse_json_from_text(text: str):
    """Extract JSON from text that might contain code fences or extra text."""
    try:
        # First try direct parsing
        return json.loads(text)
    except:
        pass
    
    try:
        # Look for JSON code fences
        import re
        match = re.search(r'```json\s*\n(.*?)\n```', text, re.DOTALL)
        if match:
            return json.loads(match.group(1))
    except:
        pass
    
    try:
        # Find first { to last }
        start = text.find('{')
        end = text.rfind('}')
        if start != -1 and end != -1 and end > start:
            candidate = text[start:end+1]
            return json.loads(candidate)
    except:
        pass
    
    return None


def _create_final_advertising_post(analysis_results: List[str], final_analysis: Dict[str, Any], 
                                 website_text: str, client: LLMClient) -> str:
    """
    Создает финальный рекламный пост длиной 600-900 символов,
    объединяя все результаты анализа.
    """
    # Подготавливаем контекст для создания финального поста
    context = f"""
РЕЗУЛЬТАТЫ АНАЛИЗА САЙТА:
{chr(10).join(f"{i+1}. {result}" for i, result in enumerate(analysis_results))}

ФИНАЛЬНЫЙ АНАЛИЗ:
{json.dumps(final_analysis, ensure_ascii=False, indent=2) if isinstance(final_analysis, dict) else str(final_analysis)}

ОРИГИНАЛЬНЫЙ ТЕКСТ САЙТА (ФРАГМЕНТ):
{website_text[:1000]}...
"""

    system_prompt = """
Ты эксперт по созданию рекламных постов. На основе предоставленного анализа сайта создай ОДИН финальный рекламный пост.

ТРЕБОВАНИЯ К ПОСТУ:
- Длина: строго 600-900 символов
- Язык: русский
- Стиль: убедительный, продающий
- Структура: крючок + выгоды + призыв к действию
- Используй эмодзи для привлечения внимания
- Включи конкретные факты из анализа
- Адресуй боли и потребности целевой аудитории

ФОРМАТ ОТВЕТА:
Верни только текст поста, без дополнительных комментариев или форматирования.
"""

    try:
        final_post = client.chat_with_system(system_prompt, context)
        
        # Проверяем длину и при необходимости корректируем
        if len(final_post) < 600:
            correction_prompt = f"""
Пост слишком короткий ({len(final_post)} символов). Расширь его до 600-900 символов, добавив:
- Больше конкретных выгод
- Дополнительные эмодзи
- Более детальное описание преимуществ
- Усиленный призыв к действию

Текущий пост: {final_post}
"""
            final_post = client.chat_with_system("Расширь рекламный пост согласно требованиям.", correction_prompt)
            
        elif len(final_post) > 900:
            correction_prompt = f"""
Пост слишком длинный ({len(final_post)} символов). Сократи его до 600-900 символов, сохранив:
- Основной крючок
- Ключевые выгоды
- Призыв к действию
- Самые важные эмодзи

Текущий пост: {final_post}
"""
            final_post = client.chat_with_system("Сократи рекламный пост согласно требованиям.", correction_prompt)
        
        return final_post.strip()
        
    except Exception as e:
        # Fallback: создаем базовый пост
        return f"🔥 Откройте для себя новые возможности! Наш продукт поможет решить ваши задачи быстро и эффективно. ✨ Присоединяйтесь к тысячам довольных клиентов! 💪 Закажите прямо сейчас и получите максимальную выгоду! 🎯 #реклама #выгода #качество"


def analyze_url(url: str, client: LLMClient) -> dict:
    """
    Полный анализ сайта с созданием финального рекламного поста.
    """
    # 1) Download
    try:
        resp = requests.get(url, timeout=20)
        resp.raise_for_status()
    except Exception as e:
        raise ValueError(f'Failed to download URL: {e}')

    # 2) Clean HTML
    cleaned_text = _clean_html(resp.text)
    if not cleaned_text:
        raise ValueError('No text extracted from the page')

    # 3) Use fixed analysis steps
    steps_list = ANALYSIS_STEPS_RU[:6]

    # 4) Run each analysis step
    intermediate = []
    for step in steps_list:
        try:
            res = client.chat_with_system(system_prompt=str(step), user_prompt=cleaned_text)
        except Exception as e:
            res = f'Error during step: {step}. Reason: {e}'
        intermediate.append(res)

    # 5) Create comprehensive final analysis
    final_system = (
        'У тебя есть результаты промежуточного анализа: ' + '\n\n'.join(intermediate) + '\n\n'
        'Объедини их и подготовь финальный анализ сайта. Ответ должен содержать: '
        'краткий анализ, инструкции для создания рекламных постов и три примера постов. '
        'Обязательно включи оригинальный текст сайта в анализ. Верни ответ в JSON.'
    )
    final_result = client.chat_json(final_system, cleaned_text)

    # Parse JSON if needed
    if isinstance(final_result, dict) and final_result.get('error') and isinstance(final_result.get('response'), str):
        parsed = _try_parse_json_from_text(final_result['response'])
        if parsed is not None:
            final_result = parsed

    # 6) NEW: Create final advertising post (600-900 characters)
    try:
        final_advertising_post = _create_final_advertising_post(
            analysis_results=intermediate,
            final_analysis=final_result,
            website_text=cleaned_text,
            client=client
        )
        print(f"DEBUG: Created final advertising post with {len(final_advertising_post)} characters")
    except Exception as e:
        print(f"ERROR: Failed to create final advertising post: {e}")
        final_advertising_post = f"🔥 Откройте для себя новые возможности с нашим продуктом! ✨ Присоединяйтесь к тысячам довольных клиентов и получите максимальную выгоду уже сегодня! 💪 Закажите прямо сейчас и убедитесь в качестве нашего сервиса! 🎯 Не упустите шанс изменить свою жизнь к лучшему! 🚀 Действуйте сейчас - предложение ограничено! ⭐ Ваше успешное будущее начинается здесь! 🌟 Получите профессиональную консультацию и индивидуальный подход! 💎 Качество, которому доверяют! 🏆 Лучший выбор для достижения ваших целей! 📞 Свяжитесь с нами уже сегодня!"

    return {
        'source_url': url,
        'steps': steps_list,
        'intermediate_results': intermediate,
        'final': final_result,
        'final_advertising_post': final_advertising_post,  # NEW FIELD
        'post_length': len(final_advertising_post)  # For debugging
    }
