import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Создаем папку dist если её нет
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Копируем необходимые файлы в dist
const filesToCopy = [
  { src: 'server.js', dest: 'server.js' },
  { src: 'data', dest: 'data', isDir: true },
  { src: 'views', dest: 'views', isDir: true },
  { src: 'public', dest: 'public', isDir: true }
];

function copyRecursive(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursive(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

filesToCopy.forEach(file => {
  const srcPath = path.join(__dirname, file.src);
  const destPath = path.join(distDir, file.dest);
  
  if (file.isDir) {
    copyRecursive(srcPath, destPath);
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
  
  console.log(`Copied ${file.src} to dist/${file.dest}`);
});

// Создаем простой index.html для информации о SSR приложении
const indexHtml = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SSR Интернет-магазин</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 { color: #3b82f6; }
    .info { background: #eff6ff; padding: 20px; border-radius: 4px; margin: 20px 0; }
    code { background: #1f2937; color: #10b981; padding: 2px 6px; border-radius: 3px; }
    a { color: #3b82f6; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🛒 Интернет-магазин с Server-Side Rendering</h1>
    
    <div class="info">
      <h2>✅ Проект успешно собран!</h2>
      <p>Это приложение использует <strong>Server-Side Rendering (SSR)</strong> с Express.js и EJS.</p>
    </div>
    
    <h2>Как запустить:</h2>
    <ol>
      <li>Перейдите в папку <code>dist</code></li>
      <li>Выполните команду: <code>node server.js</code></li>
      <li>Откройте в браузере: <a href="http://localhost:3000">http://localhost:3000</a></li>
    </ol>
    
    <h2>Доступные страницы:</h2>
    <ul>
      <li><strong>/</strong> - Главная страница с категориями</li>
      <li><strong>/products</strong> - Список всех товаров</li>
      <li><strong>/category/:id</strong> - Товары по категории</li>
      <li><strong>/product/:id</strong> - Детальная страница товара</li>
    </ul>
    
    <h2>Особенности SSR:</h2>
    <ul>
      <li>✅ HTML генерируется на сервере</li>
      <li>✅ Нет использования REST API или клиентских скриптов для данных</li>
      <li>✅ Полностью готовый HTML при просмотре кода страницы</li>
      <li>✅ SEO-оптимизированный контент</li>
      <li>✅ Обработка 404 ошибок</li>
    </ul>
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(distDir, 'index.html'), indexHtml);
console.log('Created dist/index.html');

console.log('\n✅ Build completed successfully!');
console.log('📦 All files copied to dist/');
console.log('\n🚀 To run the server:');
console.log('   cd dist');
console.log('   node server.js');
