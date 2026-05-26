const https = require('https');

const API_Base = 'https://sis.uees.edu.sv/auth-biblioteca.php';
const API_USER = 'uees-api-5aB9f7GhT2LkQp';
const API_KEY = 'S2mX8eP9nA7uJrL4zCqW1vHtK9tMzFbQ';
const TEST_CIP = '2023010846';

const auth = 'Basic ' + Buffer.from(API_USER + ':' + API_KEY).toString('base64');

function testGet(paramName) {
    const url = `${API_Base}?${paramName}=${TEST_CIP}`;
    const options = {
        method: 'GET',
        headers: {
            'Authorization': auth
        }
    };

    const req = https.request(url, options, (res) => {
        let responseBody = '';
        res.on('data', (chunk) => { responseBody += chunk; });
        res.on('end', () => {
            console.log(`GET [${paramName}]: Status ${res.statusCode} - Body: ${responseBody}`);
        });
    });

    req.on('error', (error) => { console.error(error); });
    req.end();
}

testGet('cip');
testGet('codigo');
testGet('id');
testGet('carnet');
