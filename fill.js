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

      const isStep2 = /সদস্য\s*-\s*(১|1|২|2)/.test(document.body.innerText || '');

      // ১ম ধাপ (যাচাইকরণ পেজ): ১ জনের তথ্য বসাবে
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

      // ২য় ধাপ: পেজের সব দৃশ্যমান টেক্সট ইনপুট সিরিয়াল অনুযায়ী বের করা
      const allInputs = Array.from(document.querySelectorAll('input')).filter(e =>
        !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 40
      );

      // প্রতিটি সদস্যের শুরু হয় "সম্পূর্ণ নাম বাংলায় লিখুন" ঘর দিয়ে—সেগুলোর ইনডেক্স বের করা
      let memberStartIndices = [];
      allInputs.forEach((inp, idx) => {
        const parentText = (inp.closest('.v-input, .form-group, div')?.parentElement?.innerText || '') + ' ' + (inp.closest('div')?.innerText || '');
        if (parentText.includes('সম্পূর্ণ নাম বাংলায় লিখুন') || parentText.includes('সম্পূর্ণ নাম (বাংলা)')) {
          // ডুপ্লিকেট এড়াতে আগের ইনডেক্সের চেয়ে অন্তত ৩ ঘর পরেরটি নেওয়া
          if (memberStartIndices.length === 0 || idx - memberStartIndices[memberStartIndices.length - 1] >= 3) {
            memberStartIndices.push(idx);
          }
        }
      });

      // যে সদস্যদের "সম্পূর্ণ নাম বাংলায় লিখুন" ঘরটি ইতিমধ্যে পূরণ করা আছে সেগুলো বাদ দিয়ে ফাঁকা সদস্যগুলো নেওয়া
      const emptyStartIndices = memberStartIndices.filter(startIdx => {
        const bnVal = (allInputs[startIdx]?.value || '').trim();
        return bnVal.length === 0;
      });

      if (emptyStartIndices.length === 0) {
        return alert('ফর্মে কোনো ফাঁকা সদস্যের ঘর পাওয়া যায়নি! আগে "+ সদস্য যোগ করুন" বাটনে চাপ দিন।');
      }

      // পেজের সব লিঙ্গ (Gender) ড্রপডাউন সিরিয়াল অনুযায়ী বের করা
      const allGenderBoxes = Array.from(document.querySelectorAll('.v-select, .v-input__slot, select')).filter(s => {
        const txt = (s.closest('div')?.parentElement?.innerText || '') + ' ' + (s.innerText || '');
        return txt.includes('লিঙ্গ');
      });

      // প্রতিটি ফাঁকা সদস্যের ঘরে সিরিয়াল অনুযায়ী তথ্য বসানো
      list.forEach((m, i) => {
        const startIdx = emptyStartIndices[i];
        if (startIdx === undefined) return;

        // এই সদস্যের জন্য বরাদ্দ ইনপুট ঘরগুলোর রেঞ্জ (পরবর্তী সদস্যের শুরুর আগ পর্যন্ত)
        const nextMemberPos = memberStartIndices.indexOf(startIdx) + 1;
        const endIdx = nextMemberPos < memberStartIndices.length ? memberStartIndices[nextMemberPos] : allInputs.length;
        const memberInputs = allInputs.slice(startIdx, endIdx);

        memberInputs.forEach((inp, subIdx) => {
          const boxText = (inp.closest('.v-input, .form-group, div')?.parentElement?.innerText || '') + ' ' + (inp.placeholder || '');
          if (subIdx === 0 || boxText.includes('বাংলায় লিখুন')) setVal(inp, m.nameBn);
          else if (subIdx === 1 || boxText.includes('ইংরেজিতে লিখুন')) setVal(inp, m.nameEn);
          else if (boxText.includes('পিতার নাম')) setVal(inp, m.fatherBn);
          else if (boxText.includes('মাতার নাম')) setVal(inp, m.motherBn);
          else if (boxText.includes('জন্ম তারিখ') || inp.placeholder === 'DD/MM/YYYY') setVal(inp, m.dob);
          else if (boxText.includes('পরিচিতি') || boxText.includes('নিবন্ধন') || boxText.includes('এনআইডি')) setVal(inp, m.nid);
        });

        // ওই সদস্যের সিরিয়াল অনুযায়ী লিঙ্গ (নারী / পুরুষ) সিলেক্ট করা
        const memberSerial = memberStartIndices.indexOf(startIdx);
        const genderBox = allGenderBoxes[memberSerial];
        if (genderBox && m.gender) {
          setTimeout(() => {
            genderBox.click();
            setTimeout(() => {
              const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, option'));
              const match = opts.find(o => (o.innerText || '').trim() === m.gender);
              if (match) match.click();
            }, 220);
          }, i * 500);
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
