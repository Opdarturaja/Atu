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

      const allContainers = Array.from(document.querySelectorAll('div, section, form, .v-card'));
      const bnDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
      const toBn = n => String(n).split('').map(d => bnDigits[d] || d).join('');

      // চেক করা হচ্ছে এটি সদস্য তালিকা পেজ (সদস্য - ১ / ২ আছে কি না) নাকি ১ম ধাপের যাচাই পেজ
      const hasMemberSections = /সদস্য\s*-\s*(১|1|২|2)/.test(document.body.innerText || '');

      if (!hasMemberSections) {
        // ১ম ধাপ (যাচাইকরণ পেজ): প্রথম স্ক্যান করা ব্যক্তির তথ্য বসাবে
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
        const sel = Array.from(document.querySelectorAll('.v-select,.v-input__slot,select')).find(e =>
          (e.innerText || '').match(/নারী|পুরুষ|লিঙ্গ/)
        );
        if (sel && m.gender) {
          sel.click();
          setTimeout(() => {
            const o = Array.from(document.querySelectorAll('.v-list-item,.v-list-item__title,option')).find(x =>
              (x.innerText || '').trim() === m.gender
            );
            if (o) o.click();
          }, 220);
        }
        return;
      }

      // ২য় ধাপ: সদস্য - ১ থেকে ১০ পর্যন্ত যেগুলো ইতিমধ্যে পূরণ করা আছে সেগুলো বাদ দিয়ে প্রথম ফাঁকা সদস্য থেকে শুরু করবে
      let emptyBlocks = [];
      for (let num = 1; num <= 10; num++) {
        const regex = new RegExp(`সদস্য\\s*-\\s*(${toBn(num)}|${num})(?!\\d)`);
        const matches = allContainers.filter(el => regex.test(el.innerText || ''));
        const block = matches.sort((a, b) => a.innerText.length - b.innerText.length)[0];
        if (!block) continue;

        const inputs = Array.from(block.querySelectorAll('input')).filter(e =>
          !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 40
        );
        // প্রথম ২টি ঘরের (বাংলা বা ইংরেজি নাম) কোনোটি পূরণ করা থাকলে এই সদস্যকে স্কিপ করবে
        const isAlreadyFilled = inputs.slice(0, 2).some(inp => (inp.value || '').trim().length > 1);
        if (!isAlreadyFilled && inputs.length > 0) {
          emptyBlocks.push(block);
        }
      }

      if (emptyBlocks.length === 0) {
        return alert('ফর্মে কোনো ফাঁকা সদস্যের ঘর পাওয়া যায়নি! (সদস্য ১ থেকে ১০ পর্যন্ত সব পূরণ করা আছে অথবা নতুন সদস্য যোগ করা হয়নি)');
      }

      list.forEach((m, idx) => {
        const block = emptyBlocks[idx];
        if (!block) return;

        const inputs = Array.from(block.querySelectorAll('input')).filter(e =>
          !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 40
        );

        inputs.forEach(inp => {
          const wrapper = inp.closest('.v-input, .form-group, div');
          const labelTxt = (wrapper ? wrapper.innerText : '') + ' ' + (inp.placeholder || '');
          if (labelTxt.includes('বাংলায় লিখুন') || labelTxt.includes('নাম (বাংলা)')) setVal(inp, m.nameBn);
          else if (labelTxt.includes('ইংরেজিতে লিখুন') || labelTxt.includes('নাম (ইংরেজি)')) setVal(inp, m.nameEn);
          else if (labelTxt.includes('পিতার নাম')) setVal(inp, m.fatherBn);
          else if (labelTxt.includes('মাতার নাম')) setVal(inp, m.motherBn);
          else if (labelTxt.includes('জন্ম তারিখ') || inp.placeholder === 'DD/MM/YYYY') setVal(inp, m.dob);
          else if (labelTxt.includes('পরিচিতি') || labelTxt.includes('নিবন্ধন') || labelTxt.includes('এনআইডি')) setVal(inp, m.nid);
        });

        const selects = Array.from(block.querySelectorAll('.v-select, .v-input__slot, select'));
        const genderBox = selects.find(s => (s.innerText || '').includes('লিঙ্গ'));
        if (genderBox && m.gender) {
          setTimeout(() => {
            genderBox.click();
            setTimeout(() => {
              const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, option'));
              const match = opts.find(o => (o.innerText || '').trim() === m.gender);
              if (match) match.click();
            }, 220);
          }, idx * 450);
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
