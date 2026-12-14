/* Render featured cases on index.html from data/projects.json at runtime */
(function () {
  'use strict';

  var grid = document.querySelector('.featured-grid');
  if (!grid) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce || !('fetch' in window)) return;

  fetch('data/projects.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var projects = Array.isArray(data) ? data : (data.projects || []);
      var container = document.createDocumentFragment();
      projects.slice(0, 3).forEach(function (item, idx) {
        var card = document.createElement('article');
        card.className = 'case-card reveal';
        card.setAttribute('data-category', item.category || '');
        card.setAttribute('style', '--d:' + (idx * 0.08) + 's');
        
        var meta = document.createElement('p');
        meta.className = 'case-meta';
        meta.textContent = (item.place || '') + (item.year ? ' · ' + item.year : ' · Línea de alta velocidad');
        
        var h3 = document.createElement('h3');
        h3.textContent = item.name || '';
        
        var p = document.createElement('p');
        p.textContent = (item.scope || '') + '.';
        
        var link = document.createElement('a');
        link.href = 'proyectos.html';
        link.textContent = 'Ver proyecto';
        
        card.appendChild(meta);
        card.appendChild(h3);
        card.appendChild(p);
        card.appendChild(link);
        container.appendChild(card);
      });
      
      // Replace existing content
      while (grid.firstChild) grid.removeChild(grid.firstChild);
      grid.appendChild(container);
    })
    .catch(function () {
      /* Keep static HTML on fetch failure */
    });
})();