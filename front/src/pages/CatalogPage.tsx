export default function CatalogPage() {
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Каталог общих шагов</h1>
      
      <div style={{ 
        marginTop: '2rem', 
        padding: '2rem', 
        border: '2px dashed #ccc', 
        borderRadius: '8px',
        textAlign: 'center',
        backgroundColor: '#fafafa'
      }}>
        <h2>🚧 В разработке</h2>
        <p>Страница каталога общих шагов будет доступна в следующем обновлении</p>
        
        <div style={{ marginTop: '1.5rem', textAlign: 'left' }}>
          <h3>Планируемый функционал:</h3>
          <ul>
            <li>Загрузка каталога из Zephyr</li>
            <li>Поиск по названию и ключу</li>
            <li>Фильтрация по параметрам</li>
            <li>Кэширование для ускорения работы</li>
            <li>Интеграция с генератором тест-кейсов</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
