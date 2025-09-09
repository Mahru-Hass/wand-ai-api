// Gemini AI routes
import { successResponse, errorResponse } from '../utils/response.js';
import { geminiService } from '../services/gemini.js';

export async function geminiRoutes(fastify) {
	fastify.post('/api/v1/gemini', async (request, reply) => {
		try {
			const { prompt, context } = request.body;

			if (!prompt) {
				return reply.code(400).send(errorResponse('Prompt is required'));
			}

			let text = "Mock Gemini response: This is a placeholder response.";

			try {
				text = await geminiService.generateContent(prompt, context);
			} catch (geminiError) {
				fastify.log.warn({ geminiError: geminiError.message }, 'Gemini API failed, using mock response');
				text = `Mock AI Response: ${prompt}\n\nThis is a simulated response. To get real AI responses, please add your Gemini API key to the .env file.`;
			}

			return reply.send(successResponse({
				text,
				model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
				context: context || null
			}));
		} catch (error) {
			fastify.log.error({ error }, 'Gemini API error');
			return reply.code(500).send(errorResponse('Failed to generate content'));
		}
	});
}