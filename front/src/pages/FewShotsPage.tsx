export default function FewShotsPage() {
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Few-Shot примеры</h1>
      
      <div style={{ 
        marginTop: '2rem', 
        padding: '2rem', 
        border: '2px dashed #ccc', 
        borderRadius: '8px',
        textAlign: 'center',
        backgroundColor: '#fafafa'
      }}>
        <h2>🚧 В разработке</h2>
        <p>Страница управления библиотекой эталонных примеров будет доступна в следующем обновлении</p>
        
        <div style={{ marginTop: '1.5rem', textAlign: 'left' }}>
          <h3>Планируемый функционал:</h3>
          <ul>
            <li>Просмотр всех few-shot примеров</li>
            <li>Включение/отключение примеров для генерации</li>
            <li>Фильтрация по тегам</li>
            <li>Добавление новых примеров из Jira</li>
            <li>Экспорт/импорт коллекции в JSON</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
