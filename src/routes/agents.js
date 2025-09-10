// Event-driven agent routes with WebSocket support
import { successResponse, errorResponse } from '../utils/response.js';
import { geminiService } from '../services/gemini.js';
import { EventEmitter } from 'events';

export async function agentRoutes(fastify) {
	// Initialize event bus
	fastify.eventBus = new EventEmitter();

	// WebSocket connection for real-time updates
	fastify.get('/ws', { websocket: true }, (connection, req) => {
		// Send connection confirmation
		connection.send(JSON.stringify({
			status: 'connected',
			message: 'WebSocket connected successfully',
			timestamp: new Date().toISOString()
		}));

		const requestId = `req_${Date.now()}`;

		// Listen to all agent events
		const eventHandlers = {
			'planning.complete': (data) => {
				connection.send(JSON.stringify({
					requestId: data.requestId,
					status: 'planning_complete',
					selectedAgents: data.selectedAgents,
					timestamp: data.timestamp
				}));
			},
			'agent.started': (data) => {
				connection.send(JSON.stringify({
					requestId: data.requestId,
					agent: data.agent,
					status: 'started',
					timestamp: data.timestamp
				}));
			},
			'agent.completed': (data) => {
				connection.send(JSON.stringify({
					requestId: data.requestId,
					agent: data.agent,
					status: 'completed',
					result: data.result,
					timestamp: data.timestamp
				}));
			},
			'agents.all_completed': (data) => {
				connection.send(JSON.stringify({
					requestId: data.requestId,
					status: 'all_completed',
					results: data.results,
					totalTime: data.totalTime,
					timestamp: data.timestamp
				}));
			},
			'gemini.complete': (data) => {
				connection.send(JSON.stringify({
					requestId: data.requestId,
					status: 'gemini_complete',
					geminiSynthesis: data.geminiSynthesis,
					timestamp: data.timestamp
				}));
			}
		};

		// Register event listeners
		Object.entries(eventHandlers).forEach(([event, handler]) => {
			fastify.eventBus.on(event, handler);
		});

		// Handle incoming messages
		connection.on('message', async (message) => {
			try {
				const parsedMessage = JSON.parse(message);
				const { request: businessRequest } = parsedMessage;

				if (!businessRequest || typeof businessRequest !== 'string') {
					connection.send(JSON.stringify({
						error: 'Business request is required and must be a string'
					}));
					return;
				}

				// Process with agents (emits events)
				const agentResult = await fastify.agentOrchestrator.processRequest(businessRequest, fastify);

				// Generate Gemini synthesis with individual agent results
				let finalText = "Mock synthesis: Agent processing completed successfully.";
				let individualResults = {};

				try {
					// Create individual agent responses
					agentResult.data.results.forEach(result => {
						individualResults[result.agent] = result.result;
					});

					// Generate comprehensive Gemini response
					const geminiPrompt = `Answer this business request: "${businessRequest}"

Based on these expert analyses:
${Object.entries(individualResults).map(([agent, result]) => `${agent}: ${result}`).join('\n\n')}

Provide a direct, actionable answer that addresses the request.`;

					finalText = await geminiService.generateContent(geminiPrompt);
				} catch (geminiError) {
					finalText = `I apologize, but I'm unable to provide a complete answer to "${businessRequest}" at this time.`;
				}

				// Emit Gemini complete event with individual results
				fastify.eventBus.emit('gemini.complete', {
					requestId: agentResult.data.requestId,
					geminiSynthesis: {
						text: finalText,
						model: process.env.GEMINI_MODEL,
						individualResults: individualResults
					},
					timestamp: new Date().toISOString()
				});

			} catch (error) {
				connection.send(JSON.stringify({
					error: 'Failed to process request',
					message: error.message
				}));
			}
		});

		// Clean up event listeners on disconnect
		connection.on('close', () => {
			Object.keys(eventHandlers).forEach(event => {
				fastify.eventBus.removeAllListeners(event);
			});
		});
	});
}