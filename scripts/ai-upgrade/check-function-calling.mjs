#!/usr/bin/env node

/**
 * Task 0.1 — Проверка function calling (tool use) у Qwen-деплоя
 * 
 * Скрипт обращается к Sputnik API Completions с tools и проверяет,
 * возвращает ли ответ tool_calls в OpenAI-совместимом формате.
 */

import fetch from 'node-fetch';

const SPUTNIK_API_COMPLETIONS = process.env.SPUTNIK_API_COMPLETIONS;
const SPUTNIK_TOKEN = process.env.SPUTNIK_TOKEN;

if (!SPUTNIK_API_COMPLETIONS || !SPUTNIK_TOKEN) {
  console.error('ERROR: Missing required environment variables:');
  console.error('  SPUTNIK_API_COMPLETIONS=' + SPUTNIK_API_COMPLETIONS);
  console.error('  SPUTNIK_TOKEN=' + SPUTNIK_TOKEN);
  process.exit(1);
}

// Dummy-функция для проверки function calling
const tools = [
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Get current weather for a city',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: 'City name'
          }
        },
        required: ['city']
      }
    }
  }
];

// Промпт, явно провоцирующий вызов инструмента
const messages = [
  {
    role: 'user',
    content: 'Какая сейчас погода в Москве?'
  }
];

async function checkFunctionCalling() {
  const url = `${SPUTNIK_API_COMPLETIONS}/chat/completions`;
  
  const body = {
    model: 'qwen', // или другая модель, используемая в деплое
    messages,
    tools,
    tool_choice: 'auto'
  };

  console.log('Checking function calling support...');
  console.log(`URL: ${url}`);
  console.log(`Request body (without token): ${JSON.stringify({ ...body, tools: body.tools.map(t => t.function.name) }, null, 2)}`);
  console.log('---');

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SPUTNIK_TOKEN}`
      },
      body: JSON.stringify(body)
    });

    const statusCode = response.status;
    let responseBody;
    
    try {
      responseBody = await response.json();
    } catch (e) {
      responseBody = await response.text();
    }

    console.log(`Response status: ${statusCode}`);
    console.log(`Response body (truncated): ${JSON.stringify(responseBody, null, 2).slice(0, 2000)}`);
    console.log('---');

    // Проверяем наличие tool_calls в ответе
    const hasToolCalls = 
      responseBody?.choices?.[0]?.message?.tool_calls !== undefined ||
      responseBody?.choices?.[0]?.message?.function_call !== undefined;

    const functionCallingSupported = hasToolCalls && statusCode === 200;

    console.log('\n=== RESULT ===');
    console.log(`functionCallingSupported: ${functionCallingSupported}`);
    
    if (hasToolCalls) {
      const toolCalls = responseBody.choices[0].message.tool_calls || 
                       (responseBody.choices[0].message.function_call ? [responseBody.choices[0].message.function_call] : []);
      console.log('Tool calls found:', JSON.stringify(toolCalls, null, 2).slice(0, 1000));
    } else {
      console.log('No tool_calls or function_call found in response.');
      console.log('Message content:', responseBody?.choices?.[0]?.message?.content?.slice(0, 500));
    }

    return {
      functionCallingSupported,
      statusCode,
      rawResponse: responseBody,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error during function calling check:', error.message);
    return {
      functionCallingSupported: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

// Запуск проверки
checkFunctionCalling().then(result => {
  console.log('\n=== SUMMARY FOR capability-report.md ===');
  console.log(`Status: ${result.functionCallingSupported ? 'SUPPORTED' : 'NOT_SUPPORTED'}`);
  console.log(`Timestamp: ${result.timestamp}`);
  if (result.error) {
    console.log(`Error: ${result.error}`);
  }
  process.exit(result.functionCallingSupported ? 0 : 1);
});
