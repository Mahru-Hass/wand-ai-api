// Application configuration
export const config = {
	server: {
		port: Number(process.env.PORT),
		host: process.env.HOST,
		logLevel: process.env.LOG_LEVEL
	},
	gemini: {
		apiKey: process.env.GEMINI_API_KEY,
		model: process.env.GEMINI_MODEL
	},
	cors: {
		origin: process.env.CORS_ORIGIN || true,
		credentials: true
	}
}
