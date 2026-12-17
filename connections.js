// The editor lives inside the star page so the map and the journal stay in place.
function mountConnections(panel, source) {
  const root = $('.connections', panel.el);
  const types = RELATION;
  root.innerHTML = `<div class="connection-head">
    <button data-list aria-expanded="false"></button>
    <button data-connect>${sign('link')}Connect a star</button>
  </div><div data-editor hidden></div>`;
  const toggle = $('[data-list]',root);
  const add = $('[data-connect]',root);
  const editor = $('[data-editor]',root);
  let mode = 'closed', pending;
  panel.leave = () => pending?.abort();
  const near = () => Store.near(source);

  function count() {
    toggle.innerHTML = `<span class="h2">Connections</span><small>${String(near().length).padStart(2,'0')}</small>`;
    toggle.setAttribute('aria-label','Connections, ' + near().length);
    toggle.setAttribute('aria-expanded',String(mode !== 'closed'));
  }
  function show(next,html) {
    pending?.abort();
    mode = next;
    count();
    add.hidden = next === 'search' || next === 'edit';
    editor.hidden = next === 'closed';
    editor.innerHTML = html;
    // One short fade for the whole, and nothing after it. What is read here stays where it is.
    if (!Sky.still.matches) editor.animate([{opacity:0},{opacity:1}],{duration:140,easing:'ease-out'});
  }
  function describe(id) {
    const cover = Store.cover(id);
    return `${cover ? coverImg(id,'','cover') : '<i></i>'}
      <span><strong>${esc(T(id))}</strong><small>${esc([Names.kind(Store.work(id).kind), Store.by(id)].filter(Boolean).join(' · '))}</small></span>`;
  }
  function list() {
    const links = near();
    show('list',links.map(link => `<div class="connection-item">
      <a class="connection-title" href="#star-${esc(link.id)}">${describe(link.id)}</a>
      <button class="m l44" aria-label="Edit connection with ${esc(T(link.id))}" title="Edit connection">${sign('pencil')}Edit</button>
      <p><span class="rel ${link.k}">${types[link.k]}</span>${(link.why || '').trim() ? `<span class="why-line">${esc(link.why.trim())}</span>` : ''}</p>
    </div>`).join('') || '<p class="m">No connections yet. Choose a star you’ve already saved.</p>');
    $$('.connection-item button',editor).forEach((button,index) => {
      button.onclick = () => edit(links[index].id);
    });
  }
  function close() {
    show('closed','');
    toggle.focus({preventScroll:true});
  }
  function cancel() {
    list();
    toggle.focus({preventScroll:true});
  }
  function search() {
    show('search',`<div class="connection-search">
      <input class="ed" type="search" aria-label="Search your stars" placeholder="Search by title, creator or category" autocomplete="off">
      <button class="m l44">Cancel</button>
    </div><div class="connection-results"></div>`);
    const input = $('input',editor);
    const results = $('.connection-results',editor);
    $('button',editor).onclick = cancel;
    const linked = new Set(near().map(link => link.id));
    const ids = Store.ids().filter(id => id !== source);
    function filter() {
      const query = Mind.norm(input.value);
      const matches = ids.filter(id => {
        const w = Store.work(id);
        return Mind.norm([w.title,w.aka,w.by,w.kind,w.cat,Names.kind(w.kind),Names.cat(w.cat)].join(' ')).includes(query);
      }).sort((a,b) => Number(linked.has(a))-Number(linked.has(b)));
      results.innerHTML = matches.map(id => `<button class="connection-title">${describe(id)}
        <span class="m">${linked.has(id) ? 'Connected · Edit' : 'Select'}</span></button>`).join('') ||
        `<p class="m" role="status">${ids.length ? 'No matching stars in your universe.' : 'Add another star to your universe first.'}</p>`;
      $$('button',results).forEach((button,i) => button.onclick = () => edit(matches[i]));
      results.scrollTop = 0;
    }
    input.oninput = filter;
    filter();
    input.focus({preventScroll:true});
    input.scrollIntoView({block:'nearest'});
  }
  function edit(target) {
    const old = near().find(link => link.id === target);
    const choices = old?.k === 'guess' ? types : {mine:types.mine,fact:types.fact};
    show('edit',`<form class="connection-form">
      <div class="connection-title">${describe(target)}
        ${old ? '' : '<button type="button" class="m l44" data-change>Change</button>'}</div>
      <fieldset><legend class="m">Connection type</legend>
      ${Object.entries(choices).map(([k,name]) => `<label><input type="radio" name="kind" value="${k}" ${k === (old?.k || 'mine') ? 'checked' : ''}> ${name}</label>`).join('')}</fieldset>
      <label>What connects these two stars? <span class="m">(optional)</span>
        <textarea rows="2" placeholder="I first heard this song on the train home…"></textarea>
      </label>
      <div class="row"><button class="pill">${old ? 'Save changes' : 'Save connection'}</button>
        <button type="button" class="l44" data-cancel>Cancel</button>
        ${old ? '<button type="button" class="m l44" data-remove>Remove connection</button>' : ''}
      </div><p role="alert" class="soft" hidden></p>
    </form>`);
    const form = $('form',editor);
    const reason = $('textarea',form);
    reason.value = old?.why || '';
    const suggestion = old ? null : Discovery.bindReasons(form,source,target,
      (pending = new AbortController()).signal);
    function save(next) {
      if (!Store.changeLink(source,target,next)) {
        const error = $('[role=alert]',form);
        error.textContent = 'Could not save this connection. Check browser storage and try again.';
        error.hidden = false;
        return;
      }
      const token = next && !old ? Discovery.record('connect',target,source,
        suggestion?.current() || {relationshipType:next.k}) : null;
      Sky.sync();
      cancel();
      Toast(next ? (old ? 'Connection updated' : 'Stars connected') : 'Connection removed',() => {
        if (!Store.changeLink(source,target,old)) return Toast('Could not undo this change');
        if (token) Patterns.undo(token);
        Sky.sync();
        page?.refreshConnections?.();
        if (page?.P === PAGES.home) PAGES.home.update(page,cur);
        Toast('Change undone');
      });
    }
    form.onsubmit = event => {
      event.preventDefault();
      save({k:form.elements.kind.value,why:reason.value});
    };
    $('[data-cancel]',form).onclick = cancel;
    if (old) $('[data-remove]',form).onclick = () => save(null);
    else $('[data-change]',form).onclick = search;
    form.scrollIntoView({block:'nearest'});
    $('input:checked',form).focus({preventScroll:true});
  }
  panel.refreshConnections = () => mode === 'list' ? list() : count();
  toggle.onclick = () => mode === 'closed' ? list() : close();
  add.onclick = search;
  root.onkeydown = event => {
    if (event.key !== 'Escape' || mode === 'closed') return;
    event.preventDefault();
    event.stopPropagation();
    if (mode === 'list') close();
    else cancel();
  };
  count();
}
