import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs';

export default defineConfig({
    build: {
        outDir: '../dist',
        emptyOutDir: true
    },
    root: "src",
    publicDir: "../public",
    server: {
        host: '0.0.0.0',
        https: {
            key: readFileSync('certs/dev-key.pem'),
            cert: readFileSync('certs/dev-cert.pem')
        },
        proxy: {
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
});
