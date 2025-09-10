// Fastify server with WebSocket support
import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import websocket from '@fastify/websocket';
import { config } from './config/index.js';
import { AgentOrchestrator } from './agents/index.js';
import { healthRoutes } from './routes/health.js';
import { agentRoutes } from './routes/agents.js';
import { geminiRoutes } from './routes/gemini.js';
import { handleError } from './utils/error.js';

const app = Fastify({ logger: { level: config.server.logLevel } });

// Initialize services
const agentOrchestrator = new AgentOrchestrator();

// Register plugins
await app.register(cors, config.cors);
await app.register(helmet);
await app.register(websocket);

// Register services
app.decorate('agentOrchestrator', agentOrchestrator);

// Register routes
await app.register(healthRoutes);
await app.register(agentRoutes);
await app.register(geminiRoutes);

// Global error handler
app.setErrorHandler(handleError);

// Start server
try {
	await app.listen({ 
		port: config.server.port, 
		host: config.server.host 
	});
	app.log.info(`API listening on http://${config.server.host}:${config.server.port}`);
} catch (err) {
	app.log.error(err);
	process.exit(1);
}