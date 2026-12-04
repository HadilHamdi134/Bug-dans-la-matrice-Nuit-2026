document.getElementById('gb').addEventListener('submit', function (e) {
  e.preventDefault();
  var MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  var d = new Date();
  function clean(s) { return s.replace(/[<>&]/g, ''); }
  var art = document.createElement('article');
  art.className = 'msg';
  art.innerHTML = '<header><span>' + clean(document.getElementById('gb-name').value) + '</span><span>' +
    d.getDate() + ' ' + MOIS[d.getMonth()] + ' ' + d.getFullYear() + '</span></header><p>' + clean(document.getElementById('gb-text').value) + '</p>';
  var book = document.getElementById('book');
  book.insertBefore(art, book.firstChild);
  e.target.reset();
});
