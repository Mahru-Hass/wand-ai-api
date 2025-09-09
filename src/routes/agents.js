// Agent processing routes
import { successResponse, errorResponse } from '../utils/response.js';
import { geminiService } from '../services/gemini.js';

export async function agentRoutes(fastify) {
	fastify.post('/api/v1/process-request', async (request, reply) => {
		try {
			const { request: businessRequest } = request.body;

			if (!businessRequest) {
				return reply.code(400).send(errorResponse('Business request is required'));
			}

			fastify.log.info({ businessRequest }, 'Processing business request');

			// Process with agents
			const agentResult = await fastify.agentOrchestrator.processRequest(businessRequest);

			if (agentResult.data.status === 'failed') {
				return reply.code(500).send(errorResponse('Agent processing failed', agentResult.data.error));
			}

			// Generate Gemini synthesis
			let finalText = "Mock synthesis: Agent processing completed successfully.";

			try {
				const geminiPrompt = `Provide a clear, and satisfactory, explanatory answer for "${businessRequest}"`;

				finalText = await geminiService.generateContent(geminiPrompt);
			} catch (geminiError) {
				fastify.log.warn({ geminiError: geminiError.message }, 'Gemini API failed, using mock synthesis');
				finalText = `I apologize, but I'm unable to provide a complete answer to "${businessRequest}" at this time. The agents have processed your request, but additional information is needed for a comprehensive response.`;
			}

			return reply.send(successResponse({
				originalRequest: businessRequest,
				agentResults: agentResult.data,
				geminiSynthesis: {
					text: finalText,
					model: process.env.GEMINI_MODEL
				},
				totalProcessingTime: agentResult.data.totalTime,
				timestamp: new Date().toISOString()
			}));
		} catch (error) {
			fastify.log.error({ error }, 'Request processing error');
			return reply.code(500).send(errorResponse('Failed to process request'));
		}
	});
}
