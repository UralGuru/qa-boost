export default function TestCaseGenerator() {
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Генерация тест-кейсов</h1>
      
      <div style={{ 
        marginTop: '2rem', 
        padding: '2rem', 
        border: '2px dashed #ccc', 
        borderRadius: '8px',
        textAlign: 'center',
        backgroundColor: '#fafafa'
      }}>
        <h2>🚧 В разработке</h2>
        <p>Страница генерации тест-кейсов с ИИ будет доступна в следующем обновлении</p>
        
        <div style={{ marginTop: '1.5rem', textAlign: 'left' }}>
          <h3>Планируемый функционал:</h3>
          <ul>
            <li>Ввод текста требований</li>
            <li>Выбор проекта и режима генерации</li>
            <li>Автоматический подбор few-shot примеров</li>
            <li>Генерация тест-кейса с помощью ИИ</li>
            <li>Редактирование шагов</li>
            <li>Верификация и авто-исправление</li>
            <li>Экспорт в Jira/Zephyr</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
