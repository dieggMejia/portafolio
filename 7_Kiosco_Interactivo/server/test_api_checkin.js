const axios = require('axios');

async function testCheckinApi() {
    try {
        const response = await axios.post('http://localhost:3001/api/loans/checkin-barcode', {
            barcode: '14000028'
        });
        console.log('Success:', response.status, response.data);
    } catch (e) {
        console.error('Error:', e.response?.status, e.response?.data);
    }
}
testCheckinApi();
