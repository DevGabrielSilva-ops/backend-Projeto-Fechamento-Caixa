const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());


app.post("/login", async (req, res) => {
  try {
    const { usuario, senha } = req.body;

    if (!usuario || !senha) {
      return res.status(400).json({ erro: "Usuário e senha obrigatórios" });
    }

    const [rows] = await db.query(
      "SELECT * FROM usuarios WHERE usuario = ?",
      [usuario]
    );

    if (rows.length === 0) {
      return res.status(401).json({ erro: "Usuário não encontrado" });
    }

    const user = rows[0];

    if (user.senha !== senha) {
      return res.status(401).json({ erro: "Senha inválida" });
    }

    return res.status(200).json({
      id: user.id,
      usuario: user.usuario,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro no login" });
  }
});


app.post("/cadastrar", async (req, res) => {
  try {
    const { usuario, senha } = req.body;

    if (!usuario || !senha) {
      return res.status(400).json({ erro: "Usuário e senha obrigatórios" });
    }

    const [existente] = await db.query(
      "SELECT * FROM usuarios WHERE usuario = ?",
      [usuario]
    );

    if (existente.length > 0) {
      return res.status(400).json({ erro: "Usuário já existe" });
    }

    const [result] = await db.query(
      "INSERT INTO usuarios (usuario, senha) VALUES (?, ?)",
      [usuario, senha]
    );

    return res.status(201).json({
      id: result.insertId,
      usuario,
    });

  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ erro: "Usuário duplicado" });
    }

    return res.status(500).json({ erro: "Erro no servidor" });
  }
});

/* =========================
   FECHAMENTO DE CAIXA
========================= */
app.post("/fechamento", async (req, res) => {
  try {
    const {
      usuario_id,
      caixa_anterior,
      pix,
      cartao,
      valor_dinheiro,
      valor_final_caixa,
    } = req.body;

    if (!usuario_id) {
      return res.status(400).json({ erro: "usuario_id obrigatório" });
    }

    const [result] = await db.query(
      `INSERT INTO fechamentos_caixa
      (usuario_id, caixa_anterior, pix, cartao, valor_dinheiro, valor_final_caixa)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        usuario_id,
        caixa_anterior,
        pix,
        cartao,
        valor_dinheiro,
        valor_final_caixa,
      ]
    );

    return res.status(201).json({ id: result.insertId });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro ao salvar fechamento" });
  }
});

/* =========================
   RETIRADA
========================= */
app.put("/fechamentos/:id/retirada", async (req, res) => {
  try {
    const { id } = req.params;
    const { valor_retirado } = req.body;

    if (!valor_retirado) {
      return res.status(400).json({ erro: "Valor de retirada obrigatório" });
    }

    await db.query(
      `UPDATE fechamentos_caixa
       SET valor_retirado = ?,
           data_retirada = NOW()
       WHERE id = ?`,
      [valor_retirado, id]
    );

    return res.status(200).json({ mensagem: "Retirada registrada com sucesso" });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro na retirada" });
  }
});

/* =========================
   LISTAR FECHAMENTOS
========================= */
app.get("/fechamentos", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM fechamentos_caixa ORDER BY data_fechamento DESC"
    );

    return res.status(200).json(rows);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro ao buscar dados" });
  }
});

/* =========================
   SERVER
========================= */
app.listen(3000, () => {
  console.log("API rodando na porta 3000");
});