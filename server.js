const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const userModel = require("./models/userModel");

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET;

// Configuração do Multer para upload múltiplo
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = "uploads";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Nome único para evitar conflitos
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

// Filtro para aceitar apenas imagens
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Tipo de arquivo inválido."), false);
  }
};

// Configuração do multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB por arquivo
    files: 10, // Máximo 10 arquivos
  },
  fileFilter: fileFilter,
});

// Middleware para CORS
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  next();
});

// Middleware para parsing JSON
app.use(express.json());

// Middleware para debug de requisições
app.use((req, res, next) => {
  if (req.method === "POST" && req.url === "/upload") {
    console.log("🔍 Debug - Requisição POST /upload recebida");
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Content-Length:", req.headers["content-length"]);
  }
  next();
});

// Rota para cadastro de usuário
app.post("/register", async (req, res) => {
  try {
    console.log("=== NOVA REQUISIÇÃO DE CADASTRO ===");
    console.log("Dados recebidos:", req.body);

    const { username, email, password } = req.body;

    // Validação dos campos obrigatórios
    if (!username || !email || !password) {
      console.log("❌ Campos obrigatórios não fornecidos");
      return res.status(400).json({
        message: "Username, email e password são obrigatórios.",
      });
    }

    // Verificar se o username já existe
    const existingUser = userModel.findByUsername(username);
    if (existingUser) {
      console.log("❌ Usuário já existe:", username);
      return res.status(400).json({
        message: "Username já existe. Escolha outro nome de usuário.",
      });
    }

    // Verificar se o email já existe
    const existingEmail = userModel.findByEmail(email);
    if (existingEmail) {
      console.log("❌ Email já existe:", email);
      return res.status(400).json({
        message: "Email já cadastrado. Use outro email.",
      });
    }

    // Gerar hash da senha
    console.log("🔐 Gerando hash da senha...");
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    console.log("✅ Hash da senha gerado com sucesso");

    // Criar novo usuário
    const newUser = userModel.addUser({
      username,
      email,
      passwordHash,
    });

    console.log("✅ Usuário cadastrado com sucesso:", newUser.username);

    // Retornar resposta de sucesso (sem incluir o hash da senha)
    res.status(201).json({
      message: "Usuário cadastrado com sucesso!",
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error) {
    console.error("❌ Erro no cadastro:", error);
    res.status(500).json({
      message: "Erro interno do servidor.",
    });
  }
});

// Rota de Login
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username e password são obrigatórios." });
    }

    const user = userModel.findByUsername(username);
    if (!user) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    const senhaConfere = await bcrypt.compare(password, user.passwordHash);
    if (!senhaConfere) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    if (!JWT_SECRET) {
      return res
        .status(500)
        .json({ message: "Configuração do servidor ausente (JWT_SECRET)." });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "1h",
    });
    return res.status(200).json({ token });
  } catch (error) {
    console.error("❌ Erro no login:", error);
    return res.status(500).json({ message: "Erro interno do servidor." });
  }
});

// Middleware de verificação de token
function verificarToken(req, res, next) {
  const authHeader = req.headers["authorization"] || "";
  if (!authHeader) {
    return res.status(401).json({ message: "Token ausente." });
  }

  const partes = authHeader.split(" ");
  if (partes.length !== 2 || partes[0] !== "Bearer") {
    return res
      .status(401)
      .json({ message: "Formato de autorização inválido." });
  }

  const token = partes[1];
  if (!JWT_SECRET) {
    return res
      .status(500)
      .json({ message: "Configuração do servidor ausente (JWT_SECRET)." });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "Token inválido." });
    }
    req.userId = decoded.userId;
    return next();
  });
}

// Rota para upload múltiplo
app.post(
  "/upload",
  verificarToken,
  upload.array("meusArquivos", 10),
  (req, res) => {
    try {
      console.log("=== NOVA REQUISIÇÃO DE UPLOAD ===");
      console.log("Headers:", req.headers);
      console.log("Content-Type:", req.headers["content-type"]);
      console.log("Files recebidos:", req.files ? req.files.length : 0);
      console.log("👤 ID do usuário autenticado:", req.userId);

      if (!req.files || req.files.length === 0) {
        console.log("❌ Nenhum arquivo foi enviado");
        return res.status(400).json({
          message: "Nenhum arquivo foi enviado.",
        });
      }

      console.log(`✅ ${req.files.length} arquivo(s) recebido(s):`);
      req.files.forEach((file, index) => {
        console.log(
          `  ${index + 1}. ${file.originalname} - ${file.size} bytes - ${
            file.mimetype
          }`
        );
      });

      const resposta = {
        message: "Upload realizado com sucesso!",
        arquivosEnviados: req.files.length,
        arquivos: req.files.map((file) => ({
          nome: file.originalname,
          tamanho: file.size,
          caminho: file.path,
        })),
      };

      console.log("📤 Enviando resposta:", resposta);
      res.json(resposta);
    } catch (error) {
      console.error("❌ Erro no upload:", error);
      res.status(500).json({
        message: "Erro interno do servidor.",
      });
    }
  }
);

// Middleware para tratar erros do Multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        message: "Too many files",
      });
    }
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Arquivo muito grande. Tamanho máximo: 5MB.",
      });
    }
  }

  if (error.message === "Tipo de arquivo inválido.") {
    return res.status(400).json({
      message: "Tipo de arquivo inválido.",
    });
  }

  res.status(500).json({
    message: "Erro interno do servidor.",
  });
});

// Rota de teste
app.get("/", (req, res) => {
  res.json({
    message: "Servidor de Upload Múltiplo e Cadastro de Usuários funcionando!",
    endpoints: {
      "POST /register": "Cadastro de usuários com senha hasheada",
      "POST /upload": "Upload de múltiplos arquivos",
      "GET /": "Esta mensagem de teste",
    },
    totalUsers: userModel.getUserCount(),
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📁 Pasta de uploads: ${path.join(__dirname, "uploads")}`);
  console.log(`🔗 Teste: http://localhost:${PORT}`);
});
