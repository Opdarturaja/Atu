(() => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // প্রতিটি NID / জন্মনিবন্ধন একটির পর একটি নিশ্চিতভাবে ক্লিপবোর্ডে অটো-কপি
  const autoCopyOneByOne = async (nids) => {
    const uniqueNids = nids.filter(Boolean);
    for (let i = 0; i < uniqueNids.length; i++) {
      try {
        await navigator.clipboard.writeText(uniqueNids[i]);
      } catch (e) {}
      await sleep(700);
    }
  };

  // যেকোনো ইনপুট বা ড্রপডাউনের আসল লেবেল টেক্সট বের করা
  const getFieldLabel = (el) => {
    const ph = (el.getAttribute('placeholder') || el.getAttribute('aria-label') || '').trim();
    if (/DD\/MM\/YYYY/i.test(ph)) return 'জন্ম তারিখ';

    let cur = el;
    for (let i = 0; i < 6 && cur && cur !== document.body; i++) {
      const lbl = cur.querySelector('label');
      if (lbl) {
        const t = (lbl.innerText || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
        if (t && t.length < 70 && /নাম|পিতা|মাতা|জন্ম|পরিচিতি|নিবন্ধন|লিঙ্গ|ধর্ম|স্বাস্থ্য|কর্মক্ষমতা/.test(t)) {
          return t;
        }
      }
      if (cur.previousElementSibling) {
        const pt = (cur.previousElementSibling.innerText || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
        if (pt && pt.length < 70 && /নাম|পিতা|মাতা|জন্ম|পরিচিতি|নিবন্ধন|লিঙ্গ|ধর্ম|স্বাস্থ্য|কর্মক্ষমতা/.test(pt)) {
          return pt;
        }
      }
      if (cur.className && typeof cur.className === 'string' && /col-/.test(cur.className)) {
        const full = (cur.innerText || '').split('\n')[0].replace(/\*/g, '').trim();
        if (full && full.length < 70) return full;
      }
      cur = cur.parentElement;
    }
    return '';
  };

  // তারিখকে সঠিক ফরম্যাটে বসিয়ে Vue/Vuetify আপডেট করা (readonly থাকলেও কাজ করবে)
  const setDobValue = (el, dobStr, nativeSetter) => {
    if (!el || !dobStr) return;
    let val = String(dobStr).trim();
    if (el.type === 'date') {
      const parts = val.split(/[\/\-]/);
      if (parts.length === 3 && parts[0].length <= 2) {
        val = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    const wasReadOnly = el.readOnly;
    if (wasReadOnly) el.removeAttribute('readonly');
    el.focus();
    nativeSetter.call(el, val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.blur();
    if (wasReadOnly) el.setAttribute('readonly', 'readonly');
  };

  // Vuetify v-radio গ্রুপে 'হ্যাঁ' বা 'না' ক্লিক করা
  const clickRadio = (group, targetText) => {
    if (!group || group.classList.contains('v-input--is-disabled')) return;
    const radios = Array.from(group.querySelectorAll('.v-radio'));
    const target = radios.find(r => {
      const lbl = r.querySelector('label');
      const t = (lbl ? lbl.innerText : r.innerText || '').trim();
      return t === targetText || t.includes(targetText);
    });
    if (target) {
      const inp = target.querySelector('input[type="radio"]');
      const lbl = target.querySelector('label');
      if (inp && !inp.checked) {
        if (lbl) lbl.click();
        else inp.click();
      }
    }
  };

  // পেজ অনুযায়ী রেডিও বাটন সিলেক্ট (ভাতা পেজে: সামাজিক নিরাপত্তা = হ্যাঁ, বাকি সব = না)
  const selectRadiosByPage = (isVataPage) => {
    const groups = Array.from(document.querySelectorAll('.v-input--radio-group')).filter(g => {
      if (g.classList.contains('v-input--is-disabled')) return false;
      const t = (g.innerText || '').trim();
      return t.includes('হ্যা') && t.includes('না');
    });

    groups.forEach(group => {
      let contextText = '';
      let p = group.parentElement;
      for (let k = 0; k < 4 && p; k++) {
        contextText += ' ' + (p.innerText || '');
        if (
          contextText.includes('সামাজিক নিরাপত্তা') ||
          contextText.includes('সরকারি চাকুরিজীবী') ||
          contextText.includes('প্রতিবন্ধী') ||
          contextText.includes('প্রশিক্ষণ বা আর্থিক সুবিধা')
        ) break;
        p = p.parentElement;
      }

      if (isVataPage && contextText.includes('সামাজিক নিরাপত্তা')) {
        clickRadio(group, 'হ্যা');
      } else {
        clickRadio(group, 'না');
      }
    });
  };

  // Vuetify v-select একটি শেষ হলে পরেরটি সিলেক্ট করার নিখুঁত async ফাংশন
  const selectVuetifyOption = async (container, targetRegex) => {
    if (!container) return;

    const currentSel = container.querySelector('.v-select__selection');
    if (currentSel && (currentSel.innerText || '').trim().length > 0) return;

    const trigger = container.querySelector('div[role="button"].v-input__slot')
      || container.querySelector('.v-input__slot')
      || container;

    trigger.scrollIntoView({ behavior: 'instant', block: 'center' });
    await sleep(120);

    trigger.click();

    const menuId = trigger.getAttribute('aria-owns');
    let match = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      await sleep(100);
      const scope = menuId ? document.getElementById(menuId) : null;
      let opts = Array.from((scope || document).querySelectorAll('.v-list-item, [role="option"]'));
      if (opts.length === 0) {
        opts = Array.from(document.querySelectorAll('.v-menu__content.menuable__content__active .v-list-item, .v-list-item'));
      }
      match = opts.find(o => o.offsetWidth > 0 && targetRegex.test((o.innerText || '').trim()));
      if (match) break;
    }

    if (match) {
      match.click();
      await sleep(220);
    } else {
      document.body.click();
      await sleep(150);
    }
  };

  // ১ম সদস্যের ধর্ম দেখে Regex তৈরি (হিন্দু হলে হিন্দু, ইসলাম হলে ইসলাম, ইত্যাদি)
  const getReligionRegexFromFirst = (religionContainers) => {
    let firstRel = '';
    if (religionContainers.length > 0) {
      const sel = religionContainers[0].querySelector('.v-select__selection');
      if (sel) firstRel = (sel.innerText || '').trim();
    }
    if (/হিন্দু|হিন্দূ|সনাতন|hindu/i.test(firstRel)) return /হিন্দু|হিন্দূ|সনাতন|hindu/i;
    if (/বৌদ্ধ|buddhist/i.test(firstRel)) return /বৌদ্ধ|buddhist/i;
    if (/খ্রিস্টান|খ্রিষ্টান|christian/i.test(firstRel)) return /খ্রিস্টান|খ্রিষ্টান|christian/i;
    if (/ইসলাম|islam/i.test(firstRel)) return /ইসলাম|islam/i;
    if (firstRel) {
      const escaped = firstRel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(escaped, 'i');
    }
    return /ইসলাম|islam/i; // ১ম সদস্যের ধর্ম ফাঁকা থাকলে ডিফল্ট ইসলাম
  };

  const runAutoFill = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt || !txt.trim()) {
        return alert('ক্লিপবোর্ড ফাঁকা! আগে স্ক্যানার থেকে তথ্য কপি করুন।');
      }
      if (txt.trim().startsWith('javascript:')) {
        return alert('আগে স্ক্যানার থেকে তথ্য কপি করুন!');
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

      const pageText = document.body.innerText || '';
      const isVataPage = pageText.includes('উপকারভোগীর সাথে সম্পর্ক') || pageText.includes('খানাটি ক্ষুদ্র নৃগোষ্ঠী');

      const allInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) &&
        !e.readOnly &&
        e.getAttribute('aria-haspopup') !== 'listbox' &&
        e.offsetWidth > 40
      );

      const allDobInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) &&
        e.offsetWidth > 40 &&
        (
          e.type === 'date' ||
          /DD\/MM\/YYYY/i.test(e.getAttribute('placeholder') || '') ||
          getFieldLabel(e).includes('জন্ম তারিখ')
        )
      );

      const allSelects = Array.from(document.querySelectorAll('.v-select'));
      const genderContainers = allSelects.filter(el => getFieldLabel(el).includes('লিঙ্গ'));
      const religionContainers = allSelects.filter(el => getFieldLabel(el).includes('ধর্ম'));
      const healthContainers = allSelects.filter(el => {
        const l = getFieldLabel(el);
        return l.includes('স্বাস্থ্য অবস্থা') || l.includes('কর্মক্ষমতা');
      });

      // ১ম সদস্যের ধর্ম বের করা
      const targetReligionRegex = getReligionRegexFromFirst(religionContainers);

      // ১ম ধাপ (যাচাইকরণ পেজ)
      if (data.__dssStep1) {
        if (allInputs.length >= 3) {
          setVal(allInputs[0], data.nameBn);
          setVal(allInputs[1], data.nameEn);
          setVal(allInputs[2], data.nid);
        }
        if (allDobInputs[0]) {
          setDobValue(allDobInputs[0], data.dob, nativeSetter);
        }
        if (genderContainers[0]) {
          const isFemale = /নারী|মহিলা|female/i.test(data.gender || '');
          await selectVuetifyOption(genderContainers[0], isFemale ? /নারী|মহিলা|female/i : /পুরুষ|male/i);
        }
        if (religionContainers[0]) {
          await selectVuetifyOption(religionContainers[0], targetReligionRegex);
        }
        if (healthContainers[0]) {
          await selectVuetifyOption(healthContainers[0], /কর্মক্ষম/i);
        }
        if (data.nid) {
          navigator.clipboard.writeText(String(data.nid).trim()).catch(() => {});
        }
        return;
      }

      // ২য় ধাপ (একাধিক সদস্য)
      if (!data.__dssMulti || !Array.isArray(data.members) || data.members.length === 0) {
        return alert('আগে GitHub সাইট থেকে সদস্যদের তথ্য কপি করুন!');
      }

      const list = data.members.slice(0, 10);

      let startInputs = allInputs.filter(inp => {
        const lbl = getFieldLabel(inp);
        return lbl.includes('নাম') && lbl.includes('বাংলা') && !lbl.includes('পিতা') && !lbl.includes('মাতা');
      });

      if (startInputs.length === 0) {
        const fatherInputs = allInputs.filter(inp => getFieldLabel(inp).includes('পিতার নাম'));
        fatherInputs.forEach(fi => {
          const idx = allInputs.indexOf(fi);
          if (idx >= 2) startInputs.push(allInputs[idx - 2]);
        });
      }

      const emptyStarts = startInputs.filter(inp => !(inp.value || '').trim());
      const targetStarts = emptyStarts.length > 0 ? emptyStarts : startInputs;

      let nidsToCopy = [];
      let genderTasks = [];

      list.forEach((m, i) => {
        const startEl = targetStarts[i];
        if (!startEl) return;

        if (m.nameBn) {
          setVal(startEl, m.nameBn);
        }

        const posInAll = startInputs.indexOf(startEl);
        const endEl = (posInAll >= 0 && posInAll + 1 < startInputs.length) ? startInputs[posInAll + 1] : null;

        const inMemberSection = (el) => {
          const afterStart = el === startEl || (startEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
          const beforeEnd = !endEl || (endEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
          return afterStart && beforeEnd;
        };

        // জন্ম তারিখ আগে বসানো
        const memberDobEl = allDobInputs.find(inMemberSection);
        if (memberDobEl && m.dob) {
          setDobValue(memberDobEl, m.dob, nativeSetter);
        }

        const secInputs = allInputs.filter(inMemberSection);
        secInputs.forEach(inp => {
          if (inp === startEl) return;
          const lbl = getFieldLabel(inp);
          if (lbl.includes('নাম') && lbl.includes('বাংলা') && !lbl.includes('পিতা') && !lbl.includes('মাতা')) {
            setVal(inp, m.nameBn);
          } else if (lbl.includes('নাম') && lbl.includes('ইংরেজি') && !lbl.includes('পিতা') && !lbl.includes('মাতা')) {
            setVal(inp, m.nameEn);
          } else if (lbl.includes('পিতার নাম')) {
            setVal(inp, m.fatherBn);
          } else if (lbl.includes('মাতার নাম')) {
            setVal(inp, m.motherBn);
          } else if (lbl.includes('জাতীয় পরিচিতি') || lbl.includes('জাতীয় পরিচিতি') || lbl.includes('জন্মনিবন্ধন')) {
            setVal(inp, m.nid);
          }
        });

        if (m.nid) nidsToCopy.push(String(m.nid).trim());

        const memberGenderBox = genderContainers.find(inMemberSection);
        if (memberGenderBox && m.gender) {
          const isFemale = /নারী|মহিলা|female/i.test(m.gender);
          genderTasks.push({ box: memberGenderBox, regex: isFemale ? /নারী|মহিলা|female/i : /পুরুষ|male/i });
        }
      });

      // পেজ অনুযায়ী রেডিও বাটন সিলেক্ট
      selectRadiosByPage(isVataPage);

      // ধাপে ধাপে সব লিঙ্গ সিলেক্ট করা
      for (const task of genderTasks) {
        await selectVuetifyOption(task.box, task.regex);
      }

      // ১ম সদস্যের ধর্ম অনুযায়ী পেজের সব ফাঁকা "ধর্ম" ঘরে অটো সিলেক্ট করা
      for (const relBox of religionContainers) {
        const currentSel = relBox.querySelector('.v-select__selection');
        if (!currentSel || !(currentSel.innerText || '').trim()) {
          await selectVuetifyOption(relBox, targetReligionRegex);
        }
      }

      // সব ফাঁকা "স্বাস্থ্য অবস্থা/কর্মক্ষমতা" ঘরে অটো "কর্মক্ষম" সিলেক্ট করা
      for (const hBox of healthContainers) {
        const currentSel = hBox.querySelector('.v-select__selection');
        if (!currentSel || !(currentSel.innerText || '').trim()) {
          await selectVuetifyOption(hBox, /কর্মক্ষম/i);
        }
      }

      // সব শেষে প্রতিটি NID / জন্মনিবন্ধন নম্বর নিশ্চিতভাবে একটির পর একটি অটো-কপি করা
      if (nidsToCopy.length > 0) {
        await autoCopyOneByOne(nidsToCopy);
      }
    } catch (e) {
      if (String(e.message || e).toLowerCase().includes('not focused')) {
        const runOnce = () => {
          document.removeEventListener('pointerdown', runOnce, true);
          runAutoFill();
        };
        document.addEventListener('pointerdown', runOnce, true);
        return;
      }
      alert('এরর: ' + e.message);
    }
  };

  if (!document.hasFocus()) {
    const runOnce = () => {
      document.removeEventListener('pointerdown', runOnce, true);
      runAutoFill();
    };
    document.addEventListener('pointerdown', runOnce, true);
  } else {
    runAutoFill();
  }
})();
