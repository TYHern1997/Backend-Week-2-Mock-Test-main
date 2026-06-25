let express = require("express");
let path = require("path");
const cors = require("cors");
const { Pool } = require("pg");
require("dotenv").config();
const { DATABASE_URL } = process.env;
let bcrypt = require("bcryptjs")

let app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

async function getPostGresVersion() {
  const client = await pool.connect()
  try {
    const response = await client.query('SELECT version ()')
    console.log(response.rows[0])
  } finally {
    if (client) client.release()
  }
}

getPostGresVersion()

app.put('/profile/:id', async (req, res) => {
  const client = await pool.connect()
  try {
    const { id } = req.params
    const { email, password } = req.body

    let query, values
    // const hashPassword = await bcrypt.hash(password, 10)

    if (!email || !password) {
      res.status(400).json({ error: "Please provide your email and password to update" })
    }
    let updateUser

    if (email) {
      const result = await client.query(`UPDATE users SET email=$1 WHERE id=$2 RETURNING *`, [email, id])
      updateUser = result.rows[0]
    }

    if (password) {
      if (password.length < 6) {
        res.status(400).json({ error: "Password need at least 6 characterds" })
      }
      const hashPassword = await bcrypt.hash(password, 10)
      const result = await client.query(`UPDATE users SET password=$1 WHERE id=$2 RETURNING *`, [hashPassword, id])
      updateUser = result.rows[0]
    }

    if (!updateUser) {
      res.status(400).json({ error: "user not found" })
    }

    res.json(updateUser)

  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Internal server error" })
  } finally {
    if (client) client.release()
  }
})

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(3000, () => {
  console.log("App is listening on port 3000");
});


