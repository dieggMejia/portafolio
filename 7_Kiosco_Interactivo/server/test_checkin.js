require('dotenv').config();
const { checkinItem, checkinItemRest } = require('./src/services/kohaService');

async function testCheckin() {
    console.log('Testing Koha Checkin...');
    const barcode = '14000028';
    try {
        const result = await checkinItemRest(barcode);
        console.log('Result:', result);
    } catch (e) {
        console.error('Error:', e);
    }
}
testCheckin();
