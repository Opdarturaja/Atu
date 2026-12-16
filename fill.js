(async () => {
  try {
    const txt = await navigator.clipboard.readText();
    const d = JSON.parse(txt);
    if (!d.__nidAutoFill) {
      return alert('আগে GitHub সাইট থেকে সবুজ বাটনে চাপুন!');
    }

    const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    const f = (e, v) => {
      if (!e || !v) return;
      e.focus();
      s.call(e, v);
      e.dispatchEvent(new Event('input', { bubbles: true }));
      e.dispatchEvent(new Event('change', { bubbles: true }));
      e.blur();
    };

    const inp = Array.from(document.querySelectorAll('input')).filter(e =>
      !['hidden', 'radio', 'checkbox', 'submit', 'button', 'file'].includes(e.type) && e.offsetWidth > 50
    );

    if (inp.length >= 5) {
      f(inp[1], d.nameBn);
      f(inp[2], d.nameEn);
      f(inp[3], d.nid || d.nidNumber);
      f(inp[4], d.dob);
    }

    const sel = Array.from(document.querySelectorAll('.v-select,.v-input__slot,select')).find(e =>
      (e.innerText || '').match(/নারী|পুরুষ|লিঙ্গ/)
    );
    if (sel && d.gender) {
      sel.click();
      setTimeout(() => {
        const o = Array.from(document.querySelectorAll('.v-list-item,.v-list-item__title,option')).find(x =>
          (x.innerText || '').trim() === d.gender
        );
        if (o) o.click();
      }, 250);
    }
  } catch (e) {
    alert('Clipboard অনুমতি দিন (Allow): ' + e.message);
  }
})();
