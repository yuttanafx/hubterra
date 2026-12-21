(function () {
  var $ = function (id) { return document.getElementById(id); };
  function say(t) { $('msg').textContent = t; }
  if (!DB.url || !DB.key) return say('ยังไม่ได้ตั้งค่า: ใส่ url และ key ในไฟล์ assets/config.js');
  var sb = supabase.createClient(DB.url, DB.key), news = [], editing = null;
  var LABEL = { draft: 'ฉบับร่าง', published: 'กำลังแสดง', hidden: 'ซ่อนอยู่' };
  function ok(r) { if (r.error) { say('ผิดพลาด: ' + r.error.message); throw r.error; } return r.data; }
  function btn(text, fn) { var b = document.createElement('button'); b.textContent = text; b.onclick = fn; return b; }
  function row(text, buttons) {
    var d = document.createElement('div'), p = document.createElement('p');
    d.className = 'item'; p.textContent = text; d.append(p); d.append.apply(d, buttons); return d;
  }
  function show() {
    var f = $('filter').value, q = $('search').value.toLowerCase();
    $('nList').replaceChildren.apply($('nList'), news.filter(function (n) {
      return (!f || n.status === f) && n.title.toLowerCase().includes(q);
    }).map(function (n) {
      function set(s) { return function () { sb.from('news').update({ status: s }).eq('id', n.id).then(ok).then(load); }; }
      return row('[' + LABEL[n.status] + '] ' + n.title, [
        btn('แสดง', set('published')), btn('ซ่อน', set('hidden')),
        btn('แก้ไข', function () { editing = n.id; $('title').value = n.title; $('body').value = n.body; $('image').value = n.image; $('save').textContent = 'บันทึกการแก้ไข'; $('formTitle').textContent = 'แก้ไขข่าว'; $('title').focus(); }),
        btn('ลบ', function () { if (confirm('ลบข่าวนี้?')) sb.from('news').delete().eq('id', n.id).then(ok).then(load); })
      ]);
    }));
  }
  async function load() {
    news = ok(await sb.from('news').select('*').order('created_at', { ascending: false }));
    show();
    var ch = ok(await sb.from('channels').select('*').order('id'));
    $('chList').replaceChildren.apply($('chList'), ch.map(function (c) {
      return row((c.active ? '▶ กำลังแสดง: ' : '') + c.name, [
        btn('แสดงช่องนี้', async function () {
          ok(await sb.from('channels').update({ active: false }).neq('id', c.id));
          ok(await sb.from('channels').update({ active: true }).eq('id', c.id)); load();
        }),
        btn('ลบ', function () { if (confirm('ลบช่องนี้?')) sb.from('channels').delete().eq('id', c.id).then(ok).then(load); })
      ]);
    }));
  }
  async function enter() {
    var s = (await sb.auth.getSession()).data.session, admin = false;
    if (s) admin = ok(await sb.rpc('is_admin'));
    $('login').hidden = admin; $('app').hidden = !admin;
    if (admin) load(); else if (s) { say('บัญชีนี้ไม่มีสิทธิ์แอดมิน'); await sb.auth.signOut(); }
  }
  $('login').onsubmit = async function (e) {
    e.preventDefault(); say('');
    ok(await sb.auth.signInWithPassword({ email: $('email').value, password: $('pass').value })); enter();
  };
  $('out').onclick = async function () { await sb.auth.signOut(); location.reload(); };
  $('chForm').onsubmit = async function (e) {
    e.preventDefault();
    if (!ytEmbed($('chUrl').value)) return say('ลิงก์ YouTube ไม่ถูกต้อง (ลิงก์แบบ @ชื่อช่อง ใช้ไม่ได้)');
    ok(await sb.from('channels').insert({ name: $('chName').value, url: $('chUrl').value }));
    e.target.reset(); say('เพิ่มช่องแล้ว'); load();
  };
  $('nForm').onsubmit = async function (e) {
    e.preventDefault();
    var file = $('file').files[0], image = $('image').value;
    if (file) {
      var path = Date.now() + '.' + file.type.split('/')[1];
      ok(await sb.storage.from('news').upload(path, file));
      image = sb.storage.from('news').getPublicUrl(path).data.publicUrl;
    }
    var data = { title: $('title').value, body: $('body').value, image: image };
    ok(await (editing ? sb.from('news').update(data).eq('id', editing) : sb.from('news').insert(data)));
    e.target.reset(); say('บันทึกแล้ว'); load();
  };
  $('nForm').onreset = function () { editing = null; $('save').textContent = 'บันทึกฉบับร่าง'; $('formTitle').textContent = 'เพิ่มข่าวใหม่'; };
  $('import').onclick = async function () {
    this.disabled = true;
    try {
      var have = ok(await sb.from('news').select('title')).map(function (n) { return n.title; });
      var now = Date.now();
      var rows = (window.NEWS || []).filter(function (n) { return !have.includes(n.title); }).map(function (n, i) {
        return { title: n.title, body: n.body, image: n.image, status: 'published', created_at: new Date(now - i * 60000).toISOString() };
      });
      if (rows.length) ok(await sb.from('news').insert(rows));
      say(rows.length ? 'ดึงข่าวเข้ามา ' + rows.length + ' หัวข้อ' : 'ไม่มีหัวข้อใหม่ หัวข้อเดิมอยู่ในรายการแล้ว');
      await load();
    } finally { this.disabled = false; }
  };
  $('filter').onchange = $('search').oninput = show;
  enter();
})();
