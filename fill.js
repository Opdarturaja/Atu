(() => {
  const showPanel = () => {
    const old = document.getElementById('dss-floating-panel');
    if (old) old.remove();

    const panel = document.createElement('div');
    panel.id = 'dss-floating-panel';
    Object.assign(panel.style, {
      position: 'fixed', bottom: '16px', right: '16px', zIndex: '999999',
      background: '#111827', color: '#fff', padding: '12px', borderRadius: '14px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.45)', width: '280px',
      fontFamily: "'Segoe UI', sans-serif", fontSize: '13px', border: '2px solid #2563eb'
    });

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:bold;font-size:14px;">
        <span>⚡ DSS Auto-Fill</span>
        <button id="dss-close-panel" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:2px 8px;cursor:pointer;font-weight:bold;">×</button>
      </div>
      <button id="dss-btn-fill" style="width:100%;background:#059669;color:#fff;border:none;border-radius:8px;padding:12px;font-size:15px;font-weight:bold;cursor:pointer;margin-bottom:6px;">
        ⚡ পেজ অটো-ফিল করুন
      </button>
      <div id="dss-panel-msg" style="font-size:12px;color:#93c5fd;text-align:center;"></div>
      <div id="dss-id-list"></div>
    `;

    document.body.appendChild(panel);
    document.getElementById('dss-close-panel').onclick = () => panel.remove();
    document.getElementById('dss-btn-fill').onclick = runAutoFill;
  };

  // প্রতিটি নম্বর আলাদা আলাদা করে অটো-কপি করার হেল্পার
  const autoCopyOneByOne = (items, msgEl) => {
    items.forEach((it, idx) => {
      setTimeout(() => {
        navigator.clipboard.writeText(it.nid).then(() => {
          if (idx === items.length - 1) {
            msgEl.style.color = '#34d399';
            msgEl.innerText = `✅ সব ${items.length}টি নম্বর আলাদাভাবে অটো-কপি হয়েছে!`;
          }
        }).catch(() => {});
      }, idx * 500);
    });
  };

  // স্ক্রিনশটের ৪টি হ্যাঁ/না প্রশ্নে অটো "না" সিলেক্ট করার হেল্পার
  const selectAllNoRadios = () => {
    const targetQuestions = [
      'সরকারি চাকুরিজীবী',
      'MPO',
      'প্রতিবন্ধী',
      'সামাজিক নিরাপত্তা',
      'প্রশিক্ষণ বা আর্থিক সুবিধা'
    ];

    const radios = Array.from(document.querySelectorAll('input[type="radio"]'));
    radios.forEach(r => {
      // এই রেডিও বাটনটির লেবেল টেক্সট বের করা
      let labelText = '';
      if (r.id) {
        const lbl = document.querySelector(`label[for="${r.id}"]`);
        if (lbl) labelText = (lbl.innerText || '').trim();
      }
      if (!labelText && r.closest('label')) {
        labelText = (r.closest('label').innerText || '').trim();
      }
      if (!labelText && r.parentElement) {
        labelText = (r.parentElement.innerText || '').trim();
      }

      // শুধুমাত্র "না" রেডিও বাটন হলে
      if (labelText === 'না' || r.value === 'না' || r.value === '0' || r.value === 'false' || /^no$/i.test(r.value)) {
        // উপরের কয়েকটি প্যারেন্ট চেক করে দেখা এটি আমাদের ৪টি প্রশ্নের কোনোটি কি না
        let p = r.parentElement;
        let blockText = '';
        for (let k = 0; k < 5 && p; k++) {
          blockText += ' ' + (p.innerText || '');
          p = p.parentElement;
        }
        const isTarget = targetQuestions.some(q => blockText.includes(q));
        if (isTarget && !r.checked) {
          r.click();
          r.checked = true;
          r.dispatchEvent(new Event('input', { bubbles: true }));
          r.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
  };

  // লিঙ্গ সিলেক্ট করার শক্তিশালী হেল্পার
  const selectGender = (dd, genderVal, delayMs) => {
    if (!dd || !genderVal) return;
    const isFemale = /নারী|মহিলা|female/i.test(genderVal);
    const matchFn = (t) => isFemale ? /নারী|মহিলা|female/i.test(t) : /পুরুষ|male/i.test(t);

    if (dd.tagName === 'SELECT') {
      const opt = Array.from(dd.options).find(o => matchFn(o.text || o.value || ''));
      if (opt) {
        dd.value = opt.value;
        dd.dispatchEvent(new Event('input', { bubbles: true }));
        dd.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }

    // Vuetify / Custom dropdown
    setTimeout(() => {
      dd.focus();
      dd.click();
      setTimeout(() => {
        const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, [role="option"], li, option'));
        const match = opts.find(o => o.offsetWidth > 0 && matchFn((o.innerText || '').trim()));
        if (match) {
          match.click();
        }
      }, 280);
    }, delayMs);
  };

  const runAutoFill = async () => {
    const msg = document.getElementById('dss-panel-msg');
    const idList = document.getElementById('dss-id-list');
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt || !txt.trim()) {
        msg.innerText = '❌ ক্লিপবোর্ড ফাঁকা! আগে স্ক্যানার থেকে কপি করুন।';
        return;
      }
      if (txt.trim().startsWith('javascript:')) {
        msg.innerText = '❌ আগে স্ক্যানার থেকে তথ্য কপি করুন!';
        return;
      }

      const data = JSON.parse(txt);
      const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      const setVal = (el, val) => {
        if (!el || !val) return;
        el.focus();
        nativeSetter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.blur();
      };

      const allInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) &&
        !e.readOnly &&
        e.getAttribute('aria-haspopup') !== 'listbox' &&
        e.offsetWidth > 40
      );

      const allDropdowns = Array.from(
        document.querySelectorAll('select, [role="combobox"], .v-select, .v-input__slot')
      ).filter(e => e.offsetWidth > 40);

      // ১ম ধাপ (যাচাইকরণ পেজ)
      if (data.__dssStep1) {
        if (allInputs.length >= 4) {
          setVal(allInputs[0], data.nameBn);
          setVal(allInputs[1], data.nameEn);
          setVal(allInputs[2], data.nid);
          setVal(allInputs[3], data.dob);
        }
        const genderBox = allDropdowns.find(e => (e.innerText || '').match(/নারী|পুরুষ|লিঙ্গ/));
        selectGender(genderBox, data.gender, 0);
        if (data.nid) {
          navigator.clipboard.writeText(String(data.nid).trim()).catch(() => {});
        }
        msg.style.color = '#34d399';
        msg.innerText = '✅ যাচাইকরণ পূরণ ও NID কপি হয়েছে!';
        return;
      }

      // ২য় ধাপ (একাধিক সদস্য)
      if (!data.__dssMulti || !Array.isArray(data.members) || data.members.length === 0) {
        msg.innerText = '❌ সঠিক তথ্য কপি করা নেই!';
        return;
      }

      const list = data.members.slice(0, 10);
      let startIndices = [];
      allInputs.forEach((inp, idx) => {
        let p = inp.parentElement;
        let combinedText = '';
        for (let k = 0; k < 4 && p; k++) {
          combinedText += ' ' + (p.innerText || '');
          p = p.parentElement;
        }
        if (combinedText.includes('সম্পূর্ণ নাম বাংলা')) {
          if (startIndices.length === 0 || idx - startIndices[startIndices.length - 1] >= 4) {
            startIndices.push(idx);
          }
        }
      });

      if (startIndices.length === 0 && allInputs.length >= 6) {
        for (let idx = 0; idx < allInputs.length; idx += 7) {
          startIndices.push(idx);
        }
      }

      const emptyStarts = startIndices.filter(idx => (allInputs[idx]?.value || '').trim().length === 0);
      const targetStarts = emptyStarts.length > 0 ? emptyStarts : startIndices.slice(1);

      let copiedItems = [];
      list.forEach((m, i) => {
        const sIdx = targetStarts[i];
        if (sIdx === undefined) return;

        setVal(allInputs[sIdx], m.nameBn);
        setVal(allInputs[sIdx + 1], m.nameEn);
        setVal(allInputs[sIdx + 2], m.fatherBn);
        setVal(allInputs[sIdx + 3], m.motherBn);
        setVal(allInputs[sIdx + 4], m.dob);
        setVal(allInputs[sIdx + 5], m.nid);

        if (m.nid) {
          copiedItems.push({ name: m.nameBn || m.nameEn || `সদস্য ${i + 1}`, nid: String(m.nid).trim() });
        }

        const startEl = allInputs[sIdx];
        const posInAll = startIndices.indexOf(sIdx);
        const nextStartIdx = posInAll >= 0 && posInAll + 1 < startIndices.length ? startIndices[posInAll + 1] : -1;
        const endEl = nextStartIdx !== -1 ? allInputs[nextStartIdx] : null;

        const secDropdowns = allDropdowns.filter(dd => {
          const afterStart = (startEl.compareDocumentPosition(dd) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
          const beforeEnd = !endEl || (endEl.compareDocumentPosition(dd) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
          return afterStart && beforeEnd;
        });

        let genderBox = secDropdowns.find(d => {
          const t = (d.innerText || '') + ' ' + (d.parentElement?.innerText || '');
          return t.includes('লিঙ্গ') || /নারী|পুরুষ|মহিলা/.test(t);
        });
        if (!genderBox && secDropdowns.length >= 2) genderBox = secDropdowns[1];

        selectGender(genderBox, m.gender, i * 650);
      });

      // ৪টি হ্যাঁ/না প্রশ্নে অটো "না" সিলেক্ট করা
      selectAllNoRadios();

      if (copiedItems.length > 0) {
        autoCopyOneByOne(copiedItems, msg);

        idList.innerHTML = copiedItems.map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;background:#1f2937;padding:5px 7px;border-radius:8px;">
            <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              <div style="font-size:11px;color:#93c5fd;">${it.name}</div>
              <div style="font-family:monospace;font-size:12px;">${it.nid}</div>
            </div>
            <button class="dss-copy-one" data-nid="${it.nid}" style="background:#059669;color:#fff;border:none;border-radius:6px;padding:5px 9px;cursor:pointer;font-size:12px;font-weight:bold;">কপি</button>
          </div>
        `).join('');

        idList.querySelectorAll('.dss-copy-one').forEach(btn => {
          btn.onclick = () => {
            navigator.clipboard.writeText(btn.getAttribute('data-nid')).then(() => {
              const prev = btn.innerText;
              btn.innerText = '✓';
              btn.style.background = '#2563eb';
              setTimeout(() => { btn.innerText = prev; btn.style.background = '#059669'; }, 900);
            }).catch(() => {});
          };
        });
      }
    } catch (e) {
      msg.style.color = '#f87171';
      msg.innerText = '❌ এরর: ' + e.message;
    }
  };

  showPanel();
})();
