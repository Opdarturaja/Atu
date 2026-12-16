(async () => {
  try {
    const txt = await navigator.clipboard.readText();
    const data = JSON.parse(txt);
    if (!data.__dssMulti || !Array.isArray(data.members)) {
      return alert('আগে GitHub সাইট থেকে সদস্যদের তথ্য কপি করুন!');
    }

    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    const setVal = (el, val) => {
      if (!el || !val) return;
      el.focus();
      nativeSetter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
    };

    // পেজের প্রতিটি "সদস্য - ২", "সদস্য - ৩"... সেকশন আলাদাভাবে খুঁজে বের করা (সদস্য - ১ বাদ দিয়ে)
    const allContainers = Array.from(document.querySelectorAll('div, section, form, .v-card'));
    
    data.members.forEach((m, idx) => {
      const targetNum = idx + 2; // সদস্য - ২ থেকে শুরু হবে
      const bnDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
      const bnNum = String(targetNum).split('').map(d => bnDigits[d] || d).join('');
      const headerRegex = new RegExp(`সদস্য\\s*-\\s*(${bnNum}|${targetNum})(?!\\d)`);

      // নির্দিষ্ট সদস্যের কার্ড/ব্লক খুঁজে বের করা
      const blocks = allContainers.filter(el => headerRegex.test(el.innerText || ''));
      const block = blocks.sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (!block) return;

      // ওই ব্লকের ভেতরের টেক্সট ইনপুট ঘরগুলো বের করা
      const inputs = Array.from(block.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 40
      );

      // লেবেল বা অবস্থান অনুযায়ী ঘর পূরণ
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

      // লিঙ্গ (নারী / পুরুষ) সিলেক্ট করা
      const selects = Array.from(block.querySelectorAll('.v-select, .v-input__slot, select'));
      const genderBox = selects.find(s => (s.innerText || '').includes('লিঙ্গ'));
      if (genderBox && m.gender) {
        setTimeout(() => {
          genderBox.click();
          setTimeout(() => {
            const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, option'));
            const match = opts.find(o => (o.innerText || '').trim() === m.gender);
            if (match) match.click();
          }, 200);
        }, idx * 450);
      }
    });
  } catch (e) {
    alert('উপরের Allow বাটনে ট্যাপ করুন: ' + e.message);
  }
})();
