const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/register', async (req, res) => {
    try {
        const { full_name, email, login, password, role } = req.body;
        
        const existing = await pool.query(
            'SELECT * FROM magical_users WHERE login = $1 OR email = $2',
            [login, email]
        );
        
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const result = await pool.query(
            `INSERT INTO magical_users (full_name, email, login, password, role) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING id, full_name, email, login, role`,
            [full_name, email, login, hashedPassword, role || 'student']
        );
        
        const token = jwt.sign(
            { id: result.rows[0].id, login: result.rows[0].login, role: result.rows[0].role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({ message: 'Регистрация успешна', token, user: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка регистрации' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { login, password } = req.body;
        
        const result = await pool.query('SELECT * FROM magical_users WHERE login = $1', [login]);
        const user = result.rows[0];
        
        if (!user) {
            return res.status(401).json({ message: 'Неверный логин или пароль' });
        }
        
        const isValid = await bcrypt.compare(password, user.password);
        
        if (!isValid) {
            return res.status(401).json({ message: 'Неверный логин или пароль' });
        }
        
        const token = jwt.sign(
            { id: user.id, login: user.login, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({ 
            message: 'Вход выполнен', 
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                login: user.login,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка входа' });
    }
});

module.exports = router;