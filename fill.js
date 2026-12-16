(() => {
  const fillForm = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      const data = JSON.parse(txt);
      if (!data.__dssMulti || !Array.isArray(data.members)) {
        return alert('আগে GitHub সাইট থেকে সদস্যদের তথ্য কপি করুন!');
      }

      // সদস্য - ১ (আবেদনকারী) বাদ দিয়ে সর্বোচ্চ ৯ জন (সদস্য - ২ থেকে সদস্য - ১০ পর্যন্ত)
      const list = data.members.slice(0, 9);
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
      let filledCount = 0;

      list.forEach((m, idx) => {
        const targetNum = idx + 2; // সদস্য - ২ থেকে সদস্য - ১০ পর্যন্ত
        const bnDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
        const bnNum = String(targetNum).split('').map(d => bnDigits[d] || d).join('');
        const headerRegex = new RegExp(`সদস্য\\s*-\\s*(${bnNum}|${targetNum})(?!\\d)`);

        const blocks = allContainers.filter(el => headerRegex.test(el.innerText || ''));
        const block = blocks.sort((a, b) => a.innerText.length - b.innerText.length)[0];
        if (!block) return;

        filledCount++;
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

      if (filledCount === 0) {
        alert('ফর্মে "সদস্য - ২" ঘরটি খুঁজে পাওয়া যায়নি! আগে ফর্মে সদস্য যোগ করুন বাটনে ক্লিক করুন।');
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
