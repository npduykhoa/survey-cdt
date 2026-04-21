/**
 * Proxy server cho Survey CDT
 * - Phục vụ file tĩnh SURVEY-CDT.html tại "/"
 * - Endpoint nội bộ POST /api/survey-submit forward sang Public API
 *   (jsonplaceholder.typicode.com/posts) để che giấu domain gốc.
 */

const express = require('express');
const https = require('https');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Cấu hình upstream (không lộ ra phía client)
const UPSTREAM_HOST = 'jsonplaceholder.typicode.com';
const UPSTREAM_PATH = '/posts';

app.use(express.json({ limit: '1mb' }));

// Trang index: phục vụ HTML khảo sát
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'SURVEY-CDT.html'));
});

// Proxy endpoint nội bộ
app.post('/api/survey-submit', (req, res) => {
    const payload = JSON.stringify(req.body || {});
    console.log(`[PROXY] Forwarding ${payload.length} bytes to ${UPSTREAM_HOST}${UPSTREAM_PATH}`);

    const upstreamReq = https.request(
        {
            hostname: UPSTREAM_HOST,
            path: UPSTREAM_PATH,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        },
        (upstreamRes) => {
            let raw = '';
            upstreamRes.setEncoding('utf8');
            upstreamRes.on('data', (chunk) => { raw += chunk; });
            upstreamRes.on('end', () => {
                console.log(`[PROXY] Upstream status: ${upstreamRes.statusCode}`);
                // Chuyển tiếp status code và body gốc về cho client
                res.status(upstreamRes.statusCode || 502)
                   .type('application/json')
                   .send(raw);
            });
        }
    );

    upstreamReq.on('error', (err) => {
        console.error('[PROXY] Upstream error:', err.message);
        res.status(502).json({ error: 'Bad Gateway', detail: err.message });
    });

    upstreamReq.write(payload);
    upstreamReq.end();
});

app.listen(PORT, () => {
    console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
    console.log(`   - Mở trình duyệt: http://localhost:${PORT}/`);
    console.log(`   - Proxy endpoint: POST /api/survey-submit`);
});
