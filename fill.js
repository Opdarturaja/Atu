(() => {
  const fillForm = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt || !txt.trim()) {
        return alert('ক্লিপবোর্ড ফাঁকা! আগে GitHub সাইট থেকে সদস্যদের তথ্য কপি করুন।');
      }
      if (txt.trim().startsWith('javascript:')) {
        return alert('ক্লিপবোর্ডে এখনো বুকমার্ক কোড আছে! আগে GitHub স্ক্যানার থেকে "সব সদস্যের তথ্য কপি করুন" বাটনে চাপ দিন।');
      }

      const data = JSON.parse(txt);
      if (!data.__dssMulti || !Array.isArray(data.members) || data.members.length === 0) {
        return alert('আগে GitHub সাইট থেকে সদস্যদের তথ্য কপি করুন!');
      }

      const list = data.members.slice(0, 10);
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

      const allDropdowns = Array.from(
        document.querySelectorAll('select, [role="combobox"], .v-select, .v-input__slot')
      ).filter(e => e.offsetWidth > 40);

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

        setTimeout(() => {
          dd.click();
          setTimeout(() => {
            const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, [role="option"], li, option'));
            const match = opts.find(o => o.offsetWidth > 0 && matchFn((o.innerText || '').trim()));
            if (match) match.click();
          }, 250);
        }, delayMs);
      };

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
          const txt = (d.innerText || '') + ' ' + (d.parentElement?.innerText || '');
          return txt.includes('লিঙ্গ') || /নারী|পুরুষ|মহিলা/.test(txt);
        });
        if (!genderBox && secDropdowns.length >= 2) {
          genderBox = secDropdowns[1];
        }

        selectGender(genderBox, m.gender, i * 600);
      });

      // প্রতিটি NID / জন্মনিবন্ধন নম্বর আলাদা আলাদা করে ক্লিপবোর্ডে কপি করা
      if (copiedItems.length > 0) {
        copiedItems.forEach((item, idx) => {
          setTimeout(() => {
            navigator.clipboard.writeText(item.nid).catch(() => {});
          }, idx * 450);
        });

        // স্ক্রিনের কোণে আলাদা আলাদা এক-ট্যাপ কপি বাটন দেখানো
        const oldBox = document.getElementById('dss-id-copy-box');
        if (oldBox) oldBox.remove();

        const box = document.createElement('div');
        box.id = 'dss-id-copy-box';
        Object.assign(box.style, {
          position: 'fixed', bottom: '16px', right: '16px', zIndex: '999999',
          background: '#111827', color: '#fff', padding: '10px', borderRadius: '12px',
          boxShadow: '0 6px 20px rgba(0,0,0,0.45)', maxWidth: '280px', fontSize: '13px',
          fontFamily: "'Segoe UI', sans-serif"
        });

        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-weight:bold;">
            <span>📋 আলাদা NID / জন্মনিবন্ধন</span>
            <button id="dss-id-close" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:2px 7px;cursor:pointer;font-weight:bold;">×</button>
          </div>
          ${copiedItems.map((it, idx) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:5px;background:#1f2937;padding:5px 7px;border-radius:8px;">
              <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                <div style="font-size:11px;color:#93c5fd;">${it.name}</div>
                <div style="font-family:monospace;font-size:12px;">${it.nid}</div>
              </div>
              <button class="dss-copy-one" data-nid="${it.nid}" style="background:#059669;color:#fff;border:none;border-radius:6px;padding:5px 9px;cursor:pointer;font-size:12px;font-weight:bold;">কপি</button>
            </div>
          `).join('')}
        `;

        document.body.appendChild(box);
        document.getElementById('dss-id-close').onclick = () => box.remove();
        box.querySelectorAll('.dss-copy-one').forEach(btn => {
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
      alert('অনুমতি দিন (Allow): ' + e.message);
    }
  };

  if (!document.hasFocus()) {
    const old = document.getElementById('dss-tap-btn');
    if (old) old.remove();
    const btn = document.createElement('button');
    btn.id = 'dss-tap-btn';
    btn.innerText = '⚡ এখানে ট্যাপ করে ফর্ম পূরণ করুন';
    Object.assign(btn.style, {
      position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
      zIndex: '999999', background: '#059669', color: '#fff', border: '3px solid #fff',
      padding: '16px 26px', borderRadius: '12px', fontSize: '18px', fontWeight: 'bold',
      boxShadow: '0 6px 20px rgba(0,0,0,0.4)', cursor: 'pointer'
    });
    btn.onclick = () => { btn.remove(); fillForm(); };
    document.body.appendChild(btn);
  } else {
    fillForm();
  }
})();
