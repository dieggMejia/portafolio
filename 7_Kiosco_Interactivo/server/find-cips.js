const https = require('https');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const API_URL = process.env.UNIVERSITY_API_URL;
const API_USER = process.env.UNIVERSITY_API_USER;
const API_KEY = process.env.UNIVERSITY_API_KEY;

if (!API_USER || !API_KEY) {
    throw new Error('Faltan UNIVERSITY_API_USER o UNIVERSITY_API_KEY en variables de entorno');
}

const auth = 'Basic ' + Buffer.from(API_USER + ':' + API_KEY).toString('base64');

async function checkCip(cip) {
    return new Promise((resolve) => {
        const data = JSON.stringify({ email: cip.toString() });
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': auth,
                'Content-Length': data.length
            }
        };

        const req = https.request(API_URL, options, (res) => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                try {
                    const json = JSON.parse(body);
                    if (json.valid) {
                        console.log(`✅ ${cip}: ${json.fullName} (${json.carrera})`);
                    }
                    resolve();
                } catch (e) { resolve(); }
            });
        });

        req.on('error', () => resolve());
        req.write(data);
        req.end();
    });
}

async function scan() {
    console.log('Buscando CIPs válidos...');
    const start = 2023010840;
    for (let i = 0; i < 10; i++) {
        await checkCip(start + i);
    }
}

scan();
