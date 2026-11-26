const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const hostname='127.0.0.1';

const port = 3000;

const regioni = ['valleAosta','piemonte','liguria','lombardia','trentino','veneto',
    'friuli','emilia','toscana','umbria','marche','lazio','abruzzo',
    'molise','campania','puglia','basilicata','calabria','sicilia','sardegna'];

function sendFile(res, fileName, contentType, status = 200) {
    fs.readFile(path.join(__dirname, fileName), (err, data) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Server Error loading ' + fileName);
            return;
        }
        res.writeHead(status, { 'Content-Type': contentType });
        res.end(data);
    });
}

function validaDati(params) {
    const cognome   = (params.get('cognome') || '').trim();
    const nome      = (params.get('nome') || '').trim();
    const matricola = (params.get('matricola') || '').trim();
    const regione   = (params.get('regione') || '').trim();
    const email     = (params.get('email') || '').trim();
    const telefono  = (params.get('telefono') || '').trim();
    const richieste = (params.get('richieste') || '').trim();

    const errors = {};

    if (cognome === '')                           errors.cognome = 'Cognome obbligatorio';
    else if (!/^[\p{L}' -]{2,40}$/u.test(cognome)) errors.cognome = 'Cognome non valido (non può essere un numero)';

    if (nome === '')                              errors.nome = 'Nome obbligatorio';
    else if (!/^[\p{L}' -]{2,30}$/u.test(nome))   errors.nome = 'Nome non valido (non può essere un numero)';

    if (!/^\d{5}$/.test(matricola))               errors.matricola = 'Matricola non valida (5 cifre)';

    if (!regioni.includes(regione))               errors.regione = 'Seleziona una regione';

    if (email === '' && telefono === '') {
        errors.email = 'Inserisci almeno email o telefono';
        errors.telefono = 'Inserisci almeno email o telefono';
    } else {
        if (email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Email non valida';
        if (telefono !== '' && !/^\+?[0-9 ]{8,15}$/.test(telefono))     errors.telefono = 'Numero di telefono non valido';
    }

    if (richieste.length > 500)                   errors.richieste = 'Richieste troppo lunghe';

    return errors;
}

function sendContattiWithErrors(res, errors) {
    fs.readFile(path.join(__dirname, 'contatti.html'), 'utf8', (err, htmlData) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Server Error loading contatti.html');
            return;
        }

        let personalizedHTML = htmlData;
        for (const campo in errors) {
            personalizedHTML = personalizedHTML.replace(
                `id="error-${campo}"></span>`,
                `id="error-${campo}">${errors[campo]}</span>`
            );
        }

        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(personalizedHTML);
    });
}

function requestHandler(req, res) {
    const baseURL = `http://${req.headers.host}`;
    const parsedUrl = new URL(req.url, baseURL);

    if (req.method === 'POST' && parsedUrl.pathname === '/contatti.html') {
        let body = '';

        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            const params = new URLSearchParams(body);
            const errors = validaDati(params);

            if (Object.keys(errors).length === 0) {
                sendFile(res, 'successful.html', 'text/html; charset=utf-8');
            } else {
                sendContattiWithErrors(res, errors);
            }
        });
    }
    else if (parsedUrl.pathname === '/' || parsedUrl.pathname === '/index.html') {
        sendFile(res, 'index.html', 'text/html; charset=utf-8');
    }
    else if (parsedUrl.pathname === '/contatti.html') {
        sendFile(res, 'contatti.html', 'text/html; charset=utf-8');
    }
    else {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 - Page not found</h1>');
    }
}

const server = http.createServer(requestHandler);

server.listen(port, hostname, function () {

console.log(`Server running at http://${hostname}:${port}/`);
});
