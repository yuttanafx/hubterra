// แปลงลิงก์ YouTube เป็นลิงก์ฝัง: วิดีโอ, เพลย์ลิสต์, ช่อง (/channel/UC...)
window.ytEmbed = function (u) {
  var m, base = 'https://www.youtube-nocookie.com/embed/';
  u = (u || '').trim();
  if ((m = u.match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/))) return base + m[1];
  if ((m = u.match(/[?&]list=([\w-]+)/))) return base + 'videoseries?list=' + m[1];
  if ((m = u.match(/(?:^|\/channel\/)UC([\w-]{22})/))) return base + 'videoseries?list=UU' + m[1];
  return null;
};
