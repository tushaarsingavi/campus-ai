const crypto = require('crypto');

const secret = 'dev-only-insecure-signing-key-change-me-32b';
const payload = {
    sub: '2',
    role: 'STUDENT',
    email: 'student@campus.edu',
    profileId: 1,
    iat: Math.floor(Date.now()/1000),
    exp: Math.floor(Date.now()/1000) + 86400
};

const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
const signature = crypto.createHmac('sha256', secret).update(header + '.' + payloadB64).digest('base64url');

console.log(header + '.' + payloadB64 + '.' + signature);
