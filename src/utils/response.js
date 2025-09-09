// Response utilities
export function successResponse(data, message = 'Success') {
	return {
		success: true,
		message,
		data
	};
}

export function errorResponse(error, message = 'Error') {
	return {
		success: false,
		message,
		error
	};
}
