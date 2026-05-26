const https = require('https');

const API_URL = 'https://sis.uees.edu.sv/auth-biblioteca.php';
const API_USER = 'uees-api-5aB9f7GhT2LkQp';
const API_KEY = 'S2mX8eP9nA7uJrL4zCqW1vHtK9tMzFbQ';
const TEST_CIP = '2023010846';

const data = JSON.stringify({
    cip: TEST_CIP
});

const options = {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'API-User': API_USER,
        'API-Key': API_KEY,
        'X-API-USER': API_USER,
        'X-API-KEY': API_KEY
    }
};

const req = https.request(API_URL, options, (res) => {
    console.log(`Status Code: ${res.statusCode}`);
    let responseBody = '';
    res.on('data', (chunk) => { responseBody += chunk; });
    res.on('end', () => { console.log('Response Body:', responseBody); });
});

req.on('error', (error) => { console.error(error); });
req.write(data);
req.end();
