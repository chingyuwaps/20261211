(() => {
	const difficultySelect = document.getElementById('difficulty-select');
	const status = document.getElementById('bridge-status');
	const answerRows = document.getElementById('answer-rows');
	const emptyResults = document.getElementById('empty-results');
	const learnerName = document.getElementById('learner-name');
	const exportCsvButton = document.getElementById('export-csv');
	const clearRecordsButton = document.getElementById('clear-records');
	const records = [];
	const seenStatements = new Set();
	let attachedDispatchers = [];
	let lastAnsweredAt = Date.now();
	let isLoading = false;
	let loadedDifficulty = difficultySelect.value;

	function showStatus(message, isError = false) {
		status.textContent = message;
		status.classList.toggle('status-error', isError);
	}

	function addRecord(record) {
		records.push(record);
		emptyResults.hidden = true;

		const row = document.createElement('tr');
		row.className = record.correct ? 'answer-correct' : 'answer-incorrect';
		const values = [
			record.questionNumber,
			record.question,
			record.difficulty,
			record.selectedAnswer,
			record.correct ? '答對，長出蘋果' : '答錯，落下一片葉子',
			`${record.seconds} 秒`,
			new Date(record.answeredAt).toLocaleTimeString()
		];
		const labels = ['題號', '題目', '難度', '你的答案', '結果', '秒數', '作答時間'];
		values.forEach((value, index) => {
			const cell = document.createElement('td');
			cell.dataset.label = labels[index];
			cell.textContent = value;
			row.appendChild(cell);
		});
		answerRows.prepend(row);

		if (typeof window.addAnswerToTree === 'function') {
			window.addAnswerToTree(record);
		} else {
			window.pendingTreeAnswers = window.pendingTreeAnswers || [];
			window.pendingTreeAnswers.push(record);
		}
		showStatus(`已記錄 ${records.length} 次作答`);
	}

	function downloadFile(filename, content, mimeType) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	}

	function exportCsv() {
		const rows = [
			['姓名', '題號', '題目', '難度', '你的答案', '結果', '秒數', '作答時間'],
			...records.map(record => [
				record.name,
				record.questionNumber,
				record.question,
				record.difficulty,
				record.selectedAnswer,
				record.correct ? '答對' : '答錯',
				record.seconds,
				record.answeredAt
			])
		];
		const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
		downloadFile('知識樹作答紀錄.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
	}

	function clearRecords() {
		if (records.length === 0 || !window.confirm('確定要清除所有作答紀錄和樹上的果實嗎？')) return;
		resetRecordsAndTree();
		difficultySelect.disabled = isLoading;
		showStatus('作答紀錄已清除。');
	}

	function resetRecordsAndTree() {
		records.length = 0;
		seenStatements.clear();
		answerRows.replaceChildren();
		emptyResults.hidden = false;
		lastAnsweredAt = Date.now();
		if (typeof window.resetKnowledgeTree === 'function') window.resetKnowledgeTree();
	}

	function handleXAPI(event) {
		const statement = event && event.data && event.data.statement || event && event.statement;
		if (!statement || !statement.verb || !String(statement.verb.id || '').endsWith('/answered')) {
			return;
		}
		if (statement.id && seenStatements.has(statement.id)) return;
		if (statement.id) seenStatements.add(statement.id);

		const extensions = statement.context && statement.context.extensions || {};
		const questionNumber = Number(extensions['http://id.tincanapi.com/extension/ending-point']) || records.length + 1;
		const result = statement.result || {};
		const score = result.score || {};
		const definition = statement.object && statement.object.definition || {};
		const correctPatterns = definition.correctResponsesPattern || [];
		const scoreMax = Number(score.max);
		const scoreRaw = Number(score.raw);
		const hasResponseEvidence = result.response !== undefined && correctPatterns.length > 0;
		const correct = hasResponseEvidence ?
			correctPatterns.some(pattern => String(pattern) === String(result.response)) :
			typeof result.success === 'boolean' ? result.success :
			typeof result.successful === 'boolean' ? result.successful :
			scoreMax > 0 && Number.isFinite(scoreRaw) && scoreRaw >= scoreMax;
		const descriptions = definition.description || {};
		const question = descriptions['zh-TW'] || descriptions['zh-Hant'] || descriptions['zh-hant'] ||
			descriptions['en-US'] || Object.values(descriptions)[0] || '（題目內容未提供）';
		const response = result.response;
		const selectedChoice = (definition.choices || []).find(choice => choice.id === response);
		const selectedDescriptions = selectedChoice && selectedChoice.description || {};
		const selectedAnswer = selectedDescriptions['zh-TW'] || selectedDescriptions['zh-Hant'] ||
			selectedDescriptions['zh-hant'] || selectedDescriptions['en-US'] ||
			Object.values(selectedDescriptions)[0] || response || '未提供';
		const now = Date.now();
		const seconds = Math.max(0, Math.round((now - lastAnsweredAt) / 1000));
		lastAnsweredAt = now;

		addRecord({
			questionNumber,
			question: String(question).replace(/\s+/g, ' ').trim(),
			selectedAnswer: String(selectedAnswer).replace(/\s+/g, ' ').trim(),
			correct,
			difficulty: difficultySelect.selectedOptions[0].textContent,
			seconds,
			answeredAt: new Date(now).toISOString(),
			name: learnerName.value.trim()
		});
	}

	async function connectToH5P() {
		if (isLoading) return;
		isLoading = true;
		difficultySelect.disabled = true;
		showStatus('正在載入數學題庫…');
		try {
			attachedDispatchers.forEach(dispatcher => {
				if (typeof dispatcher.off === 'function') dispatcher.off('xAPI', handleXAPI);
			});
			attachedDispatchers = [];
			const iframe = await window.loadH5PContent(difficultySelect.value);
			if (!iframe) {
				showStatus('H5P 題組尚未載入，請確認使用 Live Server 開啟。', true);
				return;
			}

			const dispatchers = [];
			const addDispatcher = dispatcher => {
				if (dispatcher && typeof dispatcher.on === 'function' && !dispatchers.includes(dispatcher)) {
					dispatchers.push(dispatcher);
				}
			};
			try {
				addDispatcher(window.H5P && window.H5P.externalDispatcher);
			} catch (error) {
				showStatus(`讀取外層 H5P 事件中心失敗：${error.message}`, true);
			}
			try {
				addDispatcher(iframe.contentWindow.H5P && iframe.contentWindow.H5P.externalDispatcher);
			} catch (error) {
				showStatus(`讀取 iframe H5P 事件中心失敗：${error.message}`, true);
			}
			if (dispatchers.length === 0) {
				showStatus('H5P 已載入，但外層頁面沒有 H5P 事件中心。', true);
				return;
			}

			dispatchers.forEach(dispatcher => dispatcher.on('xAPI', handleXAPI));
			attachedDispatchers = dispatchers;
			loadedDifficulty = difficultySelect.value;
			showStatus('已連接 H5P 答題事件，請答對一題測試蘋果。');
		} catch (error) {
			showStatus(`連接 H5P 失敗：${error.message}`, true);
		} finally {
			isLoading = false;
			difficultySelect.disabled = false;
		}
	}

	function changeDifficulty() {
		if (isLoading) return;
		const nextDifficulty = difficultySelect.value;
		if (nextDifficulty === loadedDifficulty) return;
		if (records.length > 0) {
			const continueChange = window.confirm('切換難度會清除目前這一輪的作答紀錄和樹上的蘋果，要繼續嗎？');
			if (!continueChange) {
				difficultySelect.value = loadedDifficulty;
				return;
			}
		}
		const nextUrl = new URL(window.location.href);
		nextUrl.searchParams.set('level', nextDifficulty);
		window.location.assign(nextUrl.href);
	}

	try {
		learnerName.value = localStorage.getItem('knowledge-tree-learner-name') || '';
		learnerName.addEventListener('input', () => localStorage.setItem('knowledge-tree-learner-name', learnerName.value.trim()));
	} catch (error) {
		learnerName.value = '';
	}
	exportCsvButton.addEventListener('click', exportCsv);
	clearRecordsButton.addEventListener('click', clearRecords);
	difficultySelect.addEventListener('change', changeDifficulty);
	connectToH5P();
})();
