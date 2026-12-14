/* Render proyectos cards from data/projects.json at runtime */
(function () {
  'use strict';

  var grid = document.querySelector('.projects-grid');
  if (!grid) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce || !('fetch' in window)) return;

  fetch('data/projects.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var projects = Array.isArray(data) ? data : (data.projects || []);
      var container = document.createDocumentFragment();
      projects.forEach(function (item, idx) {
        var card = document.createElement('article');
        card.className = 'case-card reveal';
        card.setAttribute('data-category', item.category || '');
        card.setAttribute('data-id', item.id || '');
        card.setAttribute('style', '--d:' + (idx * 0.08) + 's');
        
        var bp = document.createElement('div');
        bp.className = 'blueprint-slot';
        bp.setAttribute('aria-hidden', 'true');
        bp.innerHTML = '<span>IMG-' + (idx + 1) + '</span><span>Imagen pendiente de autorización</span>';
        
        var meta = document.createElement('p');
        meta.className = 'case-meta';
        var year = item.year ? ' · ' + item.year : ' · año sin confirmar';
        meta.textContent = (item.place || '') + year;
        
        var h3 = document.createElement('h3');
        h3.textContent = item.name || '';
        
        var scope = document.createElement('p');
        scope.className = 'case-scope';
        scope.textContent = item.scope || '';
        
        var result = document.createElement('p');
        result.className = 'case-result';
        result.textContent = item.result || '';
        
        card.appendChild(bp);
        card.appendChild(meta);
        card.appendChild(h3);
        card.appendChild(scope);
        card.appendChild(result);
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