const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

async function request(path, options = {}) {
	const res = await fetch(`${BASE_URL}${path}`, options);

	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.detail ?? `Request failed: ${res.status}`);
	}

	if (res.status === 204) return null;
	return res.json();
}

export function listTasks() {
	return request('/tasks/');
}

export function createTask(task) {
	return request('/tasks/', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(task)
	});
}

export function updateTask(id, patch) {
	return request(`/tasks/${id}`, {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(patch)
	});
}

export function deleteTask(id) {
	return request(`/tasks/${id}`, { method: 'DELETE' });
}
