((_window$addEventListe, _window2) => {
  'use strict';
  const numberWords = Object.freeze(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']);
  function validateValues(values) {
    if (!Array.isArray(values) || !values.length || values.some((value) => !Number.isInteger(value) || value < 0 || value > 10)) throw new Error('Choose at least one number from 0 through 10.');
    return [...new Set(values)].sort((a, b) => a - b);
  }
  function shuffled(values, random) {const result = values.slice();for (let i = result.length - 1; i > 0; i--) {const value = Math.max(0, Math.min(1 - Number.EPSILON, Number(random()) || 0)),j = Math.floor(value * (i + 1));[result[i], result[j]] = [result[j], result[i]];}return result;}
  function createGenerator(values, random = Math.random) {const selected = validateValues(values);let bag = [],previous = null;return Object.freeze({ next() {if (!bag.length) {bag = shuffled(selected, random);if (bag.length > 1 && bag.at(-1) === previous) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];}previous = bag.pop();return previous;} });}
  function parseNumber(raw) {const text = String(raw !== null && raw !== void 0 ? raw : '').trim();if (!/^\d+$/.test(text) || text.length > 12) return { valid: false, value: null };const value = Number(text);return Number.isSafeInteger(value) ? { valid: true, value } : { valid: false, value: null };}
  window.BeardListenNumbers = Object.freeze({ numberWords, validateValues, createGenerator, parseNumber });
  if (typeof document === 'undefined' || !document.getElementById('numberChoices')) return;
  const $ = (id) => document.getElementById(id),answer = $('answer'),summary = $('summary'),feedback = $('feedback'),hearButton = $('hearNumber'),status = $('listeningStatus');
  const boxes = [...document.querySelectorAll('input[name="listeningNumber"]')];
  const synth = window.speechSynthesis,canSpeak = Boolean(synth && typeof synth.speak === 'function' && typeof window.SpeechSynthesisUtterance === 'function');
  let generator = null,current = null,active = false,locked = true,heard = false,presentedAt = null,hearCount = 0,startedAt = null,stoppedSeconds = 0,stoppedDate = null,history = [],attempts = 0,correct = 0,timer = null,nextTimer = null,utterance = null,speechToken = 0,promptToken = 0,speechTimer = null,speechReadyAt = 0;
  const random = () => {var _window$BeardRun$rand, _window$BeardRun, _window$BeardRun$rand2;return (_window$BeardRun$rand = (_window$BeardRun = window.BeardRun) === null || _window$BeardRun === void 0 || (_window$BeardRun$rand2 = _window$BeardRun.random) === null || _window$BeardRun$rand2 === void 0 ? void 0 : _window$BeardRun$rand2.call(_window$BeardRun)) !== null && _window$BeardRun$rand !== void 0 ? _window$BeardRun$rand : Math.random();},escape = (value) => String(value !== null && value !== void 0 ? value : '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function selection() {return boxes.filter((box) => box.checked).map((box) => Number(box.value));}
  function level() {return 'Listen and type numbers · ' + selection().join(', ');}
  function elapsed() {return active ? Math.max(0, (Date.now() - startedAt) / 1000) : stoppedSeconds;}
  function setStatus(text, error = false) {status.textContent = text;status.className = 'listening-status' + (error ? ' is-error' : '');}
  function stats() {$('attempts').textContent = 'Attempts: ' + attempts;$('attempts').dataset.beardCorrect = String(correct);$('score').textContent = 'Score: ' + (attempts ? Math.round(correct / attempts * 100) : 0) + '%';}
  function stopSpeech({ cancel = true } = {}) {speechToken++;clearTimeout(speechTimer);speechTimer = null;utterance = null;hearButton.removeAttribute('aria-busy');if (cancel) try {var _synth$cancel;if (synth !== null && synth !== void 0 && synth.speaking || synth !== null && synth !== void 0 && synth.pending) speechReadyAt = Math.max(speechReadyAt, Date.now() + 70);synth === null || synth === void 0 || (_synth$cancel = synth.cancel) === null || _synth$cancel === void 0 || _synth$cancel.call(synth);} catch {}}
  function cancelTimers() {clearTimeout(nextTimer);nextTimer = null;clearInterval(timer);timer = null;stopSpeech();}
  function problemText(number) {return 'Spoken number: ' + numberWords[number] + ' (' + number + ').';}
  function enableAnswer() {answer.disabled = !active || locked || !heard;$('submitBtn').disabled = answer.disabled;}
  function next() {
    if (!active) return false;clearTimeout(nextTimer);nextTimer = null;stopSpeech();promptToken++;
    current = generator.next();locked = false;heard = false;presentedAt = null;hearCount = 0;answer.value = '';answer.removeAttribute('aria-invalid');enableAnswer();
    $('answerHelp').textContent = 'Listen first. After the voice finishes, type your answer and choose Check answer or press Enter. You can hear the same number again.';
    $('problem').textContent = 'Listen, then type the number you hear.';$('problem').dataset.beardProblem = 'Listen, then type the number you hear.';
    hearButton.disabled = !canSpeak;$('nextBtn').disabled = true;feedback.textContent = '';feedback.className = '';
    setStatus(canSpeak ? 'Choose Hear number when you are ready. You can listen again.' : 'Number audio is unavailable in this browser. Try a browser with device speech enabled.', !canSpeak);
    return true;
  }
  function hear() {
    if (!active || locked || current === null) return false;
    const wasSpeaking = Boolean((synth === null || synth === void 0 ? void 0 : synth.speaking) || (synth === null || synth === void 0 ? void 0 : synth.pending));
    stopSpeech({ cancel: wasSpeaking });
    if (!canSpeak) {setStatus('Number audio is unavailable in this browser. Try a browser with device speech enabled.', true);return false;}
    const token = speechToken,question = promptToken;let didStart = false,voiceStartedAt = null;
    const stillCurrent = () => active && !locked && token === speechToken && question === promptToken;
    function play() {
      speechTimer = null;if (!stillCurrent()) return;
      const remaining = speechReadyAt - Date.now();if (remaining > 0) {speechTimer = setTimeout(play, remaining);return;}
      try {var _synth$resume;
        utterance = new window.SpeechSynthesisUtterance(numberWords[current]);
        const voices = typeof synth.getVoices === 'function' ? synth.getVoices() || [] : [],voice = voices.find((v) => /^en[-_]US$/i.test(v.lang) && v.default) || voices.find((v) => /^en[-_]US$/i.test(v.lang)) || voices.find((v) => /^en(?:[-_]|$)/i.test(v.lang));
        utterance.lang = (voice === null || voice === void 0 ? void 0 : voice.lang) || 'en-US';if (voice) utterance.voice = voice;utterance.rate = .85;utterance.pitch = 1;utterance.volume = 1;
        utterance.onstart = () => {if (!stillCurrent()) return;didStart = true;voiceStartedAt = Date.now();setStatus('Listening…');};
        utterance.onend = () => {var _window$matchMedia, _window;if (!stillCurrent()) return;if (!didStart) {stopSpeech();setStatus('The voice could not play. Try Hear number again and check the device volume.', true);return;}speechToken++;utterance = null;hearButton.removeAttribute('aria-busy');if (presentedAt === null) presentedAt = voiceStartedAt;heard = true;hearCount++;enableAnswer();setStatus('Now type the number you heard. Hear number plays it again.');if ((_window$matchMedia = (_window = window).matchMedia) !== null && _window$matchMedia !== void 0 && _window$matchMedia.call(_window, '(pointer:fine)').matches) answer.focus({ preventScroll: true });};
        utterance.onerror = () => {if (!stillCurrent()) return;stopSpeech();enableAnswer();setStatus('The voice could not play. Try Hear number again and check the device volume.', true);};
        (_synth$resume = synth.resume) === null || _synth$resume === void 0 || _synth$resume.call(synth);synth.speak(utterance);
      } catch {stopSpeech();enableAnswer();setStatus('The voice could not play. Try Hear number again and check the device volume.', true);}
    }
    hearButton.setAttribute('aria-busy', 'true');setStatus('Listening…');
    // iOS may silence speech if an active utterance is canceled and replaced in the same instant.
    // The first utterance remains directly inside the Hear button's user gesture.
    const wait = Math.max(0, speechReadyAt - Date.now());if (wait) speechTimer = setTimeout(play, wait);else play();
    return true;
  }
  function respond() {
    if (!active || locked || current === null) return false;
    if (!canSpeak) {setStatus('Number audio is unavailable in this browser. Try a browser with device speech enabled.', true);return false;}
    if (!heard || presentedAt === null) {setStatus('Choose Hear number and let the voice finish before answering.');return false;}
    const raw = answer.value.trim(),parsed = parseNumber(raw);
    if (!parsed.valid) {answer.setAttribute('aria-invalid', 'true');$('answerHelp').textContent = 'Enter the number using digits only, such as 0. Leave out words, signs, spaces between digits, and decimal points.';return false;}
    locked = true;stopSpeech();answer.removeAttribute('aria-invalid');attempts++;const outcome = parsed.value === current;if (outcome) correct++;
    history.push({ problem: problemText(current), answer: raw, expected: current, spokenWord: numberWords[current], correct: outcome, outcome, seconds: Math.max(0, (Date.now() - presentedAt) / 1000), elapsedSeconds: elapsed(), hearCount });
    $('problem').dataset.beardProblem = problemText(current);answer.disabled = true;hearButton.disabled = true;$('submitBtn').disabled = true;$('nextBtn').disabled = false;stats();feedback.textContent = outcome ? 'Correct!' : 'Incorrect. The number was ' + current + '.';feedback.className = outcome ? 'good' : 'bad';
    nextTimer = setTimeout(next, 750);return true;
  }
  function state() {var _stoppedDate;return { assessment: document.title, skill: 'Writing numerals from spoken numbers', level: level(), active, attempts, correct, errors: attempts - correct, seconds: elapsed(), date: (_stoppedDate = stoppedDate) === null || _stoppedDate === void 0 ? void 0 : _stoppedDate.toISOString(), scoreType: 'Accuracy', score: attempts ? correct / attempts : null, percentage: attempts ? Math.round(correct / attempts * 100) : null, pending: false, selectedNumbers: selection(), supports: 'Spoken number prompts; numbers: ' + selection().join(', '), notes: 'Response time starts when the first successfully completed number audio begins and includes listening and typing. Replays do not restart the response clock. The total assessment clock starts when the list is selected.', current: current === null ? null : { heard, hearCount, number: locked || !active ? current : null }, responses: history.map((row) => ({ ...row })) };}
  function renderReport() {
    summary.innerHTML = '<h2>Listen &amp; Type Results</h2><p><strong>' + escape(stoppedDate.toLocaleDateString()) + ' · ' + (attempts ? Math.round(correct / attempts * 100) + '%' : 'No responses') + '</strong><br>' + escape(level()) + '<br>Correct: ' + correct + ' / ' + attempts + ' · Total time: ' + stoppedSeconds.toFixed(1) + ' seconds</p><div class="listening-result-cards">' + history.map((row, index) => '<article class="listening-result-card" data-beard-response-index="' + index + '" tabindex="0" role="button" title="Right-click to switch Correct / Incorrect"><span>' + (index + 1) + '. ' + escape(row.problem) + '</span><strong class="' + (row.correct ? 'good' : 'bad') + '">' + escape(row.answer) + '</strong><small>' + row.seconds.toFixed(1) + ' s · Heard ' + row.hearCount + (row.hearCount === 1 ? ' time' : ' times') + '</small></article>').join('') + '</div><p class="note">' + escape(state().notes) + '</p><div class="controls"><button type="button" id="reportReset">Reset check</button><button type="button" id="reportPrint">Print / Save PDF</button></div>';
    summary.style.display = 'block';$('reportReset').addEventListener('click', requestReset);$('reportPrint').addEventListener('click', () => window.print());
  }
  function stop() {if (!active) return false;stoppedSeconds = elapsed();stoppedDate = new Date();active = false;locked = true;cancelTimers();promptToken++;$('workArea').hidden = true;enableAnswer();hearButton.disabled = true;$('nextBtn').disabled = true;$('stopBtn').disabled = true;feedback.textContent = '';renderReport();document.dispatchEvent(new CustomEvent('beard:assessment-stop', { detail: { state: state() } }));return true;}
  function reset() {cancelTimers();promptToken++;generator = null;current = null;active = false;locked = true;heard = false;presentedAt = null;hearCount = 0;startedAt = null;stoppedSeconds = 0;stoppedDate = null;history = [];attempts = 0;correct = 0;summary.replaceChildren();summary.style.display = 'none';$('workArea').hidden = false;answer.value = '';answer.removeAttribute('aria-invalid');enableAnswer();hearButton.disabled = true;$('nextBtn').disabled = true;$('stopBtn').disabled = true;feedback.textContent = '';feedback.className = '';$('timer').textContent = 'Time: 0s';$('problem').textContent = 'Listen, then type the number you hear.';$('problem').dataset.beardProblem = 'Listen, then type the number you hear.';document.body.dataset.beardLevel = level();stats();}
  function start() {reset();generator = createGenerator(selection(), random);active = true;startedAt = Date.now();$('stopBtn').disabled = false;timer = setInterval(() => $('timer').textContent = 'Time: ' + Math.floor(elapsed()) + 's', 250);next();}
  function requestReset() {reset();document.dispatchEvent(new CustomEvent('beard:settings-changed', { detail: { level: level(), skill: 'Writing numerals from spoken numbers' } }));if (!document.body.dataset.beardAutoStart) start();}
  function correctResponse(index, outcome) {if (active || !Number.isInteger(index) || index < 0 || index >= history.length || typeof outcome !== 'boolean') return false;history[index].correct = outcome;history[index].outcome = outcome;correct = history.filter((row) => row.correct).length;stats();renderReport();document.dispatchEvent(new CustomEvent('beard:report-updated'));return true;}
  hearButton.addEventListener('click', hear);$('submitBtn').addEventListener('click', respond);$('nextBtn').addEventListener('click', () => {if (active && locked) next();});answer.addEventListener('keydown', (event) => {if (event.key === 'Enter' && !event.repeat) {event.preventDefault();respond();}});$('stopBtn').addEventListener('click', stop);$('resetBtn').addEventListener('click', requestReset);
  boxes.forEach((box) => box.addEventListener('change', () => {if (!selection().length) {box.checked = true;$('settingHelp').textContent = 'Keep at least one number selected. Your current assessment has not changed.';return;}$('settingHelp').textContent = 'Choose any combination. Keep at least one number selected. Changing the numbers starts a fresh assessment.';requestReset();}));
  for (const [id, max] of [['presetThree', 3], ['presetFive', 5], ['presetTen', 10]]) $(id).addEventListener('click', () => {boxes.forEach((box) => box.checked = Number(box.value) <= max);$('settingHelp').textContent = 'Numbers 0 through ' + max + ' selected. A fresh assessment has started.';requestReset();});
  if (window.top === window) {summary.addEventListener('contextmenu', (event) => {var _event$target$closest, _event$target, _history$index;const card = (_event$target$closest = (_event$target = event.target).closest) === null || _event$target$closest === void 0 ? void 0 : _event$target$closest.call(_event$target, '[data-beard-response-index]');if (!card || active) return;const index = Number(card.dataset.beardResponseIndex);if (correctResponse(index, !((_history$index = history[index]) !== null && _history$index !== void 0 && _history$index.correct))) event.preventDefault();});summary.addEventListener('keydown', (event) => {var _event$target$matches, _event$target2, _event$target$closest2, _event$target3, _history$index2;if (event.repeat || !['Enter', ' '].includes(event.key) || (_event$target$matches = (_event$target2 = event.target).matches) !== null && _event$target$matches !== void 0 && _event$target$matches.call(_event$target2, 'button,a,input,select')) return;const card = (_event$target$closest2 = (_event$target3 = event.target).closest) === null || _event$target$closest2 === void 0 ? void 0 : _event$target$closest2.call(_event$target3, '[data-beard-response-index]');if (!card || active) return;const index = Number(card.dataset.beardResponseIndex);if (correctResponse(index, !((_history$index2 = history[index]) !== null && _history$index2 !== void 0 && _history$index2.correct))) event.preventDefault();});}
  document.addEventListener('beard:run-start', start);(_window$addEventListe = (_window2 = window).addEventListener) === null || _window$addEventListe === void 0 || _window$addEventListe.call(_window2, 'pagehide', stopSpeech);
  const params = new URLSearchParams(location.search || '');if (params.has('numbers')) {try {const values = validateValues(params.get('numbers').split(',').map((text) => /^\d+$/.test(text) ? Number(text) : NaN));boxes.forEach((box) => box.checked = values.includes(Number(box.value)));} catch {}}
  window.BeardAssessment = { start, reset, stop, getState: state, correctResponse };window.BeardAssessmentState = { getReport: state, reset, stop, correctResponse };
  if (document.body.dataset.beardAutoStart) reset();else start();
})();