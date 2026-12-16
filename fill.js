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

      // পেজের সব দৃশ্যমান টেক্সট ইনপুট নেওয়া (ড্রপডাউন/রেডিও বাদ দিয়ে)
      const allInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) &&
        !e.readOnly &&
        e.getAttribute('aria-haspopup') !== 'listbox' &&
        e.offsetWidth > 40
      );

      // প্রতিটি সদস্যের ১ম ঘর হলো "সম্পূর্ণ নাম বাংলায় লিখুন" — সব সদস্যের শুরু ইনপুটগুলো বের করা
      // প্রতিটি সদস্যের ব্লকে সাধারণত ৬-৭টি টেক্সট ইনপুট থাকে (বাংলা নাম, ইংরেজি নাম, পিতার নাম, মাতার নাম, জন্ম তারিখ, NID/জন্মনিবন্ধন, বাৎসরিক আয়)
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

      // যদি লেবেল দিয়ে খুঁজে না পায়, তবে সরাসরি ইনপুটের সংখ্যা গুনে ভাগ করা (প্রতি সদস্যে ৭টি ইনপুট ধরে)
      if (startIndices.length === 0 && allInputs.length >= 6) {
        // ১ম ধাপের যাচাইকরণ পেজ হলে (মোট ইনপুট ৫-৬টির কম হলে)
        if (allInputs.length <= 6) {
          const m = list[0];
          setVal(allInputs[1] || allInputs[0], m.nameBn);
          setVal(allInputs[2] || allInputs[1], m.nameEn);
          setVal(allInputs[3] || allInputs[2], m.nid);
          setVal(allInputs[4] || allInputs[3], m.dob);
          return;
        }
        for (let idx = 0; idx < allInputs.length; idx += 7) {
          startIndices.push(idx);
        }
      }

      // যে সদস্যদের প্রথম ঘর (বাংলা নাম) ইতিমধ্যে পূরণ করা আছে (যেমন সদস্য - ১) সেগুলো বাদ দিয়ে ফাঁকাগুলো নেওয়া
      const emptyStarts = startIndices.filter(idx => (allInputs[idx]?.value || '').trim().length === 0);

      // যদি সবই ফাঁকা বা কোনোটি আলাদা না করা যায়, তবে সদস্য-১ পূরণ থাকলে সদস্য-২ (ইনডেক্স ৭) থেকে শুরু করা
      const targetStarts = emptyStarts.length > 0 ? emptyStarts : startIndices.slice(1);

      const allDropdowns = Array.from(document.querySelectorAll('select, .v-select, .v-input__slot, [role="combobox"]')).filter(e => e.offsetWidth > 40);

      list.forEach((m, i) => {
        const sIdx = targetStarts[i];
        if (sIdx === undefined) return;

        // সদস্যের ঘরগুলোর ক্রম:
        // +0: সম্পূর্ণ নাম বাংলায় লিখুন
        // +1: সম্পূর্ণ নাম ইংরেজিতে লিখুন
        // +2: পিতার নাম (বাংলা)
        // +3: মাতার নাম (বাংলা)
        // +4: জন্ম তারিখ (DD/MM/YYYY)
        // +5: জাতীয় পরিচিতি নম্বর / জন্মনিবন্ধন
        setVal(allInputs[sIdx], m.nameBn);
        setVal(allInputs[sIdx + 1], m.nameEn);
        setVal(allInputs[sIdx + 2], m.fatherBn);
        setVal(allInputs[sIdx + 3], m.motherBn);
        setVal(allInputs[sIdx + 4], m.dob);
        setVal(allInputs[sIdx + 5], m.nid);

        // লিঙ্গ সিলেক্ট করা (খানা প্রধানের সাথে সম্পর্ক বাদ দিয়ে)
        const memberPos = startIndices.indexOf(sIdx);
        const genderBox = allDropdowns.filter(d => (d.innerText || '').includes('লিঙ্গ') || d.tagName === 'SELECT')[memberPos];
        if (genderBox && m.gender) {
          if (genderBox.tagName === 'SELECT') {
            const opt = Array.from(genderBox.options).find(o => o.text.trim() === m.gender);
            if (opt) { genderBox.value = opt.value; genderBox.dispatchEvent(new Event('change', { bubbles: true })); }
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
