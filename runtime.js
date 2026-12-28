/*
 * Star Creator Chatter OS — page runtime.
 * Each page has:
 *   <template id="dc-root">  the page markup, with {{holes}}, <template data-sc="for" list="{{x}}" as="item"> loops
 *                            and <template data-sc="if" value="{{flag}}"> conditionals
 *   <script id="dc-logic">   class Component extends DCLogic { renderVals() { return {...} } }
 * renderVals() returns every value and handler the markup uses. setState() re-renders.
 * Events: onClick / onChange / onKeyDown="{{handlerName}}".
 */
(function () {
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var parts = path.split('.');
    var v = scope[parts[0]];
    for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function str(v) { return v == null ? '' : String(v); }
  function interp(s, scope) { return s.replace(HOLE, function (_, p) { return str(lookup(p, scope)); }); }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    this.state = Object.assign({}, this.state, patch || {});
    if (app) render();
  };
  DCLogic.prototype.forceUpdate = function () { if (app) render(); };

  var comp, rootTpl, app, handlers = [], rendering = false, dirty = false;
  var BOOL = { checked: 1, disabled: 1, selected: 1, readonly: 1, required: 1, multiple: 1, hidden: 1 };

  function bindEvent(el, name, fn) {
    if (typeof fn !== 'function') return;
    var id = handlers.push(fn) - 1;
    el.setAttribute('data-dc-' + name.slice(2), String(id));
  }

  function build(src, scope, out) {
    var nodes = src.childNodes;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(interp(n.nodeValue, scope))); continue; }
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'TEMPLATE' && n.hasAttribute('data-sc')) {
        var kind = n.getAttribute('data-sc');
        if (kind === 'for') {
          var lm = (n.getAttribute('list') || '').match(WHOLE);
          var list = lm ? lookup(lm[1], scope) : null;
          var as = n.getAttribute('as') || 'item';
          (Array.isArray(list) ? list : []).forEach(function (item, idx) {
            var s = Object.create(scope); s[as] = item; s.$index = idx;
            build(n.content, s, out);
          });
        } else if (kind === 'if') {
          var vm = (n.getAttribute('value') || '').match(WHOLE);
          var val = vm ? lookup(vm[1], scope) : n.getAttribute('value');
          if (val && val !== 'false') build(n.content, scope, out);
        }
        continue;
      }
      var el = document.importNode(n, false);
      var selectValue;
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        var name = a.name, value = a.value;
        if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
        var m = value.match(WHOLE);
        if (name.indexOf('on') === 0 && m) { el.removeAttribute(name); bindEvent(el, name, lookup(m[1], scope)); return; }
        if (!m) { if (value.indexOf('{{') !== -1) el.setAttribute(name, interp(value, scope)); return; }
        var raw = lookup(m[1], scope);
        if (BOOL[name]) {
          var on = !!raw && raw !== 'false';
          if (on) el.setAttribute(name, ''); else el.removeAttribute(name);
          try { el[name] = on; } catch (e) {}
          return;
        }
        if (name === 'value') {
          if (el.tagName === 'SELECT') { el.removeAttribute('value'); selectValue = str(raw); return; }
          el.setAttribute('value', str(raw));
          if (el.tagName === 'TEXTAREA') el.textContent = str(raw);
          try { el.value = str(raw); } catch (e) {}
          return;
        }
        el.setAttribute(name, str(raw));
      });
      if (el.tagName !== 'TEXTAREA' || !el.textContent) build(n, scope, el);
      if (selectValue !== undefined) {
        Array.prototype.forEach.call(el.querySelectorAll("option"), function (o) {
          if (o.value === selectValue) o.setAttribute('selected', ''); else o.removeAttribute('selected');
        });
      }
      out.appendChild(el);
    }
    return out;
  }

  function render() {
    if (rendering) { dirty = true; return; }
    rendering = true;
    do {
      dirty = false;
      handlers = [];
      var vals = comp.renderVals ? comp.renderVals() : {};
      var next = document.createElement('div');
      next.id = 'app';
      build(rootTpl.content, vals, next);
      window.morphdom(app, next, { childrenOnly: true });
    } while (dirty);
    rendering = false;
  }

  function closestWith(target, attr) {
    var el = target && target.nodeType === 1 ? target : target && target.parentElement;
    while (el && el !== document) { if (el.hasAttribute && el.hasAttribute(attr)) return el; el = el.parentElement; }
    return null;
  }
  function dispatch(attr, e) {
    var el = closestWith(e.target, attr);
    if (!el) return;
    var fn = handlers[Number(el.getAttribute(attr))];
    if (fn) fn(e);
  }
  function isChangeType(el) {
    if (el.tagName === 'SELECT') return true;
    if (el.tagName === 'INPUT') { var t = (el.type || '').toLowerCase(); return t === 'checkbox' || t === 'radio' || t === 'file'; }
    return false;
  }
  document.addEventListener('click', function (e) { dispatch('data-dc-click', e); });
  document.addEventListener('keydown', function (e) { dispatch('data-dc-keydown', e); });
  document.addEventListener('input', function (e) { if (!isChangeType(e.target)) dispatch('data-dc-change', e); });
  document.addEventListener('change', function (e) { if (isChangeType(e.target)) dispatch('data-dc-change', e); });

  function boot() {
    rootTpl = document.getElementById('dc-root');
    app = document.getElementById('app');
    var code = document.getElementById('dc-logic').textContent;
    var Component = new Function('DCLogic', code + '\n;return Component;')(DCLogic);
    comp = new Component({});
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
