/* Small, local compatibility helpers for older classroom browsers. Native APIs stay in place. */
(function (global) {
  'use strict';
  var objectPrototype = Object.prototype;
  var maxLength = 9007199254740991;
  var symbolIterator = typeof Symbol === 'function' && Symbol.iterator;
  var symbolMatch = typeof Symbol === 'function' && Symbol.match;
  var symbolReplace = typeof Symbol === 'function' && Symbol.replace;
  var symbolSpecies = typeof Symbol === 'function' && Symbol.species;
  var symbolPrimitive = typeof Symbol === 'function' && Symbol.toPrimitive;

  function install(target, name, value) {
    if (target && typeof target[name] !== 'function') {
      Object.defineProperty(target, name, { value: value, writable: true, configurable: true });
    }
  }
  function requireObject(value) {
    if (value === null || typeof value === 'undefined') throw new TypeError('A value is required.');
    return Object(value);
  }
  function string(value) {
    if (typeof value === 'symbol') throw new TypeError('Cannot convert a Symbol to a string.');
    return String(value);
  }
  function integer(value) {
    if (typeof value === 'bigint' || typeof value === 'symbol') throw new TypeError('A numeric index is required.');
    var number = Number(value);
    if (number !== number || number === 0) return 0;
    if (number === Infinity || number === -Infinity) return number;
    return (number < 0 ? -1 : 1) * Math.floor(Math.abs(number));
  }
  function lengthOf(value) {
    return Math.min(Math.max(integer(value), 0), maxLength);
  }
  function primitive(value) {
    if (value === null || typeof value !== 'object' && typeof value !== 'function') return value;
    var method, result;
    if (symbolPrimitive) {
      method = value[symbolPrimitive];
      if (method !== null && typeof method !== 'undefined') {
        if (typeof method !== 'function') throw new TypeError('Invalid primitive conversion.');
        result = method.call(value, 'string');
        if (result === null || typeof result !== 'object' && typeof result !== 'function') return result;
        throw new TypeError('Invalid primitive conversion.');
      }
    }
    method = value.toString;
    if (typeof method === 'function') {
      result = method.call(value);
      if (result === null || typeof result !== 'object' && typeof result !== 'function') return result;
    }
    method = value.valueOf;
    if (typeof method === 'function') {
      result = method.call(value);
      if (result === null || typeof result !== 'object' && typeof result !== 'function') return result;
    }
    throw new TypeError('Invalid property key.');
  }
  function propertyKey(value) {
    var key = primitive(value);
    return typeof key === 'symbol' ? key : string(key);
  }
  function put(target, key, value) {
    Object.defineProperty(target, key, { value: value, enumerable: true, writable: true, configurable: true });
  }

  install(String.prototype, 'replaceAll', function replaceAll(searchValue, replacement) {
    requireObject(this);
    var receiver = this,method,matcher,isRegex = false;
    if (searchValue !== null && typeof searchValue !== 'undefined') {
      if (typeof searchValue === 'object' || typeof searchValue === 'function') {
        matcher = symbolMatch ? searchValue[symbolMatch] : undefined;
        if (typeof matcher !== 'undefined') isRegex = Boolean(matcher);else
        isRegex = objectPrototype.toString.call(searchValue) === '[object RegExp]';
      }
      if (isRegex && string(searchValue.flags).indexOf('g') === -1) throw new TypeError('replaceAll requires a global regular expression.');
      if (symbolReplace) {
        method = searchValue[symbolReplace];
        if (method !== null && typeof method !== 'undefined') {
          if (typeof method !== 'function') throw new TypeError('Invalid replacement method.');
          return method.call(searchValue, receiver, replacement);
        }
      }
    }
    var text = string(receiver),search = string(searchValue),functional = typeof replacement === 'function';
    var replacementText = functional ? '' : string(replacement);
    var searchLength = search.length,step = Math.max(1, searchLength),start = 0,result = '',position = text.indexOf(search, 0);
    while (position !== -1) {
      var insert;
      if (functional) insert = string(replacement.call(undefined, search, position, text));else
      insert = replacementText.replace(/\$([$&`'])/g, function (match, token) {
        if (token === '$') return '$';
        if (token === '&') return search;
        if (token === '`') return text.slice(0, position);
        return text.slice(position + searchLength);
      });
      result += text.slice(start, position) + insert;
      start = position + searchLength;
      if (position + step > text.length) break;
      position = text.indexOf(search, position + step);
    }
    return result + text.slice(start);
  });

  install(Array.prototype, 'at', function at(index) {
    var source = requireObject(this),length = lengthOf(source.length),position = integer(index);
    if (position < 0) position += length;
    return position < 0 || position >= length ? undefined : source[position];
  });
  function speciesArray(source) {
    var constructor;
    if (Array.isArray(source)) {
      constructor = source.constructor;
      if (constructor !== null && (typeof constructor === 'object' || typeof constructor === 'function') && symbolSpecies) {
        constructor = constructor[symbolSpecies];
        if (constructor === null) constructor = undefined;
      }
    }
    if (typeof constructor === 'undefined') return [];
    if (typeof constructor !== 'function') throw new TypeError('Invalid array constructor.');
    return new constructor(0);
  }
  function flatten(target, source, sourceLength, depth, mapper, thisArg, targetIndex) {
    var index, element;
    for (index = 0; index < sourceLength; index++) {
      if (!(index in source)) continue;
      element = source[index];
      if (mapper) element = mapper.call(thisArg, element, index, source);
      if (depth > 0 && Array.isArray(element)) targetIndex = flatten(target, element, lengthOf(element.length), depth - 1, null, undefined, targetIndex);else
      {
        if (targetIndex >= maxLength) throw new TypeError('The flattened array is too large.');
        put(target, targetIndex, element);
        targetIndex++;
      }
    }
    return targetIndex;
  }
  install(Array.prototype, 'flat', function flat(depth) {
    var source = requireObject(this),length = lengthOf(source.length),count = typeof depth === 'undefined' ? 1 : integer(depth),result = speciesArray(source);
    flatten(result, source, length, count, null, undefined, 0);
    return result;
  });
  install(Array.prototype, 'flatMap', function flatMap(mapper, thisArg) {
    var source = requireObject(this),length = lengthOf(source.length);
    if (typeof mapper !== 'function') throw new TypeError('flatMap requires a function.');
    var result = speciesArray(source);
    flatten(result, source, length, 1, mapper, thisArg, 0);
    return result;
  });
  install(Object, 'hasOwn', function hasOwn(value, key) {
    return objectPrototype.hasOwnProperty.call(requireObject(value), key);
  });
  install(Object, 'fromEntries', function fromEntries(entries) {
    requireObject(entries);
    var method = symbolIterator && entries[symbolIterator],iterator,next,index = 0,result = {},step,entry,key,value;
    if (typeof method === 'function') iterator = method.call(entries);else
    if (!symbolIterator && Array.isArray(entries)) iterator = { next: function () {return index < entries.length ? { done: false, value: entries[index++] } : { done: true };} };else
    throw new TypeError('Entries must be iterable.');
    if (iterator === null || typeof iterator !== 'object' && typeof iterator !== 'function') throw new TypeError('Invalid iterator.');
    next = iterator.next;
    try {
      while (true) {
        step = next.call(iterator);
        if (step === null || typeof step !== 'object' && typeof step !== 'function') throw new TypeError('Invalid iterator result.');
        if (step.done) return result;
        entry = step.value;
        if (entry === null || typeof entry !== 'object' && typeof entry !== 'function') throw new TypeError('An entry must contain a key and a value.');
        key = entry[0];
        value = entry[1];
        put(result, propertyKey(key), value);
      }
    } catch (error) {
      try {if (typeof iterator['return'] === 'function') iterator['return']();} catch (ignored) {}
      throw error;
    }
  });

  function hierarchyError() {
    if (typeof global.DOMException === 'function') return new global.DOMException('The requested child arrangement is invalid.', 'HierarchyRequestError');
    var error = new Error('The requested child arrangement is invalid.');
    error.name = 'HierarchyRequestError';
    return error;
  }
  function isNode(value) {
    if (!value || typeof value !== 'object') return false;
    var nativeSame = global.Node && global.Node.prototype && global.Node.prototype.isSameNode;
    if (typeof nativeSame === 'function') {
      try {return nativeSame.call(value, value) === true;} catch (ignored) {return false;}
    }
    return typeof value.nodeType === 'number' && typeof value.appendChild === 'function';
  }
  function replaceChildren() {
    var target = this,doc = target.nodeType === 9 ? target : target.ownerDocument;
    if (!doc || !target.appendChild || !target.removeChild || target.nodeType !== 1 && target.nodeType !== 9 && target.nodeType !== 11) throw new TypeError('Invalid parent node.');
    var node, index, value;
    if (arguments.length === 1 && isNode(arguments[0])) node = arguments[0];else
    {
      node = doc.createDocumentFragment();
      for (index = 0; index < arguments.length; index++) {
        value = arguments[index];
        node.appendChild(isNode(value) ? value : doc.createTextNode(string(value)));
      }
    }
    if (node === target || typeof node.contains === 'function' && node.contains(target)) throw hierarchyError();
    if (node.nodeType === 9 || node.nodeType === 2 || node.nodeType === 10 && target.nodeType !== 9) throw hierarchyError();
    // Native insertion into an empty document validates its element/doctype/text rules before removing anything.
    if (target.nodeType === 9) target.cloneNode(false).appendChild(node.cloneNode(true));
    while (target.firstChild) target.removeChild(target.firstChild);
    target.appendChild(node);
  }
  install(global.Element && global.Element.prototype, 'replaceChildren', replaceChildren);
  install(global.Document && global.Document.prototype, 'replaceChildren', replaceChildren);
  install(global.DocumentFragment && global.DocumentFragment.prototype, 'replaceChildren', replaceChildren);

  // Grid gap existed before flex gap; measure actual flex layout instead of checking the CSS property alone.
  function detectFlexGap() {
    var doc = global.document,box,child;
    if (!doc || !doc.documentElement || !doc.createElement) return;
    try {
      box = doc.createElement('div');
      box.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;top:-9999px;display:flex;flex-direction:column;row-gap:1px;padding:0;border:0;margin:0;';
      child = doc.createElement('div');
      child.style.cssText = 'height:1px;min-height:1px;flex:none;padding:0;border:0;margin:0;';
      box.appendChild(child);
      box.appendChild(child.cloneNode(false));
      doc.documentElement.appendChild(box);
      if (box.scrollHeight === 2) {
        if (doc.documentElement.classList) doc.documentElement.classList.add('beard-no-flex-gap');else
        doc.documentElement.className += ' beard-no-flex-gap';
      }
    } catch (ignored) {} finally {
      if (box && box.parentNode) box.parentNode.removeChild(box);
    }
  }
  detectFlexGap();
  global.BeardBrowserCompat = { ready: true, version: '01.0030' };
})(typeof window !== 'undefined' ? window : this);