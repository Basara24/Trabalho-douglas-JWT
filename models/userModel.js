// Simulação de CRUD básico para usuários em memória
let users = [];
let nextId = 1;

/**
 * Adiciona um novo usuário ao array de usuários
 * @param {Object} user - Objeto contendo username, email e passwordHash
 * @returns {Object} - Usuário criado com id
 */
function addUser(user) {
  const newUser = {
    id: nextId++,
    username: user.username,
    email: user.email,
    passwordHash: user.passwordHash,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  console.log(`✅ Usuário criado: ${newUser.username} (ID: ${newUser.id})`);
  return newUser;
}

/**
 * Busca um usuário pelo nome de usuário
 * @param {string} username - Nome de usuário para buscar
 * @returns {Object|null} - Usuário encontrado ou null se não existir
 */
function findByUsername(username) {
  const user = users.find((u) => u.username === username);
  if (user) {
    console.log(`🔍 Usuário encontrado: ${user.username} (ID: ${user.id})`);
  } else {
    console.log(`❌ Usuário não encontrado: ${username}`);
  }
  return user;
}

/**
 * Busca um usuário pelo email
 * @param {string} email - Email para buscar
 * @returns {Object|null} - Usuário encontrado ou null se não existir
 */
function findByEmail(email) {
  const user = users.find((u) => u.email === email);
  if (user) {
    console.log(
      `🔍 Usuário encontrado por email: ${user.email} (ID: ${user.id})`
    );
  } else {
    console.log(`❌ Usuário não encontrado por email: ${email}`);
  }
  return user;
}

/**
 * Retorna todos os usuários (apenas para debug)
 * @returns {Array} - Array com todos os usuários
 */
function getAllUsers() {
  return users;
}

/**
 * Retorna o número total de usuários
 * @returns {number} - Número de usuários cadastrados
 */
function getUserCount() {
  return users.length;
}

module.exports = {
  addUser,
  findByUsername,
  findByEmail,
  getAllUsers,
  getUserCount,
};
