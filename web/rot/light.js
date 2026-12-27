// Night is what the page opens in. Whoever chose daylight on this device, here or on the green side, gets it from the first frame, so this runs before anything is drawn.
(() => {
  const NAME = 'bloodroot-daylight', page = document.documentElement, said = (name, content) => { document.querySelector(`meta[name=${name}]`).content = content; };
  window.daylight = {
    get on() { return !page.classList.contains('night'); },
    set on(day) {
      page.classList.toggle('night', !day);
      said('color-scheme', day ? 'light' : 'dark');
      said('theme-color', day ? '#cfcfd2' : '#171b24');
      // A browser may refuse to remember. Then the choice holds for as long as the page is open.
      try { if (day) localStorage.setItem(NAME, 'on'); else localStorage.removeItem(NAME); } catch {}
    },
  };
  try { if (localStorage.getItem(NAME) === 'on') window.daylight.on = true; } catch {}
})();
