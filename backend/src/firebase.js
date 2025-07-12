const admin = require('firebase-admin');
const serviceAccount = require('./hacker0x1-7efbc-firebase-adminsdk-fbsvc-b4210b98ef.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin; 