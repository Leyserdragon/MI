// ====================================
// Servidor Express con SQLite
// ====================================
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.dirname(__filename)));

// ====================================
// Configurar SQLite
// ====================================
const dbPath = path.join(__dirname, 'ahorramas.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error al abrir la base de datos:', err);
    } else {
        console.log('Base de datos conectada');
        initDatabase();
    }
});

// ====================================
// Inicializar la base de datos
// ====================================
function initDatabase() {
    db.serialize(() => {
        // Crear tabla de usuarios si no existe
        db.run(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error al crear tabla usuarios:', err);
            } else {
                console.log('Tabla usuarios lista');
                // Crear usuario por defecto si no existe
                createDefaultUser();
            }
        });
    });
}

// ====================================
// Crear usuario por defecto
// ====================================
function createDefaultUser() {
    const username = 'Jonathan Castillo';
    const password = 'AlfaDRagon3';
    const hashedPassword = hashPassword(password);

    db.run(
        'SELECT * FROM usuarios WHERE username = ?',
        [username],
        (err, row) => {
            if (!row) {
                db.run(
                    'INSERT INTO usuarios (username, password) VALUES (?, ?)',
                    [username, hashedPassword],
                    (err) => {
                        if (err) {
                            console.error('Error al crear usuario por defecto:', err);
                        } else {
                            console.log('Usuario por defecto creado');
                        }
                    }
                );
            } else {
                console.log('Usuario por defecto ya existe');
            }
        }
    );
}

// ====================================
// Funciones de cifrado
// ====================================
function hashPassword(password) {
    return crypto
        .createHash('sha256')
        .update(password)
        .digest('hex');
}

// ====================================
// Rutas de API
// ====================================

// Ruta de login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Usuario y contraseña requeridos'
        });
    }

    const hashedPassword = hashPassword(password);

    db.get(
        'SELECT * FROM usuarios WHERE username = ? AND password = ?',
        [username, hashedPassword],
        (err, row) => {
            if (err) {
                console.error('Error en login:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Error en el servidor'
                });
            }

            if (row) {
                return res.json({
                    success: true,
                    message: 'Login exitoso',
                    user: {
                        id: row.id,
                        username: row.username
                    }
                });
            } else {
                return res.status(401).json({
                    success: false,
                    message: 'Usuario o contraseña incorrectos'
                });
            }
        }
    );
});

// Ruta para registrar nuevo usuario
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Usuario y contraseña requeridos'
        });
    }

    const hashedPassword = hashPassword(password);

    db.run(
        'INSERT INTO usuarios (username, password) VALUES (?, ?)',
        [username, hashedPassword],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({
                        success: false,
                        message: 'El usuario ya existe'
                    });
                }
                console.error('Error en registro:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Error en el servidor'
                });
            }

            return res.json({
                success: true,
                message: 'Usuario registrado exitosamente',
                user: {
                    id: this.lastID,
                    username: username
                }
            });
        }
    );
});

// Ruta para obtener todos los usuarios (solo para debugging)
app.get('/api/usuarios', (req, res) => {
    db.all('SELECT id, username FROM usuarios', (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error al obtener usuarios'
            });
        }
        res.json({
            success: true,
            usuarios: rows
        });
    });
});

// Servir archivos estáticos
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Ahorro_pro_2.0.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// ====================================
// Iniciar servidor
// ====================================
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    console.log('Credenciales por defecto:');
    console.log('Usuario: Jonathan Castillo');
    console.log('Contraseña: AlfaDRagon3');
});

// Cerrar base de datos al terminar
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error al cerrar base de datos:', err);
        } else {
            console.log('Base de datos cerrada');
        }
        process.exit(0);
    });
});
