const API_URL = 'http://localhost:3000/api';

function getToken() {
    return localStorage.getItem('token');
}

function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function updateNav() {
    const user = getUser();
    const loginLink = document.querySelector('a[href="/login"]');
    const registerLink = document.querySelector('a[href="/register"]');
    
    if (!loginLink || !registerLink) return;
    
    if (user) {
        loginLink.innerHTML = user.full_name || user.login;
        loginLink.href = '#';
        loginLink.onclick = function(e) { 
            e.preventDefault(); 
            alert('Добро пожаловать, ' + (user.full_name || user.login)); 
        };
        registerLink.innerHTML = 'Выйти';
        registerLink.href = '#';
        registerLink.onclick = function(e) { 
            e.preventDefault(); 
            logout(); 
        };
    } else {
        loginLink.innerHTML = 'Вход';
        loginLink.href = '/login';
        loginLink.onclick = null;
        registerLink.innerHTML = 'Регистрация';
        registerLink.href = '/register';
        registerLink.onclick = null;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

async function registerUser(e) {
    e.preventDefault();
    const full_name = document.getElementById('full_name').value;
    const email = document.getElementById('email').value;
    const login = document.getElementById('login').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role') ? document.getElementById('role').value : 'student';
    
    try {
        const res = await fetch(API_URL + '/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name, email, login, password, role })
        });
        const data = await res.json();
        const msgDiv = document.getElementById('message');
        
        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            msgDiv.innerHTML = '<div class="success">Регистрация успешна</div>';
            setTimeout(function() { window.location.href = '/'; }, 1500);
        } else {
            msgDiv.innerHTML = '<div class="error">' + (data.error || data.message || 'Ошибка') + '</div>';
        }
    } catch (error) {
        document.getElementById('message').innerHTML = '<div class="error">Ошибка регистрации</div>';
    }
}

async function loginUser(e) {
    e.preventDefault();
    const login = document.getElementById('login').value;
    const password = document.getElementById('password').value;
    
    try {
        const res = await fetch(API_URL + '/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ login, password })
        });
        const data = await res.json();
        const msgDiv = document.getElementById('message');
        
        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            msgDiv.innerHTML = '<div class="success">Вход выполнен</div>';
            setTimeout(function() { window.location.href = '/'; }, 1500);
        } else {
            msgDiv.innerHTML = '<div class="error">' + (data.message || data.error || 'Ошибка входа') + '</div>';
        }
    } catch (error) {
        document.getElementById('message').innerHTML = '<div class="error">Ошибка входа</div>';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    updateNav();
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) registerForm.addEventListener('submit', registerUser);
    
    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', loginUser);
});