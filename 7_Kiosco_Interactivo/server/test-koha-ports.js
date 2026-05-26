const axios = require('axios');
const https = require('https');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function testStandardPorts() {
    const urls = [
        'https://biblioteca.uees.edu.sv/api/v1/checkouts',
        'http://biblioteca.uees.edu.sv/api/v1/checkouts'
    ];

    for (const u of urls) {
        try {
            console.log(`Testing ${u}...`);
            const res = await axios.get(u, { httpsAgent, timeout: 5000 });
            console.log(`GET ${u}: ${res.status}`);
        } catch (e) {
            console.log(`GET ${u}: ${e.response?.status || e.message}`);
        }
    }
}

testStandardPorts();
