"""
LLM Client для общения с LLM через Proxy API
"""

import os
import json
from typing import Dict, Optional
from dotenv import load_dotenv
from openai import OpenAI

# Загружаем переменные окружения
load_dotenv()


class LLMClient:
    """
    Клиент для общения с LLM через Proxy API
    """
    
    def __init__(self, base_url: Optional[str] = None, api_key: Optional[str] = None, 
                 model: str = "gpt-4o-mini"):
        """
        Инициализация клиента
        
        Args:
            base_url: URL прокси API (по умолчанию из переменной окружения BASE_URL)
            api_key: API ключ (по умолчанию из переменной окружения)
            model: Модель для использования (по умолчанию gpt-4o-mini)
        """
        self.base_url = base_url or os.getenv("BASE_URL")
        self.api_key = api_key or os.getenv("API_KEY")
        self.model = model
        self.system_prompt = ""
        self.max_tokens = 1000
        
        if not self.base_url:
            raise ValueError("BASE_URL не найден в переменных окружения")
        if not self.api_key:
            raise ValueError("API_KEY не найден в переменных окружения")
        
        # Инициализируем клиент OpenAI
        self.client = OpenAI(
            base_url=self.base_url,
            api_key=self.api_key
        )
    
    def set_system_prompt(self, system_prompt: str):
        """Установить системный промпт"""
        self.system_prompt = system_prompt
    
    def set_max_tokens(self, max_tokens: int):
        """Установить максимальное количество токенов"""
        self.max_tokens = max_tokens
    
    def chat(self, prompt: str) -> str:
        """
        Простой запрос к LLM
        
        Args:
            prompt: Пользовательский промпт
            
        Returns:
            Ответ от LLM в виде строки
        """
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                max_tokens=self.max_tokens
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Ошибка при выполнении запроса: {str(e)}"
    
    def chat_with_system(self, system_prompt: str, user_prompt: str) -> str:
        """
        Запрос к LLM с системным промптом
        
        Args:
            system_prompt: Системный промпт
            user_prompt: Пользовательский промпт
            
        Returns:
            Ответ от LLM в виде строки
        """
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=self.max_tokens
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Ошибка при выполнении запроса: {str(e)}"
    
    def chat_json(self, system_prompt: str, user_prompt: str) -> Dict:
        """
        Запрос к LLM с системным промптом и структурированным ответом
        
        Args:
            system_prompt: Системный промпт
            user_prompt: Пользовательский промпт
            
        Returns:
            Ответ от LLM в виде Python словаря
        """
        try:
            # Добавляем инструкцию для JSON ответа в системный промпт
            json_system_prompt = f"{system_prompt}\n\nОтветь строго в формате JSON."
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": json_system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=self.max_tokens
            )
            
            response_text = response.choices[0].message.content
            
            # Пытаемся распарсить JSON
            try:
                return json.loads(response_text)
            except json.JSONDecodeError:
                # Если не удалось распарсить, возвращаем как есть
                return {"response": response_text, "error": "Не удалось распарсить JSON"}
                
        except Exception as e:
            return {"error": f"Ошибка при выполнении запроса: {str(e)}"}


if __name__ == "__main__":
    # Тестовые запуски методов
    
    print("=== Тестирование LLMClient ===\n")
    
    try:
        # Инициализация клиента
        client = LLMClient()
        print("✓ Клиент успешно инициализирован")
        
        # Тест 1: Простой запрос
        print("\n1. Тест простого запроса:")
        response1 = client.chat("Привет! Как дела?")
        print(f"Ответ: {response1}")
        
        # Тест 2: Запрос с системным промптом
        print("\n2. Тест запроса с системным промптом:")
        system_prompt = "Ты полезный ассистент, который отвечает кратко и по делу."
        user_prompt = "Объясни, что такое машинное обучение в одном предложении."
        response2 = client.chat_with_system(system_prompt, user_prompt)
        print(f"Ответ: {response2}")
        
        # Тест 3: JSON запрос
        print("\n3. Тест JSON запроса:")
        json_system_prompt = "Ты эксперт по анализу данных. Отвечай в формате JSON."
        json_user_prompt = "Проанализируй следующие данные и верни результат в JSON: продажи выросли на 15%, клиенты довольны, конкуренты снизили цены."
        response3 = client.chat_json(json_system_prompt, json_user_prompt)
        print(f"JSON ответ: {response3}")
        
        # Тест 4: Изменение параметров
        print("\n4. Тест изменения параметров:")
        client.set_max_tokens(50)
        client.set_system_prompt("Отвечай очень кратко, максимум 10 слов.")
        response4 = client.chat_with_system(client.system_prompt, "Расскажи о преимуществах искусственного интеллекта.")
        print(f"Краткий ответ: {response4}")
        
        print("\n=== Все тесты завершены ===")
        
    except Exception as e:
        print(f"Ошибка при тестировании: {str(e)}")
        print("Убедитесь, что в .env файле указаны BASE_URL и API_KEY")