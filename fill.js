(async () => {
  try {
    const txt = await navigator.clipboard.readText();
    const d = JSON.parse(txt);
    if (!d.__nidAutoFill) {
      return alert('আগে GitHub সাইট থেকে সবুজ বাটনে (Copy Auto-Fill Code) চাপুন!');
    }

    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const setVueVal = (el, val) => {
      if (!el || !val) return;
      el.focus();
      nativeSetter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
    };

    const visibleInputs = Array.from(document.querySelectorAll('input')).filter(el => {
      const t = (el.type || 'text').toLowerCase();
      if (['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(t)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 50 && r.height > 15;
    });

    if (visibleInputs.length >= 4) {
      setVueVal(visibleInputs[0], d.nameBn);
      setVueVal(visibleInputs[1], d.nameEn);
      setVueVal(visibleInputs[2], d.nidNumber);
      setVueVal(visibleInputs[3], d.dob);
    }

    const selectBox = Array.from(document.querySelectorAll('.v-select, .v-input__slot, select')).find(el => {
      const t = (el.innerText || '').trim();
      return t === 'নারী' || t === 'পুরুষ' || t.includes('লিঙ্গ');
    });

    if (selectBox && d.gender) {
      selectBox.click();
      setTimeout(() => {
        const opts = Array.from(document.querySelectorAll('.v-list-item, .v-list-item__title, .v-list-item__content, option'));
        const target = opts.find(o => (o.innerText || '').trim() === d.gender);
        if (target) target.click();
      }, 300);
    }
  } catch (e) {
    alert('Clipboard অনুমতি দিন (Allow): ' + e.message);
  }
})();
