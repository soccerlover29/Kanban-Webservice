<script>
	import { onMount } from 'svelte';
	import { createTask, deleteTask, listTasks, updateTask } from '$lib/api.js';

	const STATUSES = ['Todo', 'Blocked', 'Ready', 'In Progress', 'Done'];

	const COLUMN_STYLE = {
		Todo: { bg: 'bg-parchment/60', border: 'border-sand', dot: 'bg-fawn' },
		Blocked: { bg: 'bg-rosewood-50', border: 'border-rosewood-100', dot: 'bg-rosewood-500' },
		Ready: { bg: 'bg-honey-50', border: 'border-honey-100', dot: 'bg-honey-500' },
		'In Progress': { bg: 'bg-clay-50', border: 'border-clay-100', dot: 'bg-clay-500' },
		Done: { bg: 'bg-sage-50', border: 'border-sage-100', dot: 'bg-sage-500' }
	};

	let tasks = [];
	let loading = true;
	let error = '';
	let newTitle = '';
	let newStatus = 'Todo';
	let newBlockedReason = '';
	let editingTaskId = null;
	let draggingId = null;
	let dragOverStatus = null;

	onMount(refresh);

	async function refresh() {
		loading = true;
		try {
			tasks = await listTasks();
		} catch (e) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	function tasksFor(status) {
		return tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);
	}

	async function addTask() {
		if (!newTitle.trim()) return;
		try {
			await createTask({
				title: newTitle.trim(),
				status: newStatus,
				blocked_reason: newStatus === 'Blocked' ? newBlockedReason.trim() || null : null
			});
			newTitle = '';
			newBlockedReason = '';
			await refresh();
		} catch (e) {
			error = e.message;
		}
	}

	async function saveTitle(task, title) {
		if (title === task.title) return;
		await updateTask(task.id, { title });
		await refresh();
	}

	async function saveBlockedReason(task, blocked_reason) {
		await updateTask(task.id, { blocked_reason });
		await refresh();
	}

	async function removeTask(id) {
		await deleteTask(id);
		await refresh();
	}

	function handleDragStart(id) {
		draggingId = id;
	}

	async function handleDrop(status) {
		dragOverStatus = null;
		if (draggingId === null) return;
		const task = tasks.find((t) => t.id === draggingId);
		draggingId = null;
		if (!task || task.status === status) return;
		await updateTask(task.id, { status });
		await refresh();
	}
</script>

<div class="min-h-screen bg-linen">
	<header class="border-b border-sand/70 bg-linen/80 backdrop-blur">
		<div class="mx-auto flex max-w-6xl items-center gap-4 px-6 py-8">
			<span
				class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sand bg-parchment shadow-soft"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="currentColor"
					class="h-5 w-5 text-ink"
				>
					<rect x="3" y="4" width="4.5" height="16" rx="1.5" />
					<rect x="9.75" y="4" width="4.5" height="10.5" rx="1.5" opacity="0.7" />
					<rect x="16.5" y="4" width="4.5" height="13.5" rx="1.5" opacity="0.45" />
				</svg>
			</span>
			<div>
				<h1 class="font-serif text-3xl font-medium tracking-tight text-ink">Kanban Board</h1>
				<p class="mt-1 text-sm text-fawn">
					A place to triage tasks and stay organized.
				</p>
			</div>
		</div>
	</header>

	<main class="mx-auto max-w-6xl px-6 py-8">
		{#if error}
			<p class="mb-6 rounded-xl bg-rosewood-50 px-4 py-3 text-sm text-rosewood-700">{error}</p>
		{/if}

		<form
			on:submit|preventDefault={addTask}
			class="mb-8 flex flex-col gap-3 rounded-2xl border border-sand bg-white/70 p-4 shadow-soft"
		>
			<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
				<input
					type="text"
					placeholder="Add a new task…"
					bind:value={newTitle}
					class="flex-1 rounded-lg border border-sand bg-linen/50 px-4 py-2.5 text-sm text-ink placeholder:text-fawn/70 focus:border-clay-300 focus:outline-none focus:ring-2 focus:ring-clay-100"
				/>
				<select
					bind:value={newStatus}
					class="rounded-lg border border-sand bg-linen/50 px-3 py-2.5 text-sm text-ink focus:border-clay-300 focus:outline-none focus:ring-2 focus:ring-clay-100"
				>
					{#each STATUSES as status}
						<option value={status}>{status}</option>
					{/each}
				</select>
				<button
					type="submit"
					class="rounded-lg bg-clay-500 px-5 py-2.5 text-sm font-medium text-white shadow-soft transition hover:bg-clay-700"
				>
					Add task
				</button>
			</div>

			{#if newStatus === 'Blocked'}
				<input
					type="text"
					placeholder="Why is this blocked?"
					bind:value={newBlockedReason}
					class="w-full rounded-md border border-rosewood-100 bg-rosewood-50/60 px-3 py-2 text-sm text-rosewood-700 placeholder:text-rosewood-300 focus:outline-none focus:ring-2 focus:ring-rosewood-100"
				/>
			{/if}
		</form>

		{#if loading}
			<p class="text-sm text-fawn">Loading…</p>
		{:else}
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
				{#each STATUSES as status}
					{@const style = COLUMN_STYLE[status]}
					<div
						class={`flex min-h-[220px] flex-col rounded-2xl border p-3 transition ${style.bg} ${
							dragOverStatus === status ? 'border-clay-300 ring-2 ring-clay-100' : style.border
						}`}
						on:dragover|preventDefault={() => (dragOverStatus = status)}
						on:dragleave={() => (dragOverStatus = null)}
						on:drop={() => handleDrop(status)}
					>
						<h2
							class="mb-3 flex items-center gap-2 px-1 text-xs font-semibold tracking-wide text-ink/70 uppercase"
						>
							<span class={`h-1.5 w-1.5 rounded-full ${style.dot}`}></span>
							{status}
							<span class="ml-auto font-normal text-ink/40">{tasksFor(status).length}</span>
						</h2>

						<div class="flex flex-1 flex-col gap-2">
							{#if tasksFor(status).length === 0}
								<p class="px-1 text-xs italic text-ink/30">Nothing here yet</p>
							{/if}
							{#each tasksFor(status) as task (task.id)}
								<div
									draggable="true"
									on:dragstart={() => handleDragStart(task.id)}
									class="group cursor-grab rounded-xl border border-sand/70 bg-white p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:cursor-grabbing"
								>
									<div class="flex items-start justify-between gap-2">
										{#if editingTaskId === task.id}
											<input
												type="text"
												value={task.title}
												autofocus
												on:blur={(e) => {
													saveTitle(task, e.currentTarget.value);
													editingTaskId = null;
												}}
												on:keydown={(e) => {
													if (e.key === 'Enter') e.currentTarget.blur();
												}}
												class="w-full rounded border border-sand px-1.5 py-0.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-clay-100"
											/>
										{:else}
											<button
												type="button"
												class="block flex-1 text-left text-sm leading-snug text-ink"
												on:click={() => (editingTaskId = task.id)}
											>
												{task.title}
											</button>
										{/if}

										<button
											type="button"
											on:click={() => removeTask(task.id)}
											aria-label="Delete task"
											class="shrink-0 rounded-md p-1 text-fawn/50 opacity-0 transition hover:bg-rosewood-50 hover:text-rosewood-500 group-hover:opacity-100"
										>
											<svg
												xmlns="http://www.w3.org/2000/svg"
												viewBox="0 0 20 20"
												fill="currentColor"
												class="h-4 w-4"
											>
												<path
													fill-rule="evenodd"
													d="M8.75 1a.75.75 0 0 0-.75.75V3H4.5a.75.75 0 0 0 0 1.5h.325l.734 10.28A2.25 2.25 0 0 0 7.8 16.75h4.4a2.25 2.25 0 0 0 2.24-1.97L15.175 4.5H15.5a.75.75 0 0 0 0-1.5H12v-1.25a.75.75 0 0 0-.75-.75h-2.5ZM10 6.5a.75.75 0 0 1 .75.75v6a.75.75 0 0 1-1.5 0v-6A.75.75 0 0 1 10 6.5Zm-2.75.75a.75.75 0 0 0-1.5.06l.25 6a.75.75 0 1 0 1.5-.06l-.25-6Zm5.5-.06a.75.75 0 1 0-1.5-.06l-.25 6a.75.75 0 1 0 1.5.06l.25-6Z"
													clip-rule="evenodd"
												/>
											</svg>
										</button>
									</div>

									{#if task.status === 'Blocked'}
										<input
											type="text"
											placeholder="Why is this blocked?"
											value={task.blocked_reason ?? ''}
											on:blur={(e) => saveBlockedReason(task, e.currentTarget.value)}
											class="mt-2 w-full rounded-md border border-rosewood-100 bg-rosewood-50/60 px-2 py-1 text-xs text-rosewood-700 placeholder:text-rosewood-300 focus:outline-none focus:ring-2 focus:ring-rosewood-100"
										/>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</main>
</div>
