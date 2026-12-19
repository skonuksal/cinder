const KEY = 'cinder_up_next_v1';
export const QUEUE_LIMIT = 5;
export const QUEUE_EVENT = 'cinder-up-next-change';

function read(raw) {
	try {
		const parsed = JSON.parse(raw || '[]');
		return Array.isArray(parsed)
			? [...new Set(parsed.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, QUEUE_LIMIT)
			: [];
	} catch (_) { return []; }
}
let queue = [];
try { queue = read(localStorage.getItem(KEY)); } catch (_) {}

window.addEventListener('storage', event => {
	if (event.key !== KEY && event.key !== null) return;
	queue = read(event.newValue);
	window.dispatchEvent(new Event(QUEUE_EVENT));
});

export const upNextIds = () => [...queue];

export function toggleUpNext(appid) {
	const id = Number(appid);
	if (!Number.isSafeInteger(id) || id <= 0) return 'Game unavailable';
	let status;
	if (queue.includes(id)) {
		queue = queue.filter(value => value !== id);
		status = 'Removed from Up Next';
	} else {
		if (queue.length >= QUEUE_LIMIT) return 'Up Next is full (5 games)';
		queue = [...queue, id];
		status = 'Added to Up Next';
	}
	try { localStorage.setItem(KEY, JSON.stringify(queue)); } catch (_) { status += ' (this session only)'; }
	window.dispatchEvent(new Event(QUEUE_EVENT));
	return status;
}
