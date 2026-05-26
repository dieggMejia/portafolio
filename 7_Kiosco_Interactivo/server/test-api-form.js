const https = require('https');
const querystring = require('querystring');

const API_URL_HOSTNAME = 'sis.uees.edu.sv';
const API_PATH = '/auth-biblioteca.php';

const API_USER = 'uees-api-5aB9f7GhT2LkQp';
const API_KEY = 'S2mX8eP9nA7uJrL4zCqW1vHtK9tMzFbQ';
const TEST_CIP = '2023010846';

// Try form-urlencoded
const postData = querystring.stringify({
    'api_user': API_USER,
    'api_key': API_KEY,
    'cip': TEST_CIP
});

const options = {
    hostname: API_URL_HOSTNAME,
    path: API_PATH,
    method: 'POST',
    headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
    }
};

const req = https.request(options, (res) => {
    console.log(`Status Code: ${res.statusCode}`);

    let responseBody = '';

    res.on('data', (chunk) => {
        responseBody += chunk;
    });

    res.on('end', () => {
        console.log('Response Body:', responseBody);
    });
});

req.on('error', (error) => {
    console.error(error);
});

req.write(postData);
req.end();
