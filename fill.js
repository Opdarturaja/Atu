(() => {
  const fillForm = async () => {
    try {
      const txt = await navigator.clipboard.readText();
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

      // যেকোনো ইনপুট বা ড্রপডাউনের ঠিক উপরের লেবেল টেক্সট বের করার ফাংশন
      const getFieldLabel = (el) => {
        let p = el.parentElement;
        for (let i = 0; i < 4 && p; i++) {
          const lbl = p.querySelector('label');
          if (lbl && lbl.innerText.trim()) return lbl.innerText.trim();
          const prev = p.previousElementSibling;
          if (prev && prev.innerText && prev.innerText.trim().length < 60) return prev.innerText.trim();
          p = p.parentElement;
        }
        return (el.placeholder || '').trim();
      };

      const isStep2 = /সদস্য\s*-\s*(১|1|২|2)/.test(document.body.innerText || '');

      // ১ম ধাপ (যাচাইকরণ পেজ)
      if (!isStep2) {
        const m = list[0];
        const inp = Array.from(document.querySelectorAll('input')).filter(e =>
          !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 50
        );
        if (inp.length >= 5) {
          setVal(inp[1], m.nameBn);
          setVal(inp[2], m.nameEn);
          setVal(inp[3], m.nid);
          setVal(inp[4], m.dob);
        }
        const sel = Array.from(document.querySelectorAll('select, .v-select, .v-input__slot, [role="combobox"]')).find(e =>
          getFieldLabel(e).includes('লিঙ্গ') || (e.innerText || '').match(/নারী|পুরুষ|লিঙ্গ/)
        );
        if (sel && m.gender) {
          if (sel.tagName === 'SELECT') {
            const opt = Array.from(sel.options).find(o => o.text.trim() === m.gender);
            if (opt) { sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
          } else {
            sel.click();
            setTimeout(() => {
              const o = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, option, li')).find(x =>
                (x.innerText || '').trim() === m.gender
              );
              if (o) o.click();
            }, 220);
          }
        }
        return;
      }

      // ২য় ধাপ: পেজের সব দৃশ্যমান ইনপুট বের করা
      const allInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 40
      );

      // প্রতিটি সদস্যের শুরু ("সম্পূর্ণ নাম বাংলায় লিখুন") খুঁজে বের করা
      let memberStartIndices = [];
      allInputs.forEach((inp, idx) => {
        const lbl = getFieldLabel(inp);
        if (lbl.includes('সম্পূর্ণ নাম বাংলায়') || lbl.includes('সম্পূর্ণ নাম বাংলায়')) {
          memberStartIndices.push(idx);
        }
      });

      // প্রথম সদস্যের ঘর পূরণ থাকলে সেটি বাদ দিয়ে ফাঁকা সদস্যগুলোর ইনডেক্স বের করা
      const emptyStartIndices = memberStartIndices.filter(startIdx => {
        return (allInputs[startIdx]?.value || '').trim().length === 0;
      });

      if (emptyStartIndices.length === 0) {
        return alert('ফর্মে কোনো ফাঁকা সদস্যের ঘর পাওয়া যায়নি! আগে "+ সদস্য যোগ করুন" বাটনে চাপ দিন।');
      }

      // সব লিঙ্গ (Gender) ড্রপডাউন সিরিয়াল অনুযায়ী বের করা
      const allGenderBoxes = Array.from(document.querySelectorAll('select, .v-select, .v-input__slot, [role="combobox"], [role="button"]')).filter(el => {
        if (el.offsetWidth < 40) return false;
        const lbl = getFieldLabel(el);
        return lbl.includes('লিঙ্গ');
      });

      // প্রতিটি ফাঁকা সদস্যের ঘরে সিরিয়াল অনুযায়ী সব তথ্য বসানো
      list.forEach((m, i) => {
        const startIdx = emptyStartIndices[i];
        if (startIdx === undefined) return;

        const memberSerial = memberStartIndices.indexOf(startIdx);
        const nextMemberPos = memberSerial + 1;
        const endIdx = nextMemberPos < memberStartIndices.length ? memberStartIndices[nextMemberPos] : allInputs.length;
        const memberInputs = allInputs.slice(startIdx, endIdx);

        memberInputs.forEach(inp => {
          const lbl = getFieldLabel(inp);
          if (lbl.includes('সম্পূর্ণ নাম বাংলা')) setVal(inp, m.nameBn);
          else if (lbl.includes('সম্পূর্ণ নাম ইংরেজি')) setVal(inp, m.nameEn);
          else if (lbl.includes('পিতার নাম')) setVal(inp, m.fatherBn);
          else if (lbl.includes('মাতার নাম')) setVal(inp, m.motherBn);
          else if (lbl.includes('জন্ম তারিখ') || inp.placeholder === 'DD/MM/YYYY') setVal(inp, m.dob);
          else if (lbl.includes('জাতীয় পরিচিতি') || lbl.includes('জাতীয় পরিচিতি') || lbl.includes('নিবন্ধন') || lbl.includes('এনআইডি')) setVal(inp, m.nid);
        });

        // লিঙ্গ (নারী / পুরুষ) সিলেক্ট করা
        const genderBox = allGenderBoxes[memberSerial];
        if (genderBox && m.gender) {
          if (genderBox.tagName === 'SELECT') {
            const opt = Array.from(genderBox.options).find(o => o.text.trim() === m.gender);
            if (opt) {
              genderBox.value = opt.value;
              genderBox.dispatchEvent(new Event('change', { bubbles: true }));
            }
          } else {
            setTimeout(() => {
              genderBox.click();
              setTimeout(() => {
                const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, li, option'));
                const match = opts.find(o => (o.innerText || '').trim() === m.gender);
                if (match) match.click();
              }, 220);
            }, i * 450);
          }
        }
      });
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
