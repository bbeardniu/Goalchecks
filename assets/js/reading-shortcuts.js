(function (_doc$body) {
  'use strict';

  const win = window;
  const doc = document;
  if (((_doc$body = doc.body) === null || _doc$body === void 0 || (_doc$body = _doc$body.dataset) === null || _doc$body === void 0 ? void 0 : _doc$body.beardUnavailable) === 'true') return;
  if (typeof win.addEventListener !== 'function') return;

  let stopped = false;

  function isEditable(target) {var _target$closest;
    return Boolean(target && (target.isContentEditable || ((_target$closest = target.closest) === null || _target$closest === void 0 ? void 0 : _target$closest.call(target, 'input,textarea,select,[contenteditable]:not([contenteditable="false"])'))));
  }

  function stopAssessment() {
    // The launcher must finish its shared clock and report through the same
    // control as a mouse/touch Stop, rather than only stopping a native timer.
    if (typeof win.BeardStopAssessment === 'function') return win.BeardStopAssessment();
    if (stopped) return false;

    const control = doc.getElementById('beard-finish-read') ||
    doc.getElementById('stopBtn') || doc.getElementById('stopButton') ||
    doc.querySelector('button[onclick*="stopTimer"]');
    if (control && !control.disabled && !control.hidden) {
      stopped = true;
      control.click();
      return true;
    }
    return false;
  }

  function rearm() {stopped = false;}
  doc.addEventListener('beard:run-start', rearm);
  doc.addEventListener('beard:settings-changed', rearm);
  doc.addEventListener('beard:assessment-stop', () => {stopped = true;});
  doc.addEventListener('change', (event) => {var _event$target, _event$target$matches;
    if ((_event$target = event.target) !== null && _event$target !== void 0 && (_event$target$matches = _event$target.matches) !== null && _event$target$matches !== void 0 && _event$target$matches.call(_event$target, 'select')) rearm();
  });
  doc.addEventListener('click', (event) => {var _event$target2, _event$target2$closes;
    const control = (_event$target2 = event.target) === null || _event$target2 === void 0 || (_event$target2$closes = _event$target2.closest) === null || _event$target2$closes === void 0 ? void 0 : _event$target2$closes.call(_event$target2, 'button,input[type="button"],input[type="submit"]');
    if (!control) return;
    const label = (control.textContent || control.value || '').trim();
    if (/^(stop|finish|end)(\s|$)/i.test(label) ||
    /^(stopBtn|stopButton|beard-finish-read)$/.test(control.id)) {
      stopped = true;
      return;
    }
    if (/^(start|reset|restart|play again|try again|new check)(\s|$)/i.test(label)) rearm();
  }, true);

  win.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey ||
    event.isComposing || isEditable(event.target)) return;
    if (event.key !== '3') {
      // Standalone passages also have keyboard Start/Reset controls. A later
      // read must be stoppable even when no button was clicked to start it.
      if (!event.repeat && /^[145]$/.test(event.key) &&
      doc.querySelector('button[onclick*="startTimer"]')) rearm();
      return;
    }
    // Capture at the window so old document handlers cannot grade answer 3 or
    // reset a fluency timer before the assessment has been stopped.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) stopAssessment();
  }, true);

  const stopControl = doc.getElementById('stopBtn') || doc.getElementById('stopButton') ||
  doc.querySelector('button[onclick*="stopTimer"]');
  if (stopControl) {
    stopControl.setAttribute('aria-keyshortcuts', '3');
    stopControl.title = 'Stop assessment (3)';
  }
})();