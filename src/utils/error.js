// Error handling utilities
export function createProblem(status, title, detail, instance) {
	return {
		type: 'about:blank',
		title,
		status,
		detail,
		instance,
	};
}

export function handleError(err, req, reply) {
	const status = err.statusCode || 500;
	const title = status >= 500 ? 'Internal Server Error' : 'Bad Request';
	const detail = process.env.NODE_ENV === 'production' && status === 500 ? undefined : err.message;

	req.log.error({ err }, 'request error');

	reply
		.code(status)
		.type('application/problem+json')
		.send(createProblem(status, title, detail, req.url));
}
