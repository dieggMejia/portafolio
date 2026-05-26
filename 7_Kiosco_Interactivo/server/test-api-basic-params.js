const https = require('https');

const API_URL = 'https://sis.uees.edu.sv/auth-biblioteca.php';
const API_USER = 'uees-api-5aB9f7GhT2LkQp';
const API_KEY = 'S2mX8eP9nA7uJrL4zCqW1vHtK9tMzFbQ';
const TEST_CIP = '2023010846';

const auth = 'Basic ' + Buffer.from(API_USER + ':' + API_KEY).toString('base64');

// Function to test a payload
function testPayload(payload, name) {
    const data = JSON.stringify(payload);
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': auth,
            'Content-Length': data.length
        }
    };

    const req = https.request(API_URL, options, (res) => {
        let responseBody = '';
        res.on('data', (chunk) => { responseBody += chunk; });
        res.on('end', () => {
            console.log(`Payload [${name}]: Status ${res.statusCode} - Body: ${responseBody}`);
        });
    });

    req.on('error', (error) => { console.error(error); });
    req.write(data);
    req.end();
}

testPayload({ codigo: TEST_CIP }, 'codigo');
testPayload({ carnet: TEST_CIP }, 'carnet');
testPayload({ id: TEST_CIP }, 'id');
testPayload({ usuario: TEST_CIP }, 'usuario');
testPayload({ username: TEST_CIP }, 'username');
testPayload({ user: API_USER, pass: API_KEY, codigo: TEST_CIP }, 'user_pass_codigo');
