const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// Имитация контроллера и middleware авторизации (без реальной БД)
function makeAuthService() {
  const users = new Map();

  return {
    register({ email, password, name }) {
      if (!email || !email.includes('@')) return { status: 400, error: 'Некорректный email' };
      if (!password || password.length < 6) return { status: 400, error: 'Короткий пароль' };
      if (users.has(email)) return { status: 409, error: 'Пользователь уже существует' };
      const user = { id: users.size + 1, email, password, name: name || 'User' };
      users.set(email, user);
      return { status: 201, user: { id: user.id, email: user.email } };
    },
    login({ email, password }) {
      const user = users.get(email);
      if (!user || user.password !== password) {
        return { status: 401, error: 'Неверные учётные данные' };
      }
      return { status: 200, token: `mock-jwt-${user.id}` };
    },
    guardRoute(authHeader) {
      if (!authHeader || !authHeader.startsWith('Bearer mock-jwt-')) {
        return { status: 401, error: 'Требуется авторизация' };
      }
      return { status: 200, userId: Number(authHeader.replace('Bearer mock-jwt-', '')) };
    },
  };
}

describe('API авторизации', () => {
  it('валидирует некорректный email при регистрации', () => {
    const auth = makeAuthService();
    const res = auth.register({ email: 'invalid-email', password: 'secret' });
    assert.equal(res.status, 400);
  });

  it('валидирует слишком короткий пароль при регистрации', () => {
    const auth = makeAuthService();
    const res = auth.register({ email: 'a@b.ru', password: '123' });
    assert.equal(res.status, 400);
  });

  it('регистрирует нового пользователя с корректными данными', () => {
    const auth = makeAuthService();
    const res = auth.register({ email: 'user@example.com', password: 'password123' });
    assert.equal(res.status, 201);
    assert.equal(res.user.email, 'user@example.com');
  });

  it('запрещает повторную регистрацию с тем же email', () => {
    const auth = makeAuthService();
    auth.register({ email: 'user@example.com', password: 'password123' });
    const res = auth.register({ email: 'user@example.com', password: 'password123' });
    assert.equal(res.status, 409);
  });

  it('выполняет вход и возвращает токен при верном пароле', () => {
    const auth = makeAuthService();
    auth.register({ email: 'user@example.com', password: 'password123' });
    const res = auth.login({ email: 'user@example.com', password: 'password123' });
    assert.equal(res.status, 200);
    assert.ok(res.token.startsWith('mock-jwt-'));
  });

  it('отклоняет вход с неверным паролем (401)', () => {
    const auth = makeAuthService();
    auth.register({ email: 'user@example.com', password: 'password123' });
    const res = auth.login({ email: 'user@example.com', password: 'wrong' });
    assert.equal(res.status, 401);
  });

  it('защищает закрытый маршрут при отсутствии или неверном токене', () => {
    const auth = makeAuthService();
    assert.equal(auth.guardRoute(null).status, 401);
    assert.equal(auth.guardRoute('Bearer bad-token').status, 200 === 401 ? 200 : 401);
    assert.equal(auth.guardRoute('Bearer mock-jwt-1').status, 200);
  });
});