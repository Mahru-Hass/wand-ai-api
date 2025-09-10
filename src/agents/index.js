// Event-driven AI Agent System
import { successResponse } from '../utils/response.js';
import { EventEmitter } from 'events';
import { geminiService } from '../services/gemini.js';

class Agent {
	constructor(name, type, keywords, generateResult) {
		this.name = name;
		this.type = type;
		this.keywords = keywords;
		this.generateResult = generateResult;
	}

	async execute(fastify, requestId, originalRequest) {
		const startTime = Date.now();
		
		// Emit agent started event
		fastify.eventBus.emit('agent.started', {
			requestId,
			agent: this.name,
			status: 'started',
			timestamp: new Date().toISOString()
		});

		// Generate contextual result using Gemini API
		let agentResult;
		try {
			agentResult = await this.generateResult(originalRequest);
		} catch (error) {
			agentResult = `Error processing ${this.name.toLowerCase()} for "${originalRequest}": ${error.message}`;
		}

		const processingTime = Date.now() - startTime;

		const result = {
			agent: this.name,
			type: this.type,
			result: agentResult,
			processingTime: Math.round(processingTime)
		};

		// Emit agent completed event
		fastify.eventBus.emit('agent.completed', {
			requestId,
			agent: this.name,
			status: 'completed',
			result,
			timestamp: new Date().toISOString()
		});

		return result;
	}
}

// Generic agent function
const createAgent = (name, keywords) => new Agent(name, 'AI Agent', keywords, async (request) => {
	const prompt = `As a ${name} expert, provide a concise answer to: "${request}". Keep your response to maximum 5 lines.`;
	return await geminiService.generateContent(prompt);
});

const AGENTS = {
	data: createAgent('Data Analysis', ['data', 'analysis', 'analyze', 'sales', 'performance', 'financial']),
	research: createAgent('Research', ['research', 'find', 'market', 'competitor', 'industry']),
	summary: createAgent('Summary', ['summary', 'report', 'overview', 'conclusion', 'summarize']),
	visual: createAgent('Visualization', ['chart', 'visual', 'graph', 'dashboard'])
};

export class AgentOrchestrator {
	async processRequest(request, fastify) {
		const requestId = `req_${Date.now()}`;
		const keywords = request.toLowerCase();

		// Select agents based on keywords - allow multiple matches
		const selectedAgents = Object.entries(AGENTS)
			.filter(([_, agent]) => agent.keywords.some(k => keywords.includes(k)))
			.map(([key]) => key);

		// Use research agent only if no specific match, otherwise use all matched agents
		const agentsToUse = selectedAgents.length > 0 ? selectedAgents : ['research'];

		// Emit planning complete event
		fastify.eventBus.emit('planning.complete', {
			requestId,
			selectedAgents: agentsToUse.map(key => AGENTS[key].name),
			timestamp: new Date().toISOString()
		});

		// Execute agents
		const results = await Promise.all(
			agentsToUse.map(key => AGENTS[key].execute(fastify, requestId, request))
		);

		// Emit all completed event
		fastify.eventBus.emit('agents.all_completed', {
			requestId,
			results,
			totalTime: Math.max(...results.map(r => r.processingTime)),
			timestamp: new Date().toISOString()
		});

		return successResponse({
			requestId,
			request,
			agents: agentsToUse,
			results,
			totalTime: Math.max(...results.map(r => r.processingTime)),
			status: 'completed'
		});
	}
}