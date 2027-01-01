/* 하루놀이터 공통 공유 헬퍼 — OS 기본 공유 시트(Web Share API) + 클립보드 복사 폴백
 *
 * 사용:
 *   window.DailyPlayShare.share({
 *     title: document.title,            // 공유 시트 제목(선택)
 *     text: buildShareText(),           // 결과 문구(끝에 링크 줄이 포함돼 있어도 됨)
 *     url: '...',                       // 선택 — 생략하면 text 안의 첫 http(s) 주소를 사용
 *     onToast: showToast,               // 복사 폴백 결과 토스트 표시 함수
 *     copySuccessText: '...',           // 복사 성공 시 토스트 문구(선택)
 *     copyFailText: '...'               // 복사 실패 시 토스트 문구(선택)
 *   });
 *
 * 동작 규칙:
 *  - navigator.share 지원 시 OS 공유 시트를 연다. text 안에 링크가 들어 있으면
 *    링크 줄을 본문에서 떼어 url 필드로 따로 넘겨 카톡·메시지에 링크가 두 번 붙지 않게 한다.
 *  - 사용자가 공유 시트를 취소(AbortError)하면 토스트나 복사를 하지 않고 조용히 끝낸다.
 *  - navigator.share 미지원 또는 취소 외 실패 시 클립보드 복사(execCommand 폴백 포함)로
 *    넘어가고 onToast로 복사 결과를 알린다.
 */
(function (global) {
  'use strict';

  var DEFAULT_COPY_SUCCESS = '결과를 복사했어요! 친구에게 붙여넣어 공유해 보세요.';
  var DEFAULT_COPY_FAIL = '복사에 실패했어요. 결과 화면을 길게 눌러 직접 복사해 주세요.';

  function stripTrailingPunctuation(url) {
    return String(url).replace(/[)\].,!?]+$/, '');
  }

  function firstUrl(text) {
    var m = String(text || '').match(/https?:\/\/[^\s<>"']+/);
    return m ? stripTrailingPunctuation(m[0]) : '';
  }

  /* 공유 시트에 넘길 { title, text, url } 생성 — text 안의 링크 줄은 제거해 url과 중복되지 않게 한다. */
  function buildSharePayload(opts) {
    opts = opts || {};
    var title = opts.title ? String(opts.title) : '';
    var text = opts.text ? String(opts.text) : '';
    var url = opts.url ? String(opts.url) : firstUrl(text);
    if (url) {
      var kept = [];
      var lines = text.split(/\r?\n/);
      for (var i = 0; i < lines.length; i++) {
        // 링크가 든 줄은 url 필드로 따로 넘기므로 본문에서 뗀다(링크 중복·불일치 방지)
        if (lines[i].indexOf(url) >= 0 || /https?:\/\//.test(lines[i])) continue;
        kept.push(lines[i]);
      }
      while (kept.length && kept[kept.length - 1].replace(/\s+/g, '') === '') kept.pop();
      text = kept.join('\n');
    }
    var payload = {};
    if (title) payload.title = title;
    if (text) payload.text = text;
    if (url) payload.url = url;
    return payload;
  }

  function canShare() {
    return !!(global.navigator && typeof global.navigator.share === 'function');
  }

  function isAbortError(err) {
    if (!err) return false;
    return err.name === 'AbortError' || err.code === 20;
  }

  /* 클립보드 복사 — navigator.clipboard 실패 시 textarea + execCommand('copy') 폴백 */
  function copyText(text, done) {
    var cb = typeof done === 'function' ? done : function () {};
    var nav = global.navigator;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        var p = nav.clipboard.writeText(text);
        if (p && typeof p.then === 'function') {
          p.then(function () { cb(true); }, function () { cb(legacyCopy(text)); });
          return;
        }
        cb(true);
        return;
      } catch (e) { /* 아래 execCommand 폴백으로 */ }
    }
    cb(legacyCopy(text));
  }

  function legacyCopy(text) {
    if (typeof document === 'undefined' || !document.body) return false;
    var ok = false;
    var ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) { /* 무시 */ }
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    } catch (e) {
      ok = false;
    }
    if (ta) {
      try { document.body.removeChild(ta); } catch (e) { /* 무시 */ }
    }
    return ok;
  }

  function share(opts) {
    opts = opts || {};
    var text = opts.text ? String(opts.text) : '';
    var onToast = typeof opts.onToast === 'function' ? opts.onToast : null;
    var successText = opts.copySuccessText || DEFAULT_COPY_SUCCESS;
    var failText = opts.copyFailText || DEFAULT_COPY_FAIL;

    function fallbackCopy() {
      copyText(text, function (ok) {
        if (onToast) onToast(ok ? successText : failText);
      });
    }

    if (!canShare()) {
      fallbackCopy();
      return;
    }

    var payload = buildSharePayload(opts);
    if (!payload.title && typeof document !== 'undefined' && document.title) {
      payload.title = String(document.title);
    }
    if (!payload.text && !payload.url) {
      fallbackCopy();
      return;
    }
    if (typeof global.navigator.canShare === 'function') {
      try {
        if (!global.navigator.canShare(payload)) {
          fallbackCopy();
          return;
        }
      } catch (e) { /* canShare 판정 실패 시 그대로 공유 시도 */ }
    }

    var result;
    try {
      result = global.navigator.share(payload);
    } catch (err) {
      if (isAbortError(err)) return; /* 취소 → 조용히 무시 */
      fallbackCopy();
      return;
    }
    if (result && typeof result.then === 'function') {
      result.then(function () {
        if (typeof opts.onShared === 'function') opts.onShared(payload);
      }, function (err) {
        if (isAbortError(err)) return; /* 취소 → 토스트도 복사도 없이 조용히 */
        fallbackCopy();
      });
    }
  }

  global.DailyPlayShare = {
    share: share,
    canShare: canShare,
    buildSharePayload: buildSharePayload,
    copyText: copyText,
    isAbortError: isAbortError
  };
})(typeof window !== 'undefined' ? window : this);
