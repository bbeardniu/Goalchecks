(function () {
  'use strict';
  function attach(doc, banner) {var _win$visualViewport, _doc$fonts;
    const win = doc.defaultView;
    doc.documentElement.classList.add('beard-assessment-root');
    doc.body.classList.add('beard-assessment-page');
    let frame = null,previous = 0;
    function measure() {
      frame = null;
      const bottom = Math.ceil(banner.getBoundingClientRect().bottom);
      if (!Number.isFinite(bottom) || bottom <= 0) return;
      const space = bottom + 24;
      if (space === previous) return;
      previous = space;
      doc.documentElement.style.setProperty('--beard-header-space', space + 'px');
      doc.documentElement.style.setProperty('--beard-header-height', bottom + 'px');
    }
    function schedule() {
      if (frame === null) frame = win.requestAnimationFrame(measure);
    }
    measure();
    const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(schedule) : null;
    observer === null || observer === void 0 || observer.observe(banner);
    win.addEventListener('resize', schedule);
    (_win$visualViewport = win.visualViewport) === null || _win$visualViewport === void 0 || _win$visualViewport.addEventListener('resize', schedule);
    (_doc$fonts = doc.fonts) === null || _doc$fonts === void 0 || (_doc$fonts = _doc$fonts.ready) === null || _doc$fonts === void 0 || _doc$fonts.then(schedule).catch(() => {});
    win.addEventListener('pagehide', (event) => {var _win$visualViewport2;
      if (event !== null && event !== void 0 && event.persisted) return;
      observer === null || observer === void 0 || observer.disconnect();
      if (frame !== null) win.cancelAnimationFrame(frame);
      win.removeEventListener('resize', schedule);
      (_win$visualViewport2 = win.visualViewport) === null || _win$visualViewport2 === void 0 || _win$visualViewport2.removeEventListener('resize', schedule);
    });
    return { measure };
  }
  window.BeardAssessmentLayout = Object.freeze({ attach });
})();