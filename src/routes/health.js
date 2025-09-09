// Health check routes
import { successResponse } from '../utils/response.js';

export async function healthRoutes(fastify) {
	fastify.get('/healthz', async () => successResponse({ status: 'ok' }));
	fastify.get('/readyz', async () => successResponse({ ready: true }));
	fastify.get('/api/v1/ping', async () => successResponse({ pong: true }));
}
