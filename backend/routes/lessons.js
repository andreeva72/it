const express = require('express');
const router = express.Router();
const pool = require('../db');
const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }
    
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Недействительный токен' });
        }
        req.user = user;
        next();
    });
};

router.get('/lessons', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                l.id,
                l.title,
                l.description,
                u.full_name AS teacher_name,
                l.difficulty_level
            FROM hogwarts_subjects l
            LEFT JOIN magical_users u ON l.professor_id = u.id
            ORDER BY l.id
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения уроков' });
    }
});

router.get('/schedule', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.id,
                sub.title AS lesson_title,
                sub.description,
                u.full_name AS teacher_name,
                s.lesson_date,
                s.lesson_time,
                s.room
            FROM timetable s
            JOIN hogwarts_subjects sub ON s.subject_id = sub.id
            LEFT JOIN magical_users u ON sub.professor_id = u.id
            ORDER BY s.lesson_date, s.lesson_time
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения расписания' });
    }
});

router.post('/enroll/:lessonId', authenticateToken, async (req, res) => {
    try {
        const { lessonId } = req.params;
        const userId = req.user.id;
        
        const existing = await pool.query(
            'SELECT * FROM enrollments WHERE user_id = $1 AND subject_id = $2',
            [userId, lessonId]
        );
        
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Вы уже записаны' });
        }
        
        await pool.query(
            'INSERT INTO enrollments (user_id, subject_id) VALUES ($1, $2)',
            [userId, lessonId]
        );
        
        res.json({ message: 'Вы успешно записаны на урок' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка записи' });
    }
});

module.exports = router;