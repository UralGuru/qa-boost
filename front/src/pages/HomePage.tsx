import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>QA-Boost — Генерация тест-кейсов с ИИ</h1>
      
      <p style={{ fontSize: '1.2rem', color: '#666', marginBottom: '2rem' }}>
        Автоматическое создание тест-кейсов для Jira/Zephyr на основе текста требований
      </p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div style={{ 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          padding: '1.5rem',
          backgroundColor: '#f9f9f9'
        }}>
          <h2>📝 Генерация тест-кейсов</h2>
          <p>Создание тест-кейсов с помощью ИИ на основе текста требований</p>
          <Link to="/gen-tc" style={{ 
            display: 'inline-block', 
            marginTop: '1rem', 
            padding: '0.75rem 1.5rem',
            backgroundColor: '#0066cc',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px'
          }}>
            Начать генерацию
          </Link>
        </div>
        
        <div style={{ 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          padding: '1.5rem',
          backgroundColor: '#f9f9f9'
        }}>
          <h2>📚 Каталог общих шагов</h2>
          <p>Просмотр и управление каталогом общих шагов из Zephyr</p>
          <Link to="/test-cases" style={{ 
            display: 'inline-block', 
            marginTop: '1rem', 
            padding: '0.75rem 1.5rem',
            backgroundColor: '#0066cc',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px'
          }}>
            Открыть каталог
          </Link>
        </div>
        
        <div style={{ 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          padding: '1.5rem',
          backgroundColor: '#f9f9f9'
        }}>
          <h2>🎯 Few-Shot примеры</h2>
          <p>Управление библиотекой эталонных примеров для обучения ИИ</p>
          <Link to="/few-shots" style={{ 
            display: 'inline-block', 
            marginTop: '1rem', 
            padding: '0.75rem 1.5rem',
            backgroundColor: '#0066cc',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px'
          }}>
            Управление примерами
          </Link>
        </div>
      </div>
      
      <div style={{ marginTop: '3rem', padding: '1.5rem', backgroundColor: '#e8f4ff', borderRadius: '8px' }}>
        <h3>🚀 Как это работает:</h3>
        <ol style={{ lineHeight: '1.8' }}>
          <li>Введите текст требований в генераторе тест-кейсов</li>
          <li>ИИ подберёт релевантные few-shot примеры и общие шаги</li>
          <li>Получите готовый черновик тест-кейса</li>
          <li>Отредактируйте при необходимости</li>
          <li>Утвердите и экспортируйте в Jira/Zephyr</li>
        </ol>
      </div>
    </div>
  );
}
