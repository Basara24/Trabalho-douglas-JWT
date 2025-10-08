const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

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
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  next();
});

// Middleware para debug de requisições
app.use((req, res, next) => {
  if (req.method === "POST" && req.url === "/upload") {
    console.log("🔍 Debug - Requisição POST /upload recebida");
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Content-Length:", req.headers["content-length"]);
  }
  next();
});

// Rota para upload múltiplo
app.post("/upload", upload.array("meusArquivos", 10), (req, res) => {
  try {
    console.log("=== NOVA REQUISIÇÃO DE UPLOAD ===");
    console.log("Headers:", req.headers);
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Files recebidos:", req.files ? req.files.length : 0);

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
});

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
    message: "Servidor de Upload Múltiplo funcionando!",
    endpoints: {
      "POST /upload": "Upload de múltiplos arquivos",
      "GET /": "Esta mensagem de teste",
    },
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📁 Pasta de uploads: ${path.join(__dirname, "uploads")}`);
  console.log(`🔗 Teste: http://localhost:${PORT}`);
});
