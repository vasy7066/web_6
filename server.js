import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, writeFileSync } from 'fs';
import session from 'express-session';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Чтение данных из JSON файлов
const productsData = JSON.parse(readFileSync('./data/products.json', 'utf-8'));
const categoriesData = JSON.parse(readFileSync('./data/categories.json', 'utf-8'));

// Функции для работы с пользователями
function getUsers() {
  try {
    return JSON.parse(readFileSync('./data/users.json', 'utf-8'));
  } catch (error) {
    return [];
  }
}

function saveUsers(users) {
  writeFileSync('./data/users.json', JSON.stringify(users, null, 2));
}

const app = express();
const PORT = process.env.PORT || 3000;

// Настройка шаблонизатора EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Настройка сессий
app.use(session({
  secret: 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 // 24 часа
  }
}));

// Middleware для передачи данных пользователя и корзины во все шаблоны
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.cart = req.session.cart || [];
  res.locals.cartCount = res.locals.cart.reduce((sum, item) => sum + item.quantity, 0);
  next();
});

// ============= СТРАНИЦЫ =============

// Главная страница
app.get('/', (req, res) => {
  res.render('index', {
    title: 'Интернет-магазин - Главная',
    categories: categoriesData
  });
});

// Страница всех товаров
app.get('/products', (req, res) => {
  res.render('products', {
    title: 'Все товары',
    products: productsData,
    categories: categoriesData
  });
});

// Страница категории
app.get('/category/:id', (req, res) => {
  const categoryId = parseInt(req.params.id);
  const category = categoriesData.find(cat => cat.id === categoryId);
  
  if (!category) {
    return res.status(404).render('404', {
      title: 'Категория не найдена',
      message: 'К сожалению, запрошенная категория не существует.'
    });
  }
  
  const categoryProducts = productsData.filter(product => product.categoryId === categoryId);
  
  res.render('category', {
    title: `Категория: ${category.name}`,
    category: category,
    products: categoryProducts,
    categories: categoriesData
  });
});

// Страница товара
app.get('/product/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = productsData.find(prod => prod.id === productId);
  
  if (!product) {
    return res.status(404).render('404', {
      title: 'Товар не найден',
      message: 'К сожалению, запрошенный товар не существует.'
    });
  }
  
  const category = categoriesData.find(cat => cat.id === product.categoryId);
  
  res.render('product', {
    title: product.name,
    product: product,
    category: category,
    categories: categoriesData
  });
});

// ============= АУТЕНТИФИКАЦИЯ =============

// Страница регистрации
app.get('/register', (req, res) => {
  res.render('register', {
    title: 'Регистрация',
    error: null
  });
});

// Обработка регистрации
app.post('/register', async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  
  // Валидация
  if (!name || !email || !password || !confirmPassword) {
    return res.render('register', {
      title: 'Регистрация',
      error: 'Все поля обязательны для заполнения'
    });
  }
  
  if (password !== confirmPassword) {
    return res.render('register', {
      title: 'Регистрация',
      error: 'Пароли не совпадают'
    });
  }
  
  if (password.length < 6) {
    return res.render('register', {
      title: 'Регистрация',
      error: 'Пароль должен быть не менее 6 символов'
    });
  }
  
  const users = getUsers();
  
  // Проверка уникальности email
  if (users.find(u => u.email === email)) {
    return res.render('register', {
      title: 'Регистрация',
      error: 'Пользователь с таким email уже существует'
    });
  }
  
  // Хэширование пароля
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Создание нового пользователя
  const newUser = {
    id: users.length + 1,
    name,
    email,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };
  
  users.push(newUser);
  saveUsers(users);
  
  // Автоматический вход после регистрации
  req.session.user = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email
  };
  
  res.redirect('/');
});

// Страница входа
app.get('/login', (req, res) => {
  res.render('login', {
    title: 'Вход',
    error: null
  });
});

// Обработка входа
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.render('login', {
      title: 'Вход',
      error: 'Все поля обязательны для заполнения'
    });
  }
  
  const users = getUsers();
  const user = users.find(u => u.email === email);
  
  if (!user) {
    return res.render('login', {
      title: 'Вход',
      error: 'Неверный email или пароль'
    });
  }
  
  // Проверка пароля
  const isPasswordValid = await bcrypt.compare(password, user.password);
  
  if (!isPasswordValid) {
    return res.render('login', {
      title: 'Вход',
      error: 'Неверный email или пароль'
    });
  }
  
  // Создание сессии
  req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email
  };
  
  res.redirect('/');
});

// Выход
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ============= КОРЗИНА =============

// Страница корзины
app.get('/cart', (req, res) => {
  const cart = req.session.cart || [];
  
  // Получаем полную информацию о товарах в корзине
  const cartItems = cart.map(item => {
    const product = productsData.find(p => p.id === item.productId);
    return {
      ...item,
      product: product,
      totalPrice: product ? product.price * item.quantity : 0
    };
  });
  
  const totalSum = cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  
  res.render('cart', {
    title: 'Корзина',
    cartItems: cartItems,
    totalSum: totalSum
  });
});

// Добавление товара в корзину
app.post('/cart/add/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = productsData.find(p => p.id === productId);
  
  if (!product) {
    return res.status(404).send('Товар не найден');
  }
  
  // Инициализация корзины если её нет
  if (!req.session.cart) {
    req.session.cart = [];
  }
  
  // Проверяем, есть ли уже такой товар в корзине
  const existingItem = req.session.cart.find(item => item.productId === productId);
  
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    req.session.cart.push({
      productId: productId,
      quantity: 1
    });
  }
  
  // Перенаправляем обратно на предыдущую страницу
  const referer = req.get('Referer') || '/';
  res.redirect(referer);
});

// Удаление товара из корзины
app.post('/cart/remove/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  
  if (req.session.cart) {
    req.session.cart = req.session.cart.filter(item => item.productId !== productId);
  }
  
  res.redirect('/cart');
});

// Очистка корзины
app.post('/cart/clear', (req, res) => {
  req.session.cart = [];
  res.redirect('/cart');
});

// ============= REST API =============

// Middleware для проверки авторизации API
function requireAuthAPI(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Требуется авторизация' 
    });
  }
  next();
}

// ===== API: Товары =====

// GET /api/products - Получить все товары
app.get('/api/products', (req, res) => {
  res.json(productsData);
});

// GET /api/products/:id - Получить товар по ID
app.get('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = productsData.find(p => p.id === productId);
  
  if (!product) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Товар не найден' 
    });
  }
  
  res.json(product);
});

// GET /api/categories - Получить все категории
app.get('/api/categories', (req, res) => {
  res.json(categoriesData);
});

// GET /api/categories/:id/products - Получить товары категории
app.get('/api/categories/:id/products', (req, res) => {
  const categoryId = parseInt(req.params.id);
  const category = categoriesData.find(c => c.id === categoryId);
  
  if (!category) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Категория не найдена' 
    });
  }
  
  const categoryProducts = productsData.filter(p => p.categoryId === categoryId);
  res.json(categoryProducts);
});

// ===== API: Корзина =====

// GET /api/cart - Получить корзину
app.get('/api/cart', requireAuthAPI, (req, res) => {
  const cart = req.session.cart || [];
  
  // Получаем полную информацию о товарах
  const cartItems = cart.map(item => {
    const product = productsData.find(p => p.id === item.productId);
    return {
      productId: item.productId,
      quantity: item.quantity,
      product: product,
      totalPrice: product ? product.price * item.quantity : 0
    };
  });
  
  const totalSum = cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  
  res.json({
    items: cartItems,
    totalSum: totalSum,
    itemCount: cart.reduce((sum, item) => sum + item.quantity, 0)
  });
});

// POST /api/cart/items - Добавить товар в корзину
app.post('/api/cart/items', requireAuthAPI, (req, res) => {
  const { productId, quantity } = req.body;
  
  // Валидация
  if (!productId || !quantity || quantity < 1) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Неверные данные. Укажите productId и quantity >= 1' 
    });
  }
  
  const product = productsData.find(p => p.id === parseInt(productId));
  
  if (!product) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Товар не найден' 
    });
  }
  
  // Инициализация корзины
  if (!req.session.cart) {
    req.session.cart = [];
  }
  
  // Проверяем есть ли товар в корзине
  const existingItem = req.session.cart.find(item => item.productId === parseInt(productId));
  
  if (existingItem) {
    existingItem.quantity += parseInt(quantity);
  } else {
    req.session.cart.push({
      productId: parseInt(productId),
      quantity: parseInt(quantity)
    });
  }
  
  res.status(201).json({ 
    message: 'Товар добавлен в корзину',
    cart: req.session.cart 
  });
});

// PUT /api/cart/items/:productId - Обновить количество товара
app.put('/api/cart/items/:productId', requireAuthAPI, (req, res) => {
  const productId = parseInt(req.params.productId);
  const { quantity } = req.body;
  
  // Валидация
  if (!quantity || quantity < 1) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Количество должно быть >= 1' 
    });
  }
  
  if (!req.session.cart) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Корзина пуста' 
    });
  }
  
  const item = req.session.cart.find(item => item.productId === productId);
  
  if (!item) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Товар не найден в корзине' 
    });
  }
  
  item.quantity = parseInt(quantity);
  
  res.json({ 
    message: 'Количество обновлено',
    cart: req.session.cart 
  });
});

// DELETE /api/cart/items/:productId - Удалить товар из корзины
app.delete('/api/cart/items/:productId', requireAuthAPI, (req, res) => {
  const productId = parseInt(req.params.productId);
  
  if (!req.session.cart) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Корзина пуста' 
    });
  }
  
  const initialLength = req.session.cart.length;
  req.session.cart = req.session.cart.filter(item => item.productId !== productId);
  
  if (req.session.cart.length === initialLength) {
    return res.status(404).json({ 
      error: 'Not Found',
      message: 'Товар не найден в корзине' 
    });
  }
  
  res.json({ 
    message: 'Товар удален из корзины',
    cart: req.session.cart 
  });
});

// DELETE /api/cart/clear - Очистить корзину
app.delete('/api/cart/clear', requireAuthAPI, (req, res) => {
  req.session.cart = [];
  
  res.json({ 
    message: 'Корзина очищена',
    cart: [] 
  });
});

// ===== API: Аутентификация =====

// POST /api/auth/register - Регистрация
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  
  // Валидация
  if (!name || !email || !password) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Все поля обязательны для заполнения' 
    });
  }
  
  if (password.length < 6) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Пароль должен быть не менее 6 символов' 
    });
  }
  
  const users = getUsers();
  
  // Проверка уникальности email
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Пользователь с таким email уже существует' 
    });
  }
  
  // Хэширование пароля
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Создание пользователя
  const newUser = {
    id: users.length + 1,
    name,
    email,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };
  
  users.push(newUser);
  saveUsers(users);
  
  // Создание сессии
  req.session.user = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email
  };
  
  res.status(201).json({ 
    message: 'Регистрация успешна',
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email
    }
  });
});

// POST /api/auth/login - Вход
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  // Валидация
  if (!email || !password) {
    return res.status(400).json({ 
      error: 'Bad Request',
      message: 'Все поля обязательны для заполнения' 
    });
  }
  
  const users = getUsers();
  const user = users.find(u => u.email === email);
  
  if (!user) {
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Неверный email или пароль' 
    });
  }
  
  // Проверка пароля
  const isPasswordValid = await bcrypt.compare(password, user.password);
  
  if (!isPasswordValid) {
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Неверный email или пароль' 
    });
  }
  
  // Создание сессии
  req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email
  };
  
  res.json({ 
    message: 'Вход выполнен успешно',
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    }
  });
});

// POST /api/auth/logout - Выход
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ 
        error: 'Internal Server Error',
        message: 'Ошибка при выходе' 
      });
    }
    
    res.json({ message: 'Выход выполнен успешно' });
  });
});

// GET /api/auth/me - Получить текущего пользователя
app.get('/api/auth/me', requireAuthAPI, (req, res) => {
  res.json({
    user: req.session.user
  });
});

// ============= 404 =============

// Обработка 404 для всех остальных маршрутов
app.use((req, res) => {
  res.status(404).render('404', {
    title: 'Страница не найдена',
    message: 'Запрошенная страница не существует.'
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
