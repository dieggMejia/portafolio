const axios = require('axios');
const https = require('https');

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function testPort8080() {
    try {
        console.log('Testing https://biblioteca.uees.edu.sv:8080/api/v1/libraries...');
        const res = await axios.get('https://biblioteca.uees.edu.sv:8080/api/v1/libraries', { httpsAgent, timeout: 5000 });
        console.log('Port 8080 Success! Status:', res.status);
    } catch (e) {
        console.log('Port 8080 Error:', e.response?.status || e.message);
    }
}

testPort8080();
