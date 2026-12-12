(function(){
  var q=document.getElementById('q'); if(!q){return;}
  var links=[].slice.call(document.querySelectorAll('nav a[data-k]'));
  var heads=[].slice.call(document.querySelectorAll('nav h4'));
  q.addEventListener('input',function(){
    var t=q.value.trim().toUpperCase();
    links.forEach(function(a){a.style.display=(t===''||a.getAttribute('data-k').indexOf(t)>=0)?'':'none';});
    heads.forEach(function(h){var n=h.nextElementSibling,any=false;
      while(n&&n.tagName==='A'){if(n.style.display!=='none'){any=true;}n=n.nextElementSibling;}
      h.style.display=any?'':'none';});
  });
  q.addEventListener('keydown',function(e){if(e.key==='Enter'){var v=links.filter(function(a){return a.style.display!=='none';});if(v.length){location.href=v[0].href;}}});
  var on=document.querySelector('nav a.on'); if(on){on.scrollIntoView({block:'center'});}
})();
