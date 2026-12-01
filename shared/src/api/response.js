/** The one response shape every endpoint returns. */
export function apiSuccess(data = null, message = 'Request successful', pagination = null) {
  return { success: true, message, data, pagination };
}

export function apiError(message = 'Something went wrong', errors = []) {
  return { success: false, message, errors };
}

export const isApiSuccess = (payload) => Boolean(payload && payload.success === true);

export const isApiError = (payload) => Boolean(payload && payload.success === false);
