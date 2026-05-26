const https = require('https');

const API_URL = 'https://sis.uees.edu.sv/auth-biblioteca.php';
const API_USER = 'uees-api-5aB9f7GhT2LkQp';
const API_KEY = 'S2mX8eP9nA7uJrL4zCqW1vHtK9tMzFbQ';
const TEST_CIP = '2023010846';

// Try alternative keys
const data = JSON.stringify({
    'user': API_USER,
    'pass': API_KEY,
    'cip': TEST_CIP
});

const options = {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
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
