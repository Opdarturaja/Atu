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

  // প্রতিটি NID / জন্মনিবন্ধন আলাদা আলাদা অটো-কপি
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

  // সব "হ্যাঁ / না" Vuetify v-radio-group-এ অটো "না" সিলেক্ট করা
  const selectAllNoRadios = () => {
    document.querySelectorAll('.v-input--radio-group').forEach(group => {
      if (group.classList.contains('v-input--is-disabled')) return;
      const gText = (group.innerText || '').trim();
      if (!gText.includes('হ্যা') || !gText.includes('না')) return;

      const radios = Array.from(group.querySelectorAll('.v-radio'));
      const noRadio = radios.find(r => {
        const lbl = r.querySelector('label');
        const t = (lbl ? lbl.innerText : r.innerText || '').trim();
        return t === 'না';
      });

      if (noRadio) {
        const inp = noRadio.querySelector('input[type="radio"]');
        const lbl = noRadio.querySelector('label');
        if (inp && !inp.checked) {
          if (lbl) lbl.click();
          else inp.click();
        }
      }
    });
  };

  // Vuetify v-select সিলেক্ট করার শক্তিশালী ফাংশন (লিঙ্গ ও ধর্মের জন্য)
  const selectVuetifyOption = (container, targetRegex, delayMs) => {
    if (!container) return;

    const currentSel = container.querySelector('.v-select__selection');
    if (currentSel && (currentSel.innerText || '').trim().length > 0) return;

    const trigger = container.querySelector('div[role="button"].v-input__slot') || container.querySelector('.v-input__slot') || container;

    setTimeout(() => {
      trigger.click();
      setTimeout(() => {
        const menuId = trigger.getAttribute('aria-owns');
        const scope = menuId ? document.getElementById(menuId) : null;
        let opts = Array.from((scope || document).querySelectorAll('.v-list-item, [role="option"]'));
        if (opts.length === 0) {
          opts = Array.from(document.querySelectorAll('.v-menu__content.menuable__content__active .v-list-item, .v-list-item'));
        }
        const match = opts.find(o => o.offsetWidth > 0 && targetRegex.test((o.innerText || '').trim()));
        if (match) match.click();
      }, 300);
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

      // লেবেল দিয়ে Vuetify v-select ড্রপডাউনগুলো খুঁজে বের করা
      const findSelectsByLabel = (keyword) =>
        Array.from(document.querySelectorAll('.v-select')).filter(el => {
          const prevLabel = el.parentElement?.querySelector('label');
          return prevLabel && (prevLabel.innerText || '').trim().includes(keyword);
        });

      const genderContainers = findSelectsByLabel('লিঙ্গ');
      const religionContainers = findSelectsByLabel('ধর্ম');

      // ১ম ধাপ (যাচাইকরণ পেজ)
      if (data.__dssStep1) {
        if (allInputs.length >= 4) {
          setVal(allInputs[0], data.nameBn);
          setVal(allInputs[1], data.nameEn);
          setVal(allInputs[2], data.nid);
          setVal(allInputs[3], data.dob);
        }
        if (genderContainers[0]) {
          const isFemale = /নারী|মহিলা|female/i.test(data.gender || '');
          selectVuetifyOption(genderContainers[0], isFemale ? /নারী|মহিলা|female/i : /পুরুষ|male/i, 0);
        }
        if (religionContainers[0]) {
          selectVuetifyOption(religionContainers[0], /ইসলাম|islam/i, 700);
        }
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
      let delayCounter = 0;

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

        const inMemberSection = (dd) => {
          const afterStart = (startEl.compareDocumentPosition(dd) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
          const beforeEnd = !endEl || (endEl.compareDocumentPosition(dd) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
          return afterStart && beforeEnd;
        };

        // লিঙ্গ সিলেক্ট করা
        const memberGenderBox = genderContainers.find(inMemberSection);
        if (memberGenderBox && m.gender) {
          const isFemale = /নারী|মহিলা|female/i.test(m.gender);
          selectVuetifyOption(memberGenderBox, isFemale ? /নারী|মহিলা|female/i : /পুরুষ|male/i, delayCounter);
          delayCounter += 700;
        }
      });

      // পেজের সব ফাঁকা "ধর্ম" ড্রপডাউনে অটো "ইসলাম" সিলেক্ট করা
      religionContainers.forEach(relBox => {
        const currentSel = relBox.querySelector('.v-select__selection');
        if (!currentSel || !(currentSel.innerText || '').trim()) {
          selectVuetifyOption(relBox, /ইসলাম|islam/i, delayCounter);
          delayCounter += 700;
        }
      });

      // সব হ্যাঁ/না প্রশ্নে অটো "না" সিলেক্ট করা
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
