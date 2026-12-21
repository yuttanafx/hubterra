(function () {
  var c = window.DB || {};
  if (!c.url || !c.key) return;
  function get(q) {
    return fetch(c.url + '/rest/v1/' + q, { headers: { apikey: c.key } })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); });
  }
  get('news?status=eq.published&order=created_at.desc&limit=30').then(function (rows) {
    if (!rows.length) return; // ยังไม่มีข่าวเผยแพร่: คงการ์ดเดิมไว้
    window.NEWS = rows.map(function (n) {
      return { title: n.title, body: n.body, image: n.image, date: new Date(n.created_at).toLocaleDateString('th-TH') };
    });
    document.documentElement.setAttribute('lang', document.documentElement.lang); // สั่งวาดการ์ดใหม่
  }).catch(console.error);
  get('channels?active=is.true&limit=1').then(function (rows) {
    var src = rows[0] && ytEmbed(rows[0].url), box = document.getElementById('tv');
    if (!src) return;
    var f = document.createElement('iframe');
    f.src = src; f.title = rows[0].name; f.allowFullscreen = true;
    f.allow = 'encrypted-media; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin-bottom:12px';
    box.append(f);
  }).catch(console.error);
})();
