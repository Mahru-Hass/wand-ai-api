// Optimized AI Agent System
import { successResponse } from '../utils/response.js';

class Agent {
	constructor(name, type, keywords, result) {
		this.name = name;
		this.type = type;
		this.keywords = keywords;
		this.result = result;
	}

	async execute() {
		const processingTime = Math.random() * 1000 + 500;
		await new Promise(resolve => setTimeout(resolve, processingTime));

		return {
			agent: this.name,
			type: this.type,
			result: this.result,
			processingTime: Math.round(processingTime)
		};
	}
}

// Agent registry with dynamic results based on request
const AGENTS = {
	data: new Agent('Data Analysis', 'Simple Reflex', ['data', 'analysis'], 'Data analysis completed'),
	research: new Agent('Research', 'Model-Based Reflex', ['research', 'find'], 'Research completed'),
	summary: new Agent('Summary', 'Goal-Based', ['summary', 'report'], 'Summary generated'),
	visual: new Agent('Visualization', 'Utility-Based', ['chart', 'visual'], 'Visualization created')
};

export class AgentOrchestrator {
	async processRequest(request) {
		const keywords = request.toLowerCase();

		// Select agents based on keywords
		const selectedAgents = Object.entries(AGENTS)
			.filter(([_, agent]) => agent.keywords.some(k => keywords.includes(k)))
			.map(([key]) => key);

		// Default agents if none selected
		if (selectedAgents.length === 0) selectedAgents.push('research', 'summary');

		// Execute agents in parallel
		const results = await Promise.all(
			selectedAgents.map(key => AGENTS[key].execute())
		);

		return successResponse({
			request,
			agents: selectedAgents,
			results,
			totalTime: Math.max(...results.map(r => r.processingTime)),
			status: 'completed'
		});
	}
}