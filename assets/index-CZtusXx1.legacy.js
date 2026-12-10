"use strict";
(() => {
  // dist/assets/index-CZtusXx1.js
  (function() {
    const t = document.createElement("link").relList;
    if (t && t.supports && t.supports("modulepreload")) return;
    for (const l of document.querySelectorAll('link[rel="modulepreload"]')) r(l);
    new MutationObserver((l) => {
      for (const i of l) if (i.type === "childList") for (const o of i.addedNodes) o.tagName === "LINK" && o.rel === "modulepreload" && r(o);
    }).observe(document, { childList: true, subtree: true });
    function n(l) {
      const i = {};
      return l.integrity && (i.integrity = l.integrity), l.referrerPolicy && (i.referrerPolicy = l.referrerPolicy), l.crossOrigin === "use-credentials" ? i.credentials = "include" : l.crossOrigin === "anonymous" ? i.credentials = "omit" : i.credentials = "same-origin", i;
    }
    function r(l) {
      if (l.ep) return;
      l.ep = true;
      const i = n(l);
      fetch(l.href, i);
    }
  })();
  function Zc(e2) {
    return e2 && e2.__esModule && Object.prototype.hasOwnProperty.call(e2, "default") ? e2.default : e2;
  }
  var ws = { exports: {} };
  var j = {};
  var lr = Symbol.for("react.element");
  var Jc = Symbol.for("react.portal");
  var bc = Symbol.for("react.fragment");
  var ed = Symbol.for("react.strict_mode");
  var td = Symbol.for("react.profiler");
  var nd = Symbol.for("react.provider");
  var rd = Symbol.for("react.context");
  var ld = Symbol.for("react.forward_ref");
  var id = Symbol.for("react.suspense");
  var od = Symbol.for("react.memo");
  var ad = Symbol.for("react.lazy");
  var bo = Symbol.iterator;
  function sd(e2) {
    return e2 === null || typeof e2 != "object" ? null : (e2 = bo && e2[bo] || e2["@@iterator"], typeof e2 == "function" ? e2 : null);
  }
  var xs = { isMounted: function() {
    return false;
  }, enqueueForceUpdate: function() {
  }, enqueueReplaceState: function() {
  }, enqueueSetState: function() {
  } };
  var Ss = Object.assign;
  var ks = {};
  function gn(e2, t, n) {
    this.props = e2, this.context = t, this.refs = ks, this.updater = n || xs;
  }
  gn.prototype.isReactComponent = {};
  gn.prototype.setState = function(e2, t) {
    if (typeof e2 != "object" && typeof e2 != "function" && e2 != null) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, e2, t, "setState");
  };
  gn.prototype.forceUpdate = function(e2) {
    this.updater.enqueueForceUpdate(this, e2, "forceUpdate");
  };
  function Ms() {
  }
  Ms.prototype = gn.prototype;
  function eo(e2, t, n) {
    this.props = e2, this.context = t, this.refs = ks, this.updater = n || xs;
  }
  var to = eo.prototype = new Ms();
  to.constructor = eo;
  Ss(to, gn.prototype);
  to.isPureReactComponent = true;
  var ea = Array.isArray;
  var Es = Object.prototype.hasOwnProperty;
  var no = { current: null };
  var Cs = { key: true, ref: true, __self: true, __source: true };
  function _s(e2, t, n) {
    var r, l = {}, i = null, o = null;
    if (t != null) for (r in t.ref !== void 0 && (o = t.ref), t.key !== void 0 && (i = "" + t.key), t) Es.call(t, r) && !Cs.hasOwnProperty(r) && (l[r] = t[r]);
    var a = arguments.length - 2;
    if (a === 1) l.children = n;
    else if (1 < a) {
      for (var s = Array(a), u = 0; u < a; u++) s[u] = arguments[u + 2];
      l.children = s;
    }
    if (e2 && e2.defaultProps) for (r in a = e2.defaultProps, a) l[r] === void 0 && (l[r] = a[r]);
    return { $$typeof: lr, type: e2, key: i, ref: o, props: l, _owner: no.current };
  }
  function ud(e2, t) {
    return { $$typeof: lr, type: e2.type, key: t, ref: e2.ref, props: e2.props, _owner: e2._owner };
  }
  function ro(e2) {
    return typeof e2 == "object" && e2 !== null && e2.$$typeof === lr;
  }
  function cd(e2) {
    var t = { "=": "=0", ":": "=2" };
    return "$" + e2.replace(/[=:]/g, function(n) {
      return t[n];
    });
  }
  var ta = /\/+/g;
  function Tl(e2, t) {
    return typeof e2 == "object" && e2 !== null && e2.key != null ? cd("" + e2.key) : t.toString(36);
  }
  function Nr(e2, t, n, r, l) {
    var i = typeof e2;
    (i === "undefined" || i === "boolean") && (e2 = null);
    var o = false;
    if (e2 === null) o = true;
    else switch (i) {
      case "string":
      case "number":
        o = true;
        break;
      case "object":
        switch (e2.$$typeof) {
          case lr:
          case Jc:
            o = true;
        }
    }
    if (o) return o = e2, l = l(o), e2 = r === "" ? "." + Tl(o, 0) : r, ea(l) ? (n = "", e2 != null && (n = e2.replace(ta, "$&/") + "/"), Nr(l, t, n, "", function(u) {
      return u;
    })) : l != null && (ro(l) && (l = ud(l, n + (!l.key || o && o.key === l.key ? "" : ("" + l.key).replace(ta, "$&/") + "/") + e2)), t.push(l)), 1;
    if (o = 0, r = r === "" ? "." : r + ":", ea(e2)) for (var a = 0; a < e2.length; a++) {
      i = e2[a];
      var s = r + Tl(i, a);
      o += Nr(i, t, n, s, l);
    }
    else if (s = sd(e2), typeof s == "function") for (e2 = s.call(e2), a = 0; !(i = e2.next()).done; ) i = i.value, s = r + Tl(i, a++), o += Nr(i, t, n, s, l);
    else if (i === "object") throw t = String(e2), Error("Objects are not valid as a React child (found: " + (t === "[object Object]" ? "object with keys {" + Object.keys(e2).join(", ") + "}" : t) + "). If you meant to render a collection of children, use an array instead.");
    return o;
  }
  function cr(e2, t, n) {
    if (e2 == null) return e2;
    var r = [], l = 0;
    return Nr(e2, r, "", "", function(i) {
      return t.call(n, i, l++);
    }), r;
  }
  function dd(e2) {
    if (e2._status === -1) {
      var t = e2._result;
      t = t(), t.then(function(n) {
        (e2._status === 0 || e2._status === -1) && (e2._status = 1, e2._result = n);
      }, function(n) {
        (e2._status === 0 || e2._status === -1) && (e2._status = 2, e2._result = n);
      }), e2._status === -1 && (e2._status = 0, e2._result = t);
    }
    if (e2._status === 1) return e2._result.default;
    throw e2._result;
  }
  var ue = { current: null };
  var Tr = { transition: null };
  var fd = { ReactCurrentDispatcher: ue, ReactCurrentBatchConfig: Tr, ReactCurrentOwner: no };
  function Ls() {
    throw Error("act(...) is not supported in production builds of React.");
  }
  j.Children = { map: cr, forEach: function(e2, t, n) {
    cr(e2, function() {
      t.apply(this, arguments);
    }, n);
  }, count: function(e2) {
    var t = 0;
    return cr(e2, function() {
      t++;
    }), t;
  }, toArray: function(e2) {
    return cr(e2, function(t) {
      return t;
    }) || [];
  }, only: function(e2) {
    if (!ro(e2)) throw Error("React.Children.only expected to receive a single React element child.");
    return e2;
  } };
  j.Component = gn;
  j.Fragment = bc;
  j.Profiler = td;
  j.PureComponent = eo;
  j.StrictMode = ed;
  j.Suspense = id;
  j.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = fd;
  j.act = Ls;
  j.cloneElement = function(e2, t, n) {
    if (e2 == null) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + e2 + ".");
    var r = Ss({}, e2.props), l = e2.key, i = e2.ref, o = e2._owner;
    if (t != null) {
      if (t.ref !== void 0 && (i = t.ref, o = no.current), t.key !== void 0 && (l = "" + t.key), e2.type && e2.type.defaultProps) var a = e2.type.defaultProps;
      for (s in t) Es.call(t, s) && !Cs.hasOwnProperty(s) && (r[s] = t[s] === void 0 && a !== void 0 ? a[s] : t[s]);
    }
    var s = arguments.length - 2;
    if (s === 1) r.children = n;
    else if (1 < s) {
      a = Array(s);
      for (var u = 0; u < s; u++) a[u] = arguments[u + 2];
      r.children = a;
    }
    return { $$typeof: lr, type: e2.type, key: l, ref: i, props: r, _owner: o };
  };
  j.createContext = function(e2) {
    return e2 = { $$typeof: rd, _currentValue: e2, _currentValue2: e2, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null }, e2.Provider = { $$typeof: nd, _context: e2 }, e2.Consumer = e2;
  };
  j.createElement = _s;
  j.createFactory = function(e2) {
    var t = _s.bind(null, e2);
    return t.type = e2, t;
  };
  j.createRef = function() {
    return { current: null };
  };
  j.forwardRef = function(e2) {
    return { $$typeof: ld, render: e2 };
  };
  j.isValidElement = ro;
  j.lazy = function(e2) {
    return { $$typeof: ad, _payload: { _status: -1, _result: e2 }, _init: dd };
  };
  j.memo = function(e2, t) {
    return { $$typeof: od, type: e2, compare: t === void 0 ? null : t };
  };
  j.startTransition = function(e2) {
    var t = Tr.transition;
    Tr.transition = {};
    try {
      e2();
    } finally {
      Tr.transition = t;
    }
  };
  j.unstable_act = Ls;
  j.useCallback = function(e2, t) {
    return ue.current.useCallback(e2, t);
  };
  j.useContext = function(e2) {
    return ue.current.useContext(e2);
  };
  j.useDebugValue = function() {
  };
  j.useDeferredValue = function(e2) {
    return ue.current.useDeferredValue(e2);
  };
  j.useEffect = function(e2, t) {
    return ue.current.useEffect(e2, t);
  };
  j.useId = function() {
    return ue.current.useId();
  };
  j.useImperativeHandle = function(e2, t, n) {
    return ue.current.useImperativeHandle(e2, t, n);
  };
  j.useInsertionEffect = function(e2, t) {
    return ue.current.useInsertionEffect(e2, t);
  };
  j.useLayoutEffect = function(e2, t) {
    return ue.current.useLayoutEffect(e2, t);
  };
  j.useMemo = function(e2, t) {
    return ue.current.useMemo(e2, t);
  };
  j.useReducer = function(e2, t, n) {
    return ue.current.useReducer(e2, t, n);
  };
  j.useRef = function(e2) {
    return ue.current.useRef(e2);
  };
  j.useState = function(e2) {
    return ue.current.useState(e2);
  };
  j.useSyncExternalStore = function(e2, t, n) {
    return ue.current.useSyncExternalStore(e2, t, n);
  };
  j.useTransition = function() {
    return ue.current.useTransition();
  };
  j.version = "18.3.1";
  ws.exports = j;
  var k = ws.exports;
  var Hn = Zc(k);
  var ri = {};
  var Ns = { exports: {} };
  var Ee = {};
  var Ts = { exports: {} };
  var Ps = {};
  (function(e2) {
    function t(L, I) {
      var _ = L.length;
      L.push(I);
      e: for (; 0 < _; ) {
        var P = _ - 1 >>> 1, R = L[P];
        if (0 < l(R, I)) L[P] = I, L[_] = R, _ = P;
        else break e;
      }
    }
    function n(L) {
      return L.length === 0 ? null : L[0];
    }
    function r(L) {
      if (L.length === 0) return null;
      var I = L[0], _ = L.pop();
      if (_ !== I) {
        L[0] = _;
        e: for (var P = 0, R = L.length, W = R >>> 1; P < W; ) {
          var ve = 2 * (P + 1) - 1, Qe = L[ve], de = ve + 1, we = L[de];
          if (0 > l(Qe, _)) de < R && 0 > l(we, Qe) ? (L[P] = we, L[de] = _, P = de) : (L[P] = Qe, L[ve] = _, P = ve);
          else if (de < R && 0 > l(we, _)) L[P] = we, L[de] = _, P = de;
          else break e;
        }
      }
      return I;
    }
    function l(L, I) {
      var _ = L.sortIndex - I.sortIndex;
      return _ !== 0 ? _ : L.id - I.id;
    }
    if (typeof performance == "object" && typeof performance.now == "function") {
      var i = performance;
      e2.unstable_now = function() {
        return i.now();
      };
    } else {
      var o = Date, a = o.now();
      e2.unstable_now = function() {
        return o.now() - a;
      };
    }
    var s = [], u = [], h = 1, g = null, f = 3, v = false, m = false, y = false, M = typeof setTimeout == "function" ? setTimeout : null, d = typeof clearTimeout == "function" ? clearTimeout : null, c = typeof setImmediate < "u" ? setImmediate : null;
    typeof navigator < "u" && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function p(L) {
      for (var I = n(u); I !== null; ) {
        if (I.callback === null) r(u);
        else if (I.startTime <= L) r(u), I.sortIndex = I.expirationTime, t(s, I);
        else break;
        I = n(u);
      }
    }
    function w(L) {
      if (y = false, p(L), !m) if (n(s) !== null) m = true, it(C);
      else {
        var I = n(u);
        I !== null && ot(w, I.startTime - L);
      }
    }
    function C(L, I) {
      m = false, y && (y = false, d(z), z = -1), v = true;
      var _ = f;
      try {
        for (p(I), g = n(s); g !== null && (!(g.expirationTime > I) || L && !ye()); ) {
          var P = g.callback;
          if (typeof P == "function") {
            g.callback = null, f = g.priorityLevel;
            var R = P(g.expirationTime <= I);
            I = e2.unstable_now(), typeof R == "function" ? g.callback = R : g === n(s) && r(s), p(I);
          } else r(s);
          g = n(s);
        }
        if (g !== null) var W = true;
        else {
          var ve = n(u);
          ve !== null && ot(w, ve.startTime - I), W = false;
        }
        return W;
      } finally {
        g = null, f = _, v = false;
      }
    }
    var T = false, E = null, z = -1, V = 5, A = -1;
    function ye() {
      return !(e2.unstable_now() - A < V);
    }
    function Re() {
      if (E !== null) {
        var L = e2.unstable_now();
        A = L;
        var I = true;
        try {
          I = E(true, L);
        } finally {
          I ? lt() : (T = false, E = null);
        }
      } else T = false;
    }
    var lt;
    if (typeof c == "function") lt = function() {
      c(Re);
    };
    else if (typeof MessageChannel < "u") {
      var ur = new MessageChannel(), Nl = ur.port2;
      ur.port1.onmessage = Re, lt = function() {
        Nl.postMessage(null);
      };
    } else lt = function() {
      M(Re, 0);
    };
    function it(L) {
      E = L, T || (T = true, lt());
    }
    function ot(L, I) {
      z = M(function() {
        L(e2.unstable_now());
      }, I);
    }
    e2.unstable_IdlePriority = 5, e2.unstable_ImmediatePriority = 1, e2.unstable_LowPriority = 4, e2.unstable_NormalPriority = 3, e2.unstable_Profiling = null, e2.unstable_UserBlockingPriority = 2, e2.unstable_cancelCallback = function(L) {
      L.callback = null;
    }, e2.unstable_continueExecution = function() {
      m || v || (m = true, it(C));
    }, e2.unstable_forceFrameRate = function(L) {
      0 > L || 125 < L ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : V = 0 < L ? Math.floor(1e3 / L) : 5;
    }, e2.unstable_getCurrentPriorityLevel = function() {
      return f;
    }, e2.unstable_getFirstCallbackNode = function() {
      return n(s);
    }, e2.unstable_next = function(L) {
      switch (f) {
        case 1:
        case 2:
        case 3:
          var I = 3;
          break;
        default:
          I = f;
      }
      var _ = f;
      f = I;
      try {
        return L();
      } finally {
        f = _;
      }
    }, e2.unstable_pauseExecution = function() {
    }, e2.unstable_requestPaint = function() {
    }, e2.unstable_runWithPriority = function(L, I) {
      switch (L) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          L = 3;
      }
      var _ = f;
      f = L;
      try {
        return I();
      } finally {
        f = _;
      }
    }, e2.unstable_scheduleCallback = function(L, I, _) {
      var P = e2.unstable_now();
      switch (typeof _ == "object" && _ !== null ? (_ = _.delay, _ = typeof _ == "number" && 0 < _ ? P + _ : P) : _ = P, L) {
        case 1:
          var R = -1;
          break;
        case 2:
          R = 250;
          break;
        case 5:
          R = 1073741823;
          break;
        case 4:
          R = 1e4;
          break;
        default:
          R = 5e3;
      }
      return R = _ + R, L = { id: h++, callback: I, priorityLevel: L, startTime: _, expirationTime: R, sortIndex: -1 }, _ > P ? (L.sortIndex = _, t(u, L), n(s) === null && L === n(u) && (y ? (d(z), z = -1) : y = true, ot(w, _ - P))) : (L.sortIndex = R, t(s, L), m || v || (m = true, it(C))), L;
    }, e2.unstable_shouldYield = ye, e2.unstable_wrapCallback = function(L) {
      var I = f;
      return function() {
        var _ = f;
        f = I;
        try {
          return L.apply(this, arguments);
        } finally {
          f = _;
        }
      };
    };
  })(Ps);
  Ts.exports = Ps;
  var pd = Ts.exports;
  var hd = k;
  var Me = pd;
  function x(e2) {
    for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e2, n = 1; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
    return "Minified React error #" + e2 + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  var zs = /* @__PURE__ */ new Set();
  var Un = {};
  function Vt(e2, t) {
    sn(e2, t), sn(e2 + "Capture", t);
  }
  function sn(e2, t) {
    for (Un[e2] = t, e2 = 0; e2 < t.length; e2++) zs.add(t[e2]);
  }
  var be = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u");
  var li = Object.prototype.hasOwnProperty;
  var md = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/;
  var na = {};
  var ra = {};
  function gd(e2) {
    return li.call(ra, e2) ? true : li.call(na, e2) ? false : md.test(e2) ? ra[e2] = true : (na[e2] = true, false);
  }
  function yd(e2, t, n, r) {
    if (n !== null && n.type === 0) return false;
    switch (typeof t) {
      case "function":
      case "symbol":
        return true;
      case "boolean":
        return r ? false : n !== null ? !n.acceptsBooleans : (e2 = e2.toLowerCase().slice(0, 5), e2 !== "data-" && e2 !== "aria-");
      default:
        return false;
    }
  }
  function vd(e2, t, n, r) {
    if (t === null || typeof t > "u" || yd(e2, t, n, r)) return true;
    if (r) return false;
    if (n !== null) switch (n.type) {
      case 3:
        return !t;
      case 4:
        return t === false;
      case 5:
        return isNaN(t);
      case 6:
        return isNaN(t) || 1 > t;
    }
    return false;
  }
  function ce(e2, t, n, r, l, i, o) {
    this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = r, this.attributeNamespace = l, this.mustUseProperty = n, this.propertyName = e2, this.type = t, this.sanitizeURL = i, this.removeEmptyString = o;
  }
  var ne = {};
  "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e2) {
    ne[e2] = new ce(e2, 0, false, e2, null, false, false);
  });
  [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(e2) {
    var t = e2[0];
    ne[t] = new ce(t, 1, false, e2[1], null, false, false);
  });
  ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(e2) {
    ne[e2] = new ce(e2, 2, false, e2.toLowerCase(), null, false, false);
  });
  ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(e2) {
    ne[e2] = new ce(e2, 2, false, e2, null, false, false);
  });
  "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e2) {
    ne[e2] = new ce(e2, 3, false, e2.toLowerCase(), null, false, false);
  });
  ["checked", "multiple", "muted", "selected"].forEach(function(e2) {
    ne[e2] = new ce(e2, 3, true, e2, null, false, false);
  });
  ["capture", "download"].forEach(function(e2) {
    ne[e2] = new ce(e2, 4, false, e2, null, false, false);
  });
  ["cols", "rows", "size", "span"].forEach(function(e2) {
    ne[e2] = new ce(e2, 6, false, e2, null, false, false);
  });
  ["rowSpan", "start"].forEach(function(e2) {
    ne[e2] = new ce(e2, 5, false, e2.toLowerCase(), null, false, false);
  });
  var lo = /[\-:]([a-z])/g;
  function io(e2) {
    return e2[1].toUpperCase();
  }
  "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e2) {
    var t = e2.replace(lo, io);
    ne[t] = new ce(t, 1, false, e2, null, false, false);
  });
  "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e2) {
    var t = e2.replace(lo, io);
    ne[t] = new ce(t, 1, false, e2, "http://www.w3.org/1999/xlink", false, false);
  });
  ["xml:base", "xml:lang", "xml:space"].forEach(function(e2) {
    var t = e2.replace(lo, io);
    ne[t] = new ce(t, 1, false, e2, "http://www.w3.org/XML/1998/namespace", false, false);
  });
  ["tabIndex", "crossOrigin"].forEach(function(e2) {
    ne[e2] = new ce(e2, 1, false, e2.toLowerCase(), null, false, false);
  });
  ne.xlinkHref = new ce("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
  ["src", "href", "action", "formAction"].forEach(function(e2) {
    ne[e2] = new ce(e2, 1, false, e2.toLowerCase(), null, true, true);
  });
  function oo(e2, t, n, r) {
    var l = ne.hasOwnProperty(t) ? ne[t] : null;
    (l !== null ? l.type !== 0 : r || !(2 < t.length) || t[0] !== "o" && t[0] !== "O" || t[1] !== "n" && t[1] !== "N") && (vd(t, n, l, r) && (n = null), r || l === null ? gd(t) && (n === null ? e2.removeAttribute(t) : e2.setAttribute(t, "" + n)) : l.mustUseProperty ? e2[l.propertyName] = n === null ? l.type === 3 ? false : "" : n : (t = l.attributeName, r = l.attributeNamespace, n === null ? e2.removeAttribute(t) : (l = l.type, n = l === 3 || l === 4 && n === true ? "" : "" + n, r ? e2.setAttributeNS(r, t, n) : e2.setAttribute(t, n))));
  }
  var rt = hd.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
  var dr = Symbol.for("react.element");
  var Bt = Symbol.for("react.portal");
  var Wt = Symbol.for("react.fragment");
  var ao = Symbol.for("react.strict_mode");
  var ii = Symbol.for("react.profiler");
  var Rs = Symbol.for("react.provider");
  var Is = Symbol.for("react.context");
  var so = Symbol.for("react.forward_ref");
  var oi = Symbol.for("react.suspense");
  var ai = Symbol.for("react.suspense_list");
  var uo = Symbol.for("react.memo");
  var st = Symbol.for("react.lazy");
  var As = Symbol.for("react.offscreen");
  var la = Symbol.iterator;
  function wn(e2) {
    return e2 === null || typeof e2 != "object" ? null : (e2 = la && e2[la] || e2["@@iterator"], typeof e2 == "function" ? e2 : null);
  }
  var K = Object.assign;
  var Pl;
  function Ln(e2) {
    if (Pl === void 0) try {
      throw Error();
    } catch (n) {
      var t = n.stack.trim().match(/\n( *(at )?)/);
      Pl = t && t[1] || "";
    }
    return `
` + Pl + e2;
  }
  var zl = false;
  function Rl(e2, t) {
    if (!e2 || zl) return "";
    zl = true;
    var n = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      if (t) if (t = function() {
        throw Error();
      }, Object.defineProperty(t.prototype, "props", { set: function() {
        throw Error();
      } }), typeof Reflect == "object" && Reflect.construct) {
        try {
          Reflect.construct(t, []);
        } catch (u) {
          var r = u;
        }
        Reflect.construct(e2, [], t);
      } else {
        try {
          t.call();
        } catch (u) {
          r = u;
        }
        e2.call(t.prototype);
      }
      else {
        try {
          throw Error();
        } catch (u) {
          r = u;
        }
        e2();
      }
    } catch (u) {
      if (u && r && typeof u.stack == "string") {
        for (var l = u.stack.split(`
`), i = r.stack.split(`
`), o = l.length - 1, a = i.length - 1; 1 <= o && 0 <= a && l[o] !== i[a]; ) a--;
        for (; 1 <= o && 0 <= a; o--, a--) if (l[o] !== i[a]) {
          if (o !== 1 || a !== 1) do
            if (o--, a--, 0 > a || l[o] !== i[a]) {
              var s = `
` + l[o].replace(" at new ", " at ");
              return e2.displayName && s.includes("<anonymous>") && (s = s.replace("<anonymous>", e2.displayName)), s;
            }
          while (1 <= o && 0 <= a);
          break;
        }
      }
    } finally {
      zl = false, Error.prepareStackTrace = n;
    }
    return (e2 = e2 ? e2.displayName || e2.name : "") ? Ln(e2) : "";
  }
  function wd(e2) {
    switch (e2.tag) {
      case 5:
        return Ln(e2.type);
      case 16:
        return Ln("Lazy");
      case 13:
        return Ln("Suspense");
      case 19:
        return Ln("SuspenseList");
      case 0:
      case 2:
      case 15:
        return e2 = Rl(e2.type, false), e2;
      case 11:
        return e2 = Rl(e2.type.render, false), e2;
      case 1:
        return e2 = Rl(e2.type, true), e2;
      default:
        return "";
    }
  }
  function si(e2) {
    if (e2 == null) return null;
    if (typeof e2 == "function") return e2.displayName || e2.name || null;
    if (typeof e2 == "string") return e2;
    switch (e2) {
      case Wt:
        return "Fragment";
      case Bt:
        return "Portal";
      case ii:
        return "Profiler";
      case ao:
        return "StrictMode";
      case oi:
        return "Suspense";
      case ai:
        return "SuspenseList";
    }
    if (typeof e2 == "object") switch (e2.$$typeof) {
      case Is:
        return (e2.displayName || "Context") + ".Consumer";
      case Rs:
        return (e2._context.displayName || "Context") + ".Provider";
      case so:
        var t = e2.render;
        return e2 = e2.displayName, e2 || (e2 = t.displayName || t.name || "", e2 = e2 !== "" ? "ForwardRef(" + e2 + ")" : "ForwardRef"), e2;
      case uo:
        return t = e2.displayName || null, t !== null ? t : si(e2.type) || "Memo";
      case st:
        t = e2._payload, e2 = e2._init;
        try {
          return si(e2(t));
        } catch (e3) {
        }
    }
    return null;
  }
  function xd(e2) {
    var t = e2.type;
    switch (e2.tag) {
      case 24:
        return "Cache";
      case 9:
        return (t.displayName || "Context") + ".Consumer";
      case 10:
        return (t._context.displayName || "Context") + ".Provider";
      case 18:
        return "DehydratedFragment";
      case 11:
        return e2 = t.render, e2 = e2.displayName || e2.name || "", t.displayName || (e2 !== "" ? "ForwardRef(" + e2 + ")" : "ForwardRef");
      case 7:
        return "Fragment";
      case 5:
        return t;
      case 4:
        return "Portal";
      case 3:
        return "Root";
      case 6:
        return "Text";
      case 16:
        return si(t);
      case 8:
        return t === ao ? "StrictMode" : "Mode";
      case 22:
        return "Offscreen";
      case 12:
        return "Profiler";
      case 21:
        return "Scope";
      case 13:
        return "Suspense";
      case 19:
        return "SuspenseList";
      case 25:
        return "TracingMarker";
      case 1:
      case 0:
      case 17:
      case 2:
      case 14:
      case 15:
        if (typeof t == "function") return t.displayName || t.name || null;
        if (typeof t == "string") return t;
    }
    return null;
  }
  function kt(e2) {
    switch (typeof e2) {
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return e2;
      case "object":
        return e2;
      default:
        return "";
    }
  }
  function js(e2) {
    var t = e2.type;
    return (e2 = e2.nodeName) && e2.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
  }
  function Sd(e2) {
    var t = js(e2) ? "checked" : "value", n = Object.getOwnPropertyDescriptor(e2.constructor.prototype, t), r = "" + e2[t];
    if (!e2.hasOwnProperty(t) && typeof n < "u" && typeof n.get == "function" && typeof n.set == "function") {
      var l = n.get, i = n.set;
      return Object.defineProperty(e2, t, { configurable: true, get: function() {
        return l.call(this);
      }, set: function(o) {
        r = "" + o, i.call(this, o);
      } }), Object.defineProperty(e2, t, { enumerable: n.enumerable }), { getValue: function() {
        return r;
      }, setValue: function(o) {
        r = "" + o;
      }, stopTracking: function() {
        e2._valueTracker = null, delete e2[t];
      } };
    }
  }
  function fr(e2) {
    e2._valueTracker || (e2._valueTracker = Sd(e2));
  }
  function Os(e2) {
    if (!e2) return false;
    var t = e2._valueTracker;
    if (!t) return true;
    var n = t.getValue(), r = "";
    return e2 && (r = js(e2) ? e2.checked ? "true" : "false" : e2.value), e2 = r, e2 !== n ? (t.setValue(e2), true) : false;
  }
  function Ur(e2) {
    if (e2 = e2 || (typeof document < "u" ? document : void 0), typeof e2 > "u") return null;
    try {
      return e2.activeElement || e2.body;
    } catch (e3) {
      return e2.body;
    }
  }
  function ui(e2, t) {
    var n = t.checked;
    return K({}, t, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: n != null ? n : e2._wrapperState.initialChecked });
  }
  function ia(e2, t) {
    var n = t.defaultValue == null ? "" : t.defaultValue, r = t.checked != null ? t.checked : t.defaultChecked;
    n = kt(t.value != null ? t.value : n), e2._wrapperState = { initialChecked: r, initialValue: n, controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null };
  }
  function Fs(e2, t) {
    t = t.checked, t != null && oo(e2, "checked", t, false);
  }
  function ci(e2, t) {
    Fs(e2, t);
    var n = kt(t.value), r = t.type;
    if (n != null) r === "number" ? (n === 0 && e2.value === "" || e2.value != n) && (e2.value = "" + n) : e2.value !== "" + n && (e2.value = "" + n);
    else if (r === "submit" || r === "reset") {
      e2.removeAttribute("value");
      return;
    }
    t.hasOwnProperty("value") ? di(e2, t.type, n) : t.hasOwnProperty("defaultValue") && di(e2, t.type, kt(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e2.defaultChecked = !!t.defaultChecked);
  }
  function oa(e2, t, n) {
    if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
      var r = t.type;
      if (!(r !== "submit" && r !== "reset" || t.value !== void 0 && t.value !== null)) return;
      t = "" + e2._wrapperState.initialValue, n || t === e2.value || (e2.value = t), e2.defaultValue = t;
    }
    n = e2.name, n !== "" && (e2.name = ""), e2.defaultChecked = !!e2._wrapperState.initialChecked, n !== "" && (e2.name = n);
  }
  function di(e2, t, n) {
    (t !== "number" || Ur(e2.ownerDocument) !== e2) && (n == null ? e2.defaultValue = "" + e2._wrapperState.initialValue : e2.defaultValue !== "" + n && (e2.defaultValue = "" + n));
  }
  var Nn = Array.isArray;
  function en(e2, t, n, r) {
    if (e2 = e2.options, t) {
      t = {};
      for (var l = 0; l < n.length; l++) t["$" + n[l]] = true;
      for (n = 0; n < e2.length; n++) l = t.hasOwnProperty("$" + e2[n].value), e2[n].selected !== l && (e2[n].selected = l), l && r && (e2[n].defaultSelected = true);
    } else {
      for (n = "" + kt(n), t = null, l = 0; l < e2.length; l++) {
        if (e2[l].value === n) {
          e2[l].selected = true, r && (e2[l].defaultSelected = true);
          return;
        }
        t !== null || e2[l].disabled || (t = e2[l]);
      }
      t !== null && (t.selected = true);
    }
  }
  function fi(e2, t) {
    if (t.dangerouslySetInnerHTML != null) throw Error(x(91));
    return K({}, t, { value: void 0, defaultValue: void 0, children: "" + e2._wrapperState.initialValue });
  }
  function aa(e2, t) {
    var n = t.value;
    if (n == null) {
      if (n = t.children, t = t.defaultValue, n != null) {
        if (t != null) throw Error(x(92));
        if (Nn(n)) {
          if (1 < n.length) throw Error(x(93));
          n = n[0];
        }
        t = n;
      }
      t == null && (t = ""), n = t;
    }
    e2._wrapperState = { initialValue: kt(n) };
  }
  function Ds(e2, t) {
    var n = kt(t.value), r = kt(t.defaultValue);
    n != null && (n = "" + n, n !== e2.value && (e2.value = n), t.defaultValue == null && e2.defaultValue !== n && (e2.defaultValue = n)), r != null && (e2.defaultValue = "" + r);
  }
  function sa(e2) {
    var t = e2.textContent;
    t === e2._wrapperState.initialValue && t !== "" && t !== null && (e2.value = t);
  }
  function Vs(e2) {
    switch (e2) {
      case "svg":
        return "http://www.w3.org/2000/svg";
      case "math":
        return "http://www.w3.org/1998/Math/MathML";
      default:
        return "http://www.w3.org/1999/xhtml";
    }
  }
  function pi(e2, t) {
    return e2 == null || e2 === "http://www.w3.org/1999/xhtml" ? Vs(t) : e2 === "http://www.w3.org/2000/svg" && t === "foreignObject" ? "http://www.w3.org/1999/xhtml" : e2;
  }
  var pr;
  var Hs = function(e2) {
    return typeof MSApp < "u" && MSApp.execUnsafeLocalFunction ? function(t, n, r, l) {
      MSApp.execUnsafeLocalFunction(function() {
        return e2(t, n, r, l);
      });
    } : e2;
  }(function(e2, t) {
    if (e2.namespaceURI !== "http://www.w3.org/2000/svg" || "innerHTML" in e2) e2.innerHTML = t;
    else {
      for (pr = pr || document.createElement("div"), pr.innerHTML = "<svg>" + t.valueOf().toString() + "</svg>", t = pr.firstChild; e2.firstChild; ) e2.removeChild(e2.firstChild);
      for (; t.firstChild; ) e2.appendChild(t.firstChild);
    }
  });
  function Bn(e2, t) {
    if (t) {
      var n = e2.firstChild;
      if (n && n === e2.lastChild && n.nodeType === 3) {
        n.nodeValue = t;
        return;
      }
    }
    e2.textContent = t;
  }
  var zn = { animationIterationCount: true, aspectRatio: true, borderImageOutset: true, borderImageSlice: true, borderImageWidth: true, boxFlex: true, boxFlexGroup: true, boxOrdinalGroup: true, columnCount: true, columns: true, flex: true, flexGrow: true, flexPositive: true, flexShrink: true, flexNegative: true, flexOrder: true, gridArea: true, gridRow: true, gridRowEnd: true, gridRowSpan: true, gridRowStart: true, gridColumn: true, gridColumnEnd: true, gridColumnSpan: true, gridColumnStart: true, fontWeight: true, lineClamp: true, lineHeight: true, opacity: true, order: true, orphans: true, tabSize: true, widows: true, zIndex: true, zoom: true, fillOpacity: true, floodOpacity: true, stopOpacity: true, strokeDasharray: true, strokeDashoffset: true, strokeMiterlimit: true, strokeOpacity: true, strokeWidth: true };
  var kd = ["Webkit", "ms", "Moz", "O"];
  Object.keys(zn).forEach(function(e2) {
    kd.forEach(function(t) {
      t = t + e2.charAt(0).toUpperCase() + e2.substring(1), zn[t] = zn[e2];
    });
  });
  function Us(e2, t, n) {
    return t == null || typeof t == "boolean" || t === "" ? "" : n || typeof t != "number" || t === 0 || zn.hasOwnProperty(e2) && zn[e2] ? ("" + t).trim() : t + "px";
  }
  function Bs(e2, t) {
    e2 = e2.style;
    for (var n in t) if (t.hasOwnProperty(n)) {
      var r = n.indexOf("--") === 0, l = Us(n, t[n], r);
      n === "float" && (n = "cssFloat"), r ? e2.setProperty(n, l) : e2[n] = l;
    }
  }
  var Md = K({ menuitem: true }, { area: true, base: true, br: true, col: true, embed: true, hr: true, img: true, input: true, keygen: true, link: true, meta: true, param: true, source: true, track: true, wbr: true });
  function hi(e2, t) {
    if (t) {
      if (Md[e2] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(x(137, e2));
      if (t.dangerouslySetInnerHTML != null) {
        if (t.children != null) throw Error(x(60));
        if (typeof t.dangerouslySetInnerHTML != "object" || !("__html" in t.dangerouslySetInnerHTML)) throw Error(x(61));
      }
      if (t.style != null && typeof t.style != "object") throw Error(x(62));
    }
  }
  function mi(e2, t) {
    if (e2.indexOf("-") === -1) return typeof t.is == "string";
    switch (e2) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return false;
      default:
        return true;
    }
  }
  var gi = null;
  function co(e2) {
    return e2 = e2.target || e2.srcElement || window, e2.correspondingUseElement && (e2 = e2.correspondingUseElement), e2.nodeType === 3 ? e2.parentNode : e2;
  }
  var yi = null;
  var tn = null;
  var nn = null;
  function ua(e2) {
    if (e2 = ar(e2)) {
      if (typeof yi != "function") throw Error(x(280));
      var t = e2.stateNode;
      t && (t = gl(t), yi(e2.stateNode, e2.type, t));
    }
  }
  function Ws(e2) {
    tn ? nn ? nn.push(e2) : nn = [e2] : tn = e2;
  }
  function $s() {
    if (tn) {
      var e2 = tn, t = nn;
      if (nn = tn = null, ua(e2), t) for (e2 = 0; e2 < t.length; e2++) ua(t[e2]);
    }
  }
  function Qs(e2, t) {
    return e2(t);
  }
  function Ks() {
  }
  var Il = false;
  function Gs(e2, t, n) {
    if (Il) return e2(t, n);
    Il = true;
    try {
      return Qs(e2, t, n);
    } finally {
      Il = false, (tn !== null || nn !== null) && (Ks(), $s());
    }
  }
  function Wn(e2, t) {
    var n = e2.stateNode;
    if (n === null) return null;
    var r = gl(n);
    if (r === null) return null;
    n = r[t];
    e: switch (t) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (r = !r.disabled) || (e2 = e2.type, r = !(e2 === "button" || e2 === "input" || e2 === "select" || e2 === "textarea")), e2 = !r;
        break e;
      default:
        e2 = false;
    }
    if (e2) return null;
    if (n && typeof n != "function") throw Error(x(231, t, typeof n));
    return n;
  }
  var vi = false;
  if (be) try {
    xn = {};
    Object.defineProperty(xn, "passive", { get: function() {
      vi = true;
    } }), window.addEventListener("test", xn, xn), window.removeEventListener("test", xn, xn);
  } catch (e2) {
    vi = false;
  }
  var xn;
  function Ed(e2, t, n, r, l, i, o, a, s) {
    var u = Array.prototype.slice.call(arguments, 3);
    try {
      t.apply(n, u);
    } catch (h) {
      this.onError(h);
    }
  }
  var Rn = false;
  var Br = null;
  var Wr = false;
  var wi = null;
  var Cd = { onError: function(e2) {
    Rn = true, Br = e2;
  } };
  function _d(e2, t, n, r, l, i, o, a, s) {
    Rn = false, Br = null, Ed.apply(Cd, arguments);
  }
  function Ld(e2, t, n, r, l, i, o, a, s) {
    if (_d.apply(this, arguments), Rn) {
      if (Rn) {
        var u = Br;
        Rn = false, Br = null;
      } else throw Error(x(198));
      Wr || (Wr = true, wi = u);
    }
  }
  function Ht(e2) {
    var t = e2, n = e2;
    if (e2.alternate) for (; t.return; ) t = t.return;
    else {
      e2 = t;
      do
        t = e2, t.flags & 4098 && (n = t.return), e2 = t.return;
      while (e2);
    }
    return t.tag === 3 ? n : null;
  }
  function Xs(e2) {
    if (e2.tag === 13) {
      var t = e2.memoizedState;
      if (t === null && (e2 = e2.alternate, e2 !== null && (t = e2.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function ca(e2) {
    if (Ht(e2) !== e2) throw Error(x(188));
  }
  function Nd(e2) {
    var t = e2.alternate;
    if (!t) {
      if (t = Ht(e2), t === null) throw Error(x(188));
      return t !== e2 ? null : e2;
    }
    for (var n = e2, r = t; ; ) {
      var l = n.return;
      if (l === null) break;
      var i = l.alternate;
      if (i === null) {
        if (r = l.return, r !== null) {
          n = r;
          continue;
        }
        break;
      }
      if (l.child === i.child) {
        for (i = l.child; i; ) {
          if (i === n) return ca(l), e2;
          if (i === r) return ca(l), t;
          i = i.sibling;
        }
        throw Error(x(188));
      }
      if (n.return !== r.return) n = l, r = i;
      else {
        for (var o = false, a = l.child; a; ) {
          if (a === n) {
            o = true, n = l, r = i;
            break;
          }
          if (a === r) {
            o = true, r = l, n = i;
            break;
          }
          a = a.sibling;
        }
        if (!o) {
          for (a = i.child; a; ) {
            if (a === n) {
              o = true, n = i, r = l;
              break;
            }
            if (a === r) {
              o = true, r = i, n = l;
              break;
            }
            a = a.sibling;
          }
          if (!o) throw Error(x(189));
        }
      }
      if (n.alternate !== r) throw Error(x(190));
    }
    if (n.tag !== 3) throw Error(x(188));
    return n.stateNode.current === n ? e2 : t;
  }
  function Ys(e2) {
    return e2 = Nd(e2), e2 !== null ? qs(e2) : null;
  }
  function qs(e2) {
    if (e2.tag === 5 || e2.tag === 6) return e2;
    for (e2 = e2.child; e2 !== null; ) {
      var t = qs(e2);
      if (t !== null) return t;
      e2 = e2.sibling;
    }
    return null;
  }
  var Zs = Me.unstable_scheduleCallback;
  var da = Me.unstable_cancelCallback;
  var Td = Me.unstable_shouldYield;
  var Pd = Me.unstable_requestPaint;
  var X = Me.unstable_now;
  var zd = Me.unstable_getCurrentPriorityLevel;
  var fo = Me.unstable_ImmediatePriority;
  var Js = Me.unstable_UserBlockingPriority;
  var $r = Me.unstable_NormalPriority;
  var Rd = Me.unstable_LowPriority;
  var bs = Me.unstable_IdlePriority;
  var fl = null;
  var We = null;
  function Id(e2) {
    if (We && typeof We.onCommitFiberRoot == "function") try {
      We.onCommitFiberRoot(fl, e2, void 0, (e2.current.flags & 128) === 128);
    } catch (e3) {
    }
  }
  var Fe = Math.clz32 ? Math.clz32 : Od;
  var Ad = Math.log;
  var jd = Math.LN2;
  function Od(e2) {
    return e2 >>>= 0, e2 === 0 ? 32 : 31 - (Ad(e2) / jd | 0) | 0;
  }
  var hr = 64;
  var mr = 4194304;
  function Tn(e2) {
    switch (e2 & -e2) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return e2 & 4194240;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return e2 & 130023424;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 1073741824;
      default:
        return e2;
    }
  }
  function Qr(e2, t) {
    var n = e2.pendingLanes;
    if (n === 0) return 0;
    var r = 0, l = e2.suspendedLanes, i = e2.pingedLanes, o = n & 268435455;
    if (o !== 0) {
      var a = o & ~l;
      a !== 0 ? r = Tn(a) : (i &= o, i !== 0 && (r = Tn(i)));
    } else o = n & ~l, o !== 0 ? r = Tn(o) : i !== 0 && (r = Tn(i));
    if (r === 0) return 0;
    if (t !== 0 && t !== r && !(t & l) && (l = r & -r, i = t & -t, l >= i || l === 16 && (i & 4194240) !== 0)) return t;
    if (r & 4 && (r |= n & 16), t = e2.entangledLanes, t !== 0) for (e2 = e2.entanglements, t &= r; 0 < t; ) n = 31 - Fe(t), l = 1 << n, r |= e2[n], t &= ~l;
    return r;
  }
  function Fd(e2, t) {
    switch (e2) {
      case 1:
      case 2:
      case 4:
        return t + 250;
      case 8:
      case 16:
      case 32:
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return -1;
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function Dd(e2, t) {
    for (var n = e2.suspendedLanes, r = e2.pingedLanes, l = e2.expirationTimes, i = e2.pendingLanes; 0 < i; ) {
      var o = 31 - Fe(i), a = 1 << o, s = l[o];
      s === -1 ? (!(a & n) || a & r) && (l[o] = Fd(a, t)) : s <= t && (e2.expiredLanes |= a), i &= ~a;
    }
  }
  function xi(e2) {
    return e2 = e2.pendingLanes & -1073741825, e2 !== 0 ? e2 : e2 & 1073741824 ? 1073741824 : 0;
  }
  function eu() {
    var e2 = hr;
    return hr <<= 1, !(hr & 4194240) && (hr = 64), e2;
  }
  function Al(e2) {
    for (var t = [], n = 0; 31 > n; n++) t.push(e2);
    return t;
  }
  function ir(e2, t, n) {
    e2.pendingLanes |= t, t !== 536870912 && (e2.suspendedLanes = 0, e2.pingedLanes = 0), e2 = e2.eventTimes, t = 31 - Fe(t), e2[t] = n;
  }
  function Vd(e2, t) {
    var n = e2.pendingLanes & ~t;
    e2.pendingLanes = t, e2.suspendedLanes = 0, e2.pingedLanes = 0, e2.expiredLanes &= t, e2.mutableReadLanes &= t, e2.entangledLanes &= t, t = e2.entanglements;
    var r = e2.eventTimes;
    for (e2 = e2.expirationTimes; 0 < n; ) {
      var l = 31 - Fe(n), i = 1 << l;
      t[l] = 0, r[l] = -1, e2[l] = -1, n &= ~i;
    }
  }
  function po(e2, t) {
    var n = e2.entangledLanes |= t;
    for (e2 = e2.entanglements; n; ) {
      var r = 31 - Fe(n), l = 1 << r;
      l & t | e2[r] & t && (e2[r] |= t), n &= ~l;
    }
  }
  var F = 0;
  function tu(e2) {
    return e2 &= -e2, 1 < e2 ? 4 < e2 ? e2 & 268435455 ? 16 : 536870912 : 4 : 1;
  }
  var nu;
  var ho;
  var ru;
  var lu;
  var iu;
  var Si = false;
  var gr = [];
  var ht = null;
  var mt = null;
  var gt = null;
  var $n = /* @__PURE__ */ new Map();
  var Qn = /* @__PURE__ */ new Map();
  var ct = [];
  var Hd = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
  function fa(e2, t) {
    switch (e2) {
      case "focusin":
      case "focusout":
        ht = null;
        break;
      case "dragenter":
      case "dragleave":
        mt = null;
        break;
      case "mouseover":
      case "mouseout":
        gt = null;
        break;
      case "pointerover":
      case "pointerout":
        $n.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        Qn.delete(t.pointerId);
    }
  }
  function Sn(e2, t, n, r, l, i) {
    return e2 === null || e2.nativeEvent !== i ? (e2 = { blockedOn: t, domEventName: n, eventSystemFlags: r, nativeEvent: i, targetContainers: [l] }, t !== null && (t = ar(t), t !== null && ho(t)), e2) : (e2.eventSystemFlags |= r, t = e2.targetContainers, l !== null && t.indexOf(l) === -1 && t.push(l), e2);
  }
  function Ud(e2, t, n, r, l) {
    switch (t) {
      case "focusin":
        return ht = Sn(ht, e2, t, n, r, l), true;
      case "dragenter":
        return mt = Sn(mt, e2, t, n, r, l), true;
      case "mouseover":
        return gt = Sn(gt, e2, t, n, r, l), true;
      case "pointerover":
        var i = l.pointerId;
        return $n.set(i, Sn($n.get(i) || null, e2, t, n, r, l)), true;
      case "gotpointercapture":
        return i = l.pointerId, Qn.set(i, Sn(Qn.get(i) || null, e2, t, n, r, l)), true;
    }
    return false;
  }
  function ou(e2) {
    var t = Tt(e2.target);
    if (t !== null) {
      var n = Ht(t);
      if (n !== null) {
        if (t = n.tag, t === 13) {
          if (t = Xs(n), t !== null) {
            e2.blockedOn = t, iu(e2.priority, function() {
              ru(n);
            });
            return;
          }
        } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
          e2.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
          return;
        }
      }
    }
    e2.blockedOn = null;
  }
  function Pr(e2) {
    if (e2.blockedOn !== null) return false;
    for (var t = e2.targetContainers; 0 < t.length; ) {
      var n = ki(e2.domEventName, e2.eventSystemFlags, t[0], e2.nativeEvent);
      if (n === null) {
        n = e2.nativeEvent;
        var r = new n.constructor(n.type, n);
        gi = r, n.target.dispatchEvent(r), gi = null;
      } else return t = ar(n), t !== null && ho(t), e2.blockedOn = n, false;
      t.shift();
    }
    return true;
  }
  function pa(e2, t, n) {
    Pr(e2) && n.delete(t);
  }
  function Bd() {
    Si = false, ht !== null && Pr(ht) && (ht = null), mt !== null && Pr(mt) && (mt = null), gt !== null && Pr(gt) && (gt = null), $n.forEach(pa), Qn.forEach(pa);
  }
  function kn(e2, t) {
    e2.blockedOn === t && (e2.blockedOn = null, Si || (Si = true, Me.unstable_scheduleCallback(Me.unstable_NormalPriority, Bd)));
  }
  function Kn(e2) {
    function t(l) {
      return kn(l, e2);
    }
    if (0 < gr.length) {
      kn(gr[0], e2);
      for (var n = 1; n < gr.length; n++) {
        var r = gr[n];
        r.blockedOn === e2 && (r.blockedOn = null);
      }
    }
    for (ht !== null && kn(ht, e2), mt !== null && kn(mt, e2), gt !== null && kn(gt, e2), $n.forEach(t), Qn.forEach(t), n = 0; n < ct.length; n++) r = ct[n], r.blockedOn === e2 && (r.blockedOn = null);
    for (; 0 < ct.length && (n = ct[0], n.blockedOn === null); ) ou(n), n.blockedOn === null && ct.shift();
  }
  var rn = rt.ReactCurrentBatchConfig;
  var Kr = true;
  function Wd(e2, t, n, r) {
    var l = F, i = rn.transition;
    rn.transition = null;
    try {
      F = 1, mo(e2, t, n, r);
    } finally {
      F = l, rn.transition = i;
    }
  }
  function $d(e2, t, n, r) {
    var l = F, i = rn.transition;
    rn.transition = null;
    try {
      F = 4, mo(e2, t, n, r);
    } finally {
      F = l, rn.transition = i;
    }
  }
  function mo(e2, t, n, r) {
    if (Kr) {
      var l = ki(e2, t, n, r);
      if (l === null) $l(e2, t, r, Gr, n), fa(e2, r);
      else if (Ud(l, e2, t, n, r)) r.stopPropagation();
      else if (fa(e2, r), t & 4 && -1 < Hd.indexOf(e2)) {
        for (; l !== null; ) {
          var i = ar(l);
          if (i !== null && nu(i), i = ki(e2, t, n, r), i === null && $l(e2, t, r, Gr, n), i === l) break;
          l = i;
        }
        l !== null && r.stopPropagation();
      } else $l(e2, t, r, null, n);
    }
  }
  var Gr = null;
  function ki(e2, t, n, r) {
    if (Gr = null, e2 = co(r), e2 = Tt(e2), e2 !== null) if (t = Ht(e2), t === null) e2 = null;
    else if (n = t.tag, n === 13) {
      if (e2 = Xs(t), e2 !== null) return e2;
      e2 = null;
    } else if (n === 3) {
      if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
      e2 = null;
    } else t !== e2 && (e2 = null);
    return Gr = e2, null;
  }
  function au(e2) {
    switch (e2) {
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "resize":
      case "seeked":
      case "submit":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 1;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "scroll":
      case "toggle":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 4;
      case "message":
        switch (zd()) {
          case fo:
            return 1;
          case Js:
            return 4;
          case $r:
          case Rd:
            return 16;
          case bs:
            return 536870912;
          default:
            return 16;
        }
      default:
        return 16;
    }
  }
  var ft = null;
  var go = null;
  var zr = null;
  function su() {
    if (zr) return zr;
    var e2, t = go, n = t.length, r, l = "value" in ft ? ft.value : ft.textContent, i = l.length;
    for (e2 = 0; e2 < n && t[e2] === l[e2]; e2++) ;
    var o = n - e2;
    for (r = 1; r <= o && t[n - r] === l[i - r]; r++) ;
    return zr = l.slice(e2, 1 < r ? 1 - r : void 0);
  }
  function Rr(e2) {
    var t = e2.keyCode;
    return "charCode" in e2 ? (e2 = e2.charCode, e2 === 0 && t === 13 && (e2 = 13)) : e2 = t, e2 === 10 && (e2 = 13), 32 <= e2 || e2 === 13 ? e2 : 0;
  }
  function yr() {
    return true;
  }
  function ha() {
    return false;
  }
  function Ce(e2) {
    function t(n, r, l, i, o) {
      this._reactName = n, this._targetInst = l, this.type = r, this.nativeEvent = i, this.target = o, this.currentTarget = null;
      for (var a in e2) e2.hasOwnProperty(a) && (n = e2[a], this[a] = n ? n(i) : i[a]);
      return this.isDefaultPrevented = (i.defaultPrevented != null ? i.defaultPrevented : i.returnValue === false) ? yr : ha, this.isPropagationStopped = ha, this;
    }
    return K(t.prototype, { preventDefault: function() {
      this.defaultPrevented = true;
      var n = this.nativeEvent;
      n && (n.preventDefault ? n.preventDefault() : typeof n.returnValue != "unknown" && (n.returnValue = false), this.isDefaultPrevented = yr);
    }, stopPropagation: function() {
      var n = this.nativeEvent;
      n && (n.stopPropagation ? n.stopPropagation() : typeof n.cancelBubble != "unknown" && (n.cancelBubble = true), this.isPropagationStopped = yr);
    }, persist: function() {
    }, isPersistent: yr }), t;
  }
  var yn = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(e2) {
    return e2.timeStamp || Date.now();
  }, defaultPrevented: 0, isTrusted: 0 };
  var yo = Ce(yn);
  var or = K({}, yn, { view: 0, detail: 0 });
  var Qd = Ce(or);
  var jl;
  var Ol;
  var Mn;
  var pl = K({}, or, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: vo, button: 0, buttons: 0, relatedTarget: function(e2) {
    return e2.relatedTarget === void 0 ? e2.fromElement === e2.srcElement ? e2.toElement : e2.fromElement : e2.relatedTarget;
  }, movementX: function(e2) {
    return "movementX" in e2 ? e2.movementX : (e2 !== Mn && (Mn && e2.type === "mousemove" ? (jl = e2.screenX - Mn.screenX, Ol = e2.screenY - Mn.screenY) : Ol = jl = 0, Mn = e2), jl);
  }, movementY: function(e2) {
    return "movementY" in e2 ? e2.movementY : Ol;
  } });
  var ma = Ce(pl);
  var Kd = K({}, pl, { dataTransfer: 0 });
  var Gd = Ce(Kd);
  var Xd = K({}, or, { relatedTarget: 0 });
  var Fl = Ce(Xd);
  var Yd = K({}, yn, { animationName: 0, elapsedTime: 0, pseudoElement: 0 });
  var qd = Ce(Yd);
  var Zd = K({}, yn, { clipboardData: function(e2) {
    return "clipboardData" in e2 ? e2.clipboardData : window.clipboardData;
  } });
  var Jd = Ce(Zd);
  var bd = K({}, yn, { data: 0 });
  var ga = Ce(bd);
  var ef = { Esc: "Escape", Spacebar: " ", Left: "ArrowLeft", Up: "ArrowUp", Right: "ArrowRight", Down: "ArrowDown", Del: "Delete", Win: "OS", Menu: "ContextMenu", Apps: "ContextMenu", Scroll: "ScrollLock", MozPrintableKey: "Unidentified" };
  var tf = { 8: "Backspace", 9: "Tab", 12: "Clear", 13: "Enter", 16: "Shift", 17: "Control", 18: "Alt", 19: "Pause", 20: "CapsLock", 27: "Escape", 32: " ", 33: "PageUp", 34: "PageDown", 35: "End", 36: "Home", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown", 45: "Insert", 46: "Delete", 112: "F1", 113: "F2", 114: "F3", 115: "F4", 116: "F5", 117: "F6", 118: "F7", 119: "F8", 120: "F9", 121: "F10", 122: "F11", 123: "F12", 144: "NumLock", 145: "ScrollLock", 224: "Meta" };
  var nf = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
  function rf(e2) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(e2) : (e2 = nf[e2]) ? !!t[e2] : false;
  }
  function vo() {
    return rf;
  }
  var lf = K({}, or, { key: function(e2) {
    if (e2.key) {
      var t = ef[e2.key] || e2.key;
      if (t !== "Unidentified") return t;
    }
    return e2.type === "keypress" ? (e2 = Rr(e2), e2 === 13 ? "Enter" : String.fromCharCode(e2)) : e2.type === "keydown" || e2.type === "keyup" ? tf[e2.keyCode] || "Unidentified" : "";
  }, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: vo, charCode: function(e2) {
    return e2.type === "keypress" ? Rr(e2) : 0;
  }, keyCode: function(e2) {
    return e2.type === "keydown" || e2.type === "keyup" ? e2.keyCode : 0;
  }, which: function(e2) {
    return e2.type === "keypress" ? Rr(e2) : e2.type === "keydown" || e2.type === "keyup" ? e2.keyCode : 0;
  } });
  var of = Ce(lf);
  var af = K({}, pl, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 });
  var ya = Ce(af);
  var sf = K({}, or, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: vo });
  var uf = Ce(sf);
  var cf = K({}, yn, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 });
  var df = Ce(cf);
  var ff = K({}, pl, { deltaX: function(e2) {
    return "deltaX" in e2 ? e2.deltaX : "wheelDeltaX" in e2 ? -e2.wheelDeltaX : 0;
  }, deltaY: function(e2) {
    return "deltaY" in e2 ? e2.deltaY : "wheelDeltaY" in e2 ? -e2.wheelDeltaY : "wheelDelta" in e2 ? -e2.wheelDelta : 0;
  }, deltaZ: 0, deltaMode: 0 });
  var pf = Ce(ff);
  var hf = [9, 13, 27, 32];
  var wo = be && "CompositionEvent" in window;
  var In = null;
  be && "documentMode" in document && (In = document.documentMode);
  var mf = be && "TextEvent" in window && !In;
  var uu = be && (!wo || In && 8 < In && 11 >= In);
  var va = " ";
  var wa = false;
  function cu(e2, t) {
    switch (e2) {
      case "keyup":
        return hf.indexOf(t.keyCode) !== -1;
      case "keydown":
        return t.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return true;
      default:
        return false;
    }
  }
  function du(e2) {
    return e2 = e2.detail, typeof e2 == "object" && "data" in e2 ? e2.data : null;
  }
  var $t = false;
  function gf(e2, t) {
    switch (e2) {
      case "compositionend":
        return du(t);
      case "keypress":
        return t.which !== 32 ? null : (wa = true, va);
      case "textInput":
        return e2 = t.data, e2 === va && wa ? null : e2;
      default:
        return null;
    }
  }
  function yf(e2, t) {
    if ($t) return e2 === "compositionend" || !wo && cu(e2, t) ? (e2 = su(), zr = go = ft = null, $t = false, e2) : null;
    switch (e2) {
      case "paste":
        return null;
      case "keypress":
        if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
          if (t.char && 1 < t.char.length) return t.char;
          if (t.which) return String.fromCharCode(t.which);
        }
        return null;
      case "compositionend":
        return uu && t.locale !== "ko" ? null : t.data;
      default:
        return null;
    }
  }
  var vf = { color: true, date: true, datetime: true, "datetime-local": true, email: true, month: true, number: true, password: true, range: true, search: true, tel: true, text: true, time: true, url: true, week: true };
  function xa(e2) {
    var t = e2 && e2.nodeName && e2.nodeName.toLowerCase();
    return t === "input" ? !!vf[e2.type] : t === "textarea";
  }
  function fu(e2, t, n, r) {
    Ws(r), t = Xr(t, "onChange"), 0 < t.length && (n = new yo("onChange", "change", null, n, r), e2.push({ event: n, listeners: t }));
  }
  var An = null;
  var Gn = null;
  function wf(e2) {
    Mu(e2, 0);
  }
  function hl(e2) {
    var t = Gt(e2);
    if (Os(t)) return e2;
  }
  function xf(e2, t) {
    if (e2 === "change") return t;
  }
  var pu = false;
  if (be) {
    if (be) {
      Vl = "oninput" in document;
      if (!Vl) {
        Sa = document.createElement("div");
        Sa.setAttribute("oninput", "return;"), Vl = typeof Sa.oninput == "function";
      }
      Dl = Vl;
    } else Dl = false;
    pu = Dl && (!document.documentMode || 9 < document.documentMode);
  }
  var Dl;
  var Vl;
  var Sa;
  function ka() {
    An && (An.detachEvent("onpropertychange", hu), Gn = An = null);
  }
  function hu(e2) {
    if (e2.propertyName === "value" && hl(Gn)) {
      var t = [];
      fu(t, Gn, e2, co(e2)), Gs(wf, t);
    }
  }
  function Sf(e2, t, n) {
    e2 === "focusin" ? (ka(), An = t, Gn = n, An.attachEvent("onpropertychange", hu)) : e2 === "focusout" && ka();
  }
  function kf(e2) {
    if (e2 === "selectionchange" || e2 === "keyup" || e2 === "keydown") return hl(Gn);
  }
  function Mf(e2, t) {
    if (e2 === "click") return hl(t);
  }
  function Ef(e2, t) {
    if (e2 === "input" || e2 === "change") return hl(t);
  }
  function Cf(e2, t) {
    return e2 === t && (e2 !== 0 || 1 / e2 === 1 / t) || e2 !== e2 && t !== t;
  }
  var Ve = typeof Object.is == "function" ? Object.is : Cf;
  function Xn(e2, t) {
    if (Ve(e2, t)) return true;
    if (typeof e2 != "object" || e2 === null || typeof t != "object" || t === null) return false;
    var n = Object.keys(e2), r = Object.keys(t);
    if (n.length !== r.length) return false;
    for (r = 0; r < n.length; r++) {
      var l = n[r];
      if (!li.call(t, l) || !Ve(e2[l], t[l])) return false;
    }
    return true;
  }
  function Ma(e2) {
    for (; e2 && e2.firstChild; ) e2 = e2.firstChild;
    return e2;
  }
  function Ea(e2, t) {
    var n = Ma(e2);
    e2 = 0;
    for (var r; n; ) {
      if (n.nodeType === 3) {
        if (r = e2 + n.textContent.length, e2 <= t && r >= t) return { node: n, offset: t - e2 };
        e2 = r;
      }
      e: {
        for (; n; ) {
          if (n.nextSibling) {
            n = n.nextSibling;
            break e;
          }
          n = n.parentNode;
        }
        n = void 0;
      }
      n = Ma(n);
    }
  }
  function mu(e2, t) {
    return e2 && t ? e2 === t ? true : e2 && e2.nodeType === 3 ? false : t && t.nodeType === 3 ? mu(e2, t.parentNode) : "contains" in e2 ? e2.contains(t) : e2.compareDocumentPosition ? !!(e2.compareDocumentPosition(t) & 16) : false : false;
  }
  function gu() {
    for (var e2 = window, t = Ur(); t instanceof e2.HTMLIFrameElement; ) {
      try {
        var n = typeof t.contentWindow.location.href == "string";
      } catch (e3) {
        n = false;
      }
      if (n) e2 = t.contentWindow;
      else break;
      t = Ur(e2.document);
    }
    return t;
  }
  function xo(e2) {
    var t = e2 && e2.nodeName && e2.nodeName.toLowerCase();
    return t && (t === "input" && (e2.type === "text" || e2.type === "search" || e2.type === "tel" || e2.type === "url" || e2.type === "password") || t === "textarea" || e2.contentEditable === "true");
  }
  function _f(e2) {
    var t = gu(), n = e2.focusedElem, r = e2.selectionRange;
    if (t !== n && n && n.ownerDocument && mu(n.ownerDocument.documentElement, n)) {
      if (r !== null && xo(n)) {
        if (t = r.start, e2 = r.end, e2 === void 0 && (e2 = t), "selectionStart" in n) n.selectionStart = t, n.selectionEnd = Math.min(e2, n.value.length);
        else if (e2 = (t = n.ownerDocument || document) && t.defaultView || window, e2.getSelection) {
          e2 = e2.getSelection();
          var l = n.textContent.length, i = Math.min(r.start, l);
          r = r.end === void 0 ? i : Math.min(r.end, l), !e2.extend && i > r && (l = r, r = i, i = l), l = Ea(n, i);
          var o = Ea(n, r);
          l && o && (e2.rangeCount !== 1 || e2.anchorNode !== l.node || e2.anchorOffset !== l.offset || e2.focusNode !== o.node || e2.focusOffset !== o.offset) && (t = t.createRange(), t.setStart(l.node, l.offset), e2.removeAllRanges(), i > r ? (e2.addRange(t), e2.extend(o.node, o.offset)) : (t.setEnd(o.node, o.offset), e2.addRange(t)));
        }
      }
      for (t = [], e2 = n; e2 = e2.parentNode; ) e2.nodeType === 1 && t.push({ element: e2, left: e2.scrollLeft, top: e2.scrollTop });
      for (typeof n.focus == "function" && n.focus(), n = 0; n < t.length; n++) e2 = t[n], e2.element.scrollLeft = e2.left, e2.element.scrollTop = e2.top;
    }
  }
  var Lf = be && "documentMode" in document && 11 >= document.documentMode;
  var Qt = null;
  var Mi = null;
  var jn = null;
  var Ei = false;
  function Ca(e2, t, n) {
    var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
    Ei || Qt == null || Qt !== Ur(r) || (r = Qt, "selectionStart" in r && xo(r) ? r = { start: r.selectionStart, end: r.selectionEnd } : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = { anchorNode: r.anchorNode, anchorOffset: r.anchorOffset, focusNode: r.focusNode, focusOffset: r.focusOffset }), jn && Xn(jn, r) || (jn = r, r = Xr(Mi, "onSelect"), 0 < r.length && (t = new yo("onSelect", "select", null, t, n), e2.push({ event: t, listeners: r }), t.target = Qt)));
  }
  function vr(e2, t) {
    var n = {};
    return n[e2.toLowerCase()] = t.toLowerCase(), n["Webkit" + e2] = "webkit" + t, n["Moz" + e2] = "moz" + t, n;
  }
  var Kt = { animationend: vr("Animation", "AnimationEnd"), animationiteration: vr("Animation", "AnimationIteration"), animationstart: vr("Animation", "AnimationStart"), transitionend: vr("Transition", "TransitionEnd") };
  var Hl = {};
  var yu = {};
  be && (yu = document.createElement("div").style, "AnimationEvent" in window || (delete Kt.animationend.animation, delete Kt.animationiteration.animation, delete Kt.animationstart.animation), "TransitionEvent" in window || delete Kt.transitionend.transition);
  function ml(e2) {
    if (Hl[e2]) return Hl[e2];
    if (!Kt[e2]) return e2;
    var t = Kt[e2], n;
    for (n in t) if (t.hasOwnProperty(n) && n in yu) return Hl[e2] = t[n];
    return e2;
  }
  var vu = ml("animationend");
  var wu = ml("animationiteration");
  var xu = ml("animationstart");
  var Su = ml("transitionend");
  var ku = /* @__PURE__ */ new Map();
  var _a = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  function Et(e2, t) {
    ku.set(e2, t), Vt(t, [e2]);
  }
  for (Ul = 0; Ul < _a.length; Ul++) {
    Bl = _a[Ul], Nf = Bl.toLowerCase(), Tf = Bl[0].toUpperCase() + Bl.slice(1);
    Et(Nf, "on" + Tf);
  }
  var Bl;
  var Nf;
  var Tf;
  var Ul;
  Et(vu, "onAnimationEnd");
  Et(wu, "onAnimationIteration");
  Et(xu, "onAnimationStart");
  Et("dblclick", "onDoubleClick");
  Et("focusin", "onFocus");
  Et("focusout", "onBlur");
  Et(Su, "onTransitionEnd");
  sn("onMouseEnter", ["mouseout", "mouseover"]);
  sn("onMouseLeave", ["mouseout", "mouseover"]);
  sn("onPointerEnter", ["pointerout", "pointerover"]);
  sn("onPointerLeave", ["pointerout", "pointerover"]);
  Vt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
  Vt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
  Vt("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]);
  Vt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
  Vt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
  Vt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var Pn = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ");
  var Pf = new Set("cancel close invalid load scroll toggle".split(" ").concat(Pn));
  function La(e2, t, n) {
    var r = e2.type || "unknown-event";
    e2.currentTarget = n, Ld(r, t, void 0, e2), e2.currentTarget = null;
  }
  function Mu(e2, t) {
    t = (t & 4) !== 0;
    for (var n = 0; n < e2.length; n++) {
      var r = e2[n], l = r.event;
      r = r.listeners;
      e: {
        var i = void 0;
        if (t) for (var o = r.length - 1; 0 <= o; o--) {
          var a = r[o], s = a.instance, u = a.currentTarget;
          if (a = a.listener, s !== i && l.isPropagationStopped()) break e;
          La(l, a, u), i = s;
        }
        else for (o = 0; o < r.length; o++) {
          if (a = r[o], s = a.instance, u = a.currentTarget, a = a.listener, s !== i && l.isPropagationStopped()) break e;
          La(l, a, u), i = s;
        }
      }
    }
    if (Wr) throw e2 = wi, Wr = false, wi = null, e2;
  }
  function H(e2, t) {
    var n = t[Ti];
    n === void 0 && (n = t[Ti] = /* @__PURE__ */ new Set());
    var r = e2 + "__bubble";
    n.has(r) || (Eu(t, e2, 2, false), n.add(r));
  }
  function Wl(e2, t, n) {
    var r = 0;
    t && (r |= 4), Eu(n, e2, r, t);
  }
  var wr = "_reactListening" + Math.random().toString(36).slice(2);
  function Yn(e2) {
    if (!e2[wr]) {
      e2[wr] = true, zs.forEach(function(n) {
        n !== "selectionchange" && (Pf.has(n) || Wl(n, false, e2), Wl(n, true, e2));
      });
      var t = e2.nodeType === 9 ? e2 : e2.ownerDocument;
      t === null || t[wr] || (t[wr] = true, Wl("selectionchange", false, t));
    }
  }
  function Eu(e2, t, n, r) {
    switch (au(t)) {
      case 1:
        var l = Wd;
        break;
      case 4:
        l = $d;
        break;
      default:
        l = mo;
    }
    n = l.bind(null, t, n, e2), l = void 0, !vi || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (l = true), r ? l !== void 0 ? e2.addEventListener(t, n, { capture: true, passive: l }) : e2.addEventListener(t, n, true) : l !== void 0 ? e2.addEventListener(t, n, { passive: l }) : e2.addEventListener(t, n, false);
  }
  function $l(e2, t, n, r, l) {
    var i = r;
    if (!(t & 1) && !(t & 2) && r !== null) e: for (; ; ) {
      if (r === null) return;
      var o = r.tag;
      if (o === 3 || o === 4) {
        var a = r.stateNode.containerInfo;
        if (a === l || a.nodeType === 8 && a.parentNode === l) break;
        if (o === 4) for (o = r.return; o !== null; ) {
          var s = o.tag;
          if ((s === 3 || s === 4) && (s = o.stateNode.containerInfo, s === l || s.nodeType === 8 && s.parentNode === l)) return;
          o = o.return;
        }
        for (; a !== null; ) {
          if (o = Tt(a), o === null) return;
          if (s = o.tag, s === 5 || s === 6) {
            r = i = o;
            continue e;
          }
          a = a.parentNode;
        }
      }
      r = r.return;
    }
    Gs(function() {
      var u = i, h = co(n), g = [];
      e: {
        var f = ku.get(e2);
        if (f !== void 0) {
          var v = yo, m = e2;
          switch (e2) {
            case "keypress":
              if (Rr(n) === 0) break e;
            case "keydown":
            case "keyup":
              v = of;
              break;
            case "focusin":
              m = "focus", v = Fl;
              break;
            case "focusout":
              m = "blur", v = Fl;
              break;
            case "beforeblur":
            case "afterblur":
              v = Fl;
              break;
            case "click":
              if (n.button === 2) break e;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              v = ma;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              v = Gd;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              v = uf;
              break;
            case vu:
            case wu:
            case xu:
              v = qd;
              break;
            case Su:
              v = df;
              break;
            case "scroll":
              v = Qd;
              break;
            case "wheel":
              v = pf;
              break;
            case "copy":
            case "cut":
            case "paste":
              v = Jd;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              v = ya;
          }
          var y = (t & 4) !== 0, M = !y && e2 === "scroll", d = y ? f !== null ? f + "Capture" : null : f;
          y = [];
          for (var c = u, p; c !== null; ) {
            p = c;
            var w = p.stateNode;
            if (p.tag === 5 && w !== null && (p = w, d !== null && (w = Wn(c, d), w != null && y.push(qn(c, w, p)))), M) break;
            c = c.return;
          }
          0 < y.length && (f = new v(f, m, null, n, h), g.push({ event: f, listeners: y }));
        }
      }
      if (!(t & 7)) {
        e: {
          if (f = e2 === "mouseover" || e2 === "pointerover", v = e2 === "mouseout" || e2 === "pointerout", f && n !== gi && (m = n.relatedTarget || n.fromElement) && (Tt(m) || m[et])) break e;
          if ((v || f) && (f = h.window === h ? h : (f = h.ownerDocument) ? f.defaultView || f.parentWindow : window, v ? (m = n.relatedTarget || n.toElement, v = u, m = m ? Tt(m) : null, m !== null && (M = Ht(m), m !== M || m.tag !== 5 && m.tag !== 6) && (m = null)) : (v = null, m = u), v !== m)) {
            if (y = ma, w = "onMouseLeave", d = "onMouseEnter", c = "mouse", (e2 === "pointerout" || e2 === "pointerover") && (y = ya, w = "onPointerLeave", d = "onPointerEnter", c = "pointer"), M = v == null ? f : Gt(v), p = m == null ? f : Gt(m), f = new y(w, c + "leave", v, n, h), f.target = M, f.relatedTarget = p, w = null, Tt(h) === u && (y = new y(d, c + "enter", m, n, h), y.target = p, y.relatedTarget = M, w = y), M = w, v && m) t: {
              for (y = v, d = m, c = 0, p = y; p; p = Ut(p)) c++;
              for (p = 0, w = d; w; w = Ut(w)) p++;
              for (; 0 < c - p; ) y = Ut(y), c--;
              for (; 0 < p - c; ) d = Ut(d), p--;
              for (; c--; ) {
                if (y === d || d !== null && y === d.alternate) break t;
                y = Ut(y), d = Ut(d);
              }
              y = null;
            }
            else y = null;
            v !== null && Na(g, f, v, y, false), m !== null && M !== null && Na(g, M, m, y, true);
          }
        }
        e: {
          if (f = u ? Gt(u) : window, v = f.nodeName && f.nodeName.toLowerCase(), v === "select" || v === "input" && f.type === "file") var C = xf;
          else if (xa(f)) if (pu) C = Ef;
          else {
            C = kf;
            var T = Sf;
          }
          else (v = f.nodeName) && v.toLowerCase() === "input" && (f.type === "checkbox" || f.type === "radio") && (C = Mf);
          if (C && (C = C(e2, u))) {
            fu(g, C, n, h);
            break e;
          }
          T && T(e2, f, u), e2 === "focusout" && (T = f._wrapperState) && T.controlled && f.type === "number" && di(f, "number", f.value);
        }
        switch (T = u ? Gt(u) : window, e2) {
          case "focusin":
            (xa(T) || T.contentEditable === "true") && (Qt = T, Mi = u, jn = null);
            break;
          case "focusout":
            jn = Mi = Qt = null;
            break;
          case "mousedown":
            Ei = true;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            Ei = false, Ca(g, n, h);
            break;
          case "selectionchange":
            if (Lf) break;
          case "keydown":
          case "keyup":
            Ca(g, n, h);
        }
        var E;
        if (wo) e: {
          switch (e2) {
            case "compositionstart":
              var z = "onCompositionStart";
              break e;
            case "compositionend":
              z = "onCompositionEnd";
              break e;
            case "compositionupdate":
              z = "onCompositionUpdate";
              break e;
          }
          z = void 0;
        }
        else $t ? cu(e2, n) && (z = "onCompositionEnd") : e2 === "keydown" && n.keyCode === 229 && (z = "onCompositionStart");
        z && (uu && n.locale !== "ko" && ($t || z !== "onCompositionStart" ? z === "onCompositionEnd" && $t && (E = su()) : (ft = h, go = "value" in ft ? ft.value : ft.textContent, $t = true)), T = Xr(u, z), 0 < T.length && (z = new ga(z, e2, null, n, h), g.push({ event: z, listeners: T }), E ? z.data = E : (E = du(n), E !== null && (z.data = E)))), (E = mf ? gf(e2, n) : yf(e2, n)) && (u = Xr(u, "onBeforeInput"), 0 < u.length && (h = new ga("onBeforeInput", "beforeinput", null, n, h), g.push({ event: h, listeners: u }), h.data = E));
      }
      Mu(g, t);
    });
  }
  function qn(e2, t, n) {
    return { instance: e2, listener: t, currentTarget: n };
  }
  function Xr(e2, t) {
    for (var n = t + "Capture", r = []; e2 !== null; ) {
      var l = e2, i = l.stateNode;
      l.tag === 5 && i !== null && (l = i, i = Wn(e2, n), i != null && r.unshift(qn(e2, i, l)), i = Wn(e2, t), i != null && r.push(qn(e2, i, l))), e2 = e2.return;
    }
    return r;
  }
  function Ut(e2) {
    if (e2 === null) return null;
    do
      e2 = e2.return;
    while (e2 && e2.tag !== 5);
    return e2 || null;
  }
  function Na(e2, t, n, r, l) {
    for (var i = t._reactName, o = []; n !== null && n !== r; ) {
      var a = n, s = a.alternate, u = a.stateNode;
      if (s !== null && s === r) break;
      a.tag === 5 && u !== null && (a = u, l ? (s = Wn(n, i), s != null && o.unshift(qn(n, s, a))) : l || (s = Wn(n, i), s != null && o.push(qn(n, s, a)))), n = n.return;
    }
    o.length !== 0 && e2.push({ event: t, listeners: o });
  }
  var zf = /\r\n?/g;
  var Rf = /\u0000|\uFFFD/g;
  function Ta(e2) {
    return (typeof e2 == "string" ? e2 : "" + e2).replace(zf, `
`).replace(Rf, "");
  }
  function xr(e2, t, n) {
    if (t = Ta(t), Ta(e2) !== t && n) throw Error(x(425));
  }
  function Yr() {
  }
  var Ci = null;
  var _i = null;
  function Li(e2, t) {
    return e2 === "textarea" || e2 === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
  }
  var Ni = typeof setTimeout == "function" ? setTimeout : void 0;
  var If = typeof clearTimeout == "function" ? clearTimeout : void 0;
  var Pa = typeof Promise == "function" ? Promise : void 0;
  var Af = typeof queueMicrotask == "function" ? queueMicrotask : typeof Pa < "u" ? function(e2) {
    return Pa.resolve(null).then(e2).catch(jf);
  } : Ni;
  function jf(e2) {
    setTimeout(function() {
      throw e2;
    });
  }
  function Ql(e2, t) {
    var n = t, r = 0;
    do {
      var l = n.nextSibling;
      if (e2.removeChild(n), l && l.nodeType === 8) if (n = l.data, n === "/$") {
        if (r === 0) {
          e2.removeChild(l), Kn(t);
          return;
        }
        r--;
      } else n !== "$" && n !== "$?" && n !== "$!" || r++;
      n = l;
    } while (n);
    Kn(t);
  }
  function yt(e2) {
    for (; e2 != null; e2 = e2.nextSibling) {
      var t = e2.nodeType;
      if (t === 1 || t === 3) break;
      if (t === 8) {
        if (t = e2.data, t === "$" || t === "$!" || t === "$?") break;
        if (t === "/$") return null;
      }
    }
    return e2;
  }
  function za(e2) {
    e2 = e2.previousSibling;
    for (var t = 0; e2; ) {
      if (e2.nodeType === 8) {
        var n = e2.data;
        if (n === "$" || n === "$!" || n === "$?") {
          if (t === 0) return e2;
          t--;
        } else n === "/$" && t++;
      }
      e2 = e2.previousSibling;
    }
    return null;
  }
  var vn = Math.random().toString(36).slice(2);
  var Be = "__reactFiber$" + vn;
  var Zn = "__reactProps$" + vn;
  var et = "__reactContainer$" + vn;
  var Ti = "__reactEvents$" + vn;
  var Of = "__reactListeners$" + vn;
  var Ff = "__reactHandles$" + vn;
  function Tt(e2) {
    var t = e2[Be];
    if (t) return t;
    for (var n = e2.parentNode; n; ) {
      if (t = n[et] || n[Be]) {
        if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e2 = za(e2); e2 !== null; ) {
          if (n = e2[Be]) return n;
          e2 = za(e2);
        }
        return t;
      }
      e2 = n, n = e2.parentNode;
    }
    return null;
  }
  function ar(e2) {
    return e2 = e2[Be] || e2[et], !e2 || e2.tag !== 5 && e2.tag !== 6 && e2.tag !== 13 && e2.tag !== 3 ? null : e2;
  }
  function Gt(e2) {
    if (e2.tag === 5 || e2.tag === 6) return e2.stateNode;
    throw Error(x(33));
  }
  function gl(e2) {
    return e2[Zn] || null;
  }
  var Pi = [];
  var Xt = -1;
  function Ct(e2) {
    return { current: e2 };
  }
  function U(e2) {
    0 > Xt || (e2.current = Pi[Xt], Pi[Xt] = null, Xt--);
  }
  function D(e2, t) {
    Xt++, Pi[Xt] = e2.current, e2.current = t;
  }
  var Mt = {};
  var oe = Ct(Mt);
  var he = Ct(false);
  var At = Mt;
  function un(e2, t) {
    var n = e2.type.contextTypes;
    if (!n) return Mt;
    var r = e2.stateNode;
    if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
    var l = {}, i;
    for (i in n) l[i] = t[i];
    return r && (e2 = e2.stateNode, e2.__reactInternalMemoizedUnmaskedChildContext = t, e2.__reactInternalMemoizedMaskedChildContext = l), l;
  }
  function me(e2) {
    return e2 = e2.childContextTypes, e2 != null;
  }
  function qr() {
    U(he), U(oe);
  }
  function Ra(e2, t, n) {
    if (oe.current !== Mt) throw Error(x(168));
    D(oe, t), D(he, n);
  }
  function Cu(e2, t, n) {
    var r = e2.stateNode;
    if (t = t.childContextTypes, typeof r.getChildContext != "function") return n;
    r = r.getChildContext();
    for (var l in r) if (!(l in t)) throw Error(x(108, xd(e2) || "Unknown", l));
    return K({}, n, r);
  }
  function Zr(e2) {
    return e2 = (e2 = e2.stateNode) && e2.__reactInternalMemoizedMergedChildContext || Mt, At = oe.current, D(oe, e2), D(he, he.current), true;
  }
  function Ia(e2, t, n) {
    var r = e2.stateNode;
    if (!r) throw Error(x(169));
    n ? (e2 = Cu(e2, t, At), r.__reactInternalMemoizedMergedChildContext = e2, U(he), U(oe), D(oe, e2)) : U(he), D(he, n);
  }
  var Ge = null;
  var yl = false;
  var Kl = false;
  function _u(e2) {
    Ge === null ? Ge = [e2] : Ge.push(e2);
  }
  function Df(e2) {
    yl = true, _u(e2);
  }
  function _t() {
    if (!Kl && Ge !== null) {
      Kl = true;
      var e2 = 0, t = F;
      try {
        var n = Ge;
        for (F = 1; e2 < n.length; e2++) {
          var r = n[e2];
          do
            r = r(true);
          while (r !== null);
        }
        Ge = null, yl = false;
      } catch (l) {
        throw Ge !== null && (Ge = Ge.slice(e2 + 1)), Zs(fo, _t), l;
      } finally {
        F = t, Kl = false;
      }
    }
    return null;
  }
  var Yt = [];
  var qt = 0;
  var Jr = null;
  var br = 0;
  var _e = [];
  var Le = 0;
  var jt = null;
  var Xe = 1;
  var Ye = "";
  function Lt(e2, t) {
    Yt[qt++] = br, Yt[qt++] = Jr, Jr = e2, br = t;
  }
  function Lu(e2, t, n) {
    _e[Le++] = Xe, _e[Le++] = Ye, _e[Le++] = jt, jt = e2;
    var r = Xe;
    e2 = Ye;
    var l = 32 - Fe(r) - 1;
    r &= ~(1 << l), n += 1;
    var i = 32 - Fe(t) + l;
    if (30 < i) {
      var o = l - l % 5;
      i = (r & (1 << o) - 1).toString(32), r >>= o, l -= o, Xe = 1 << 32 - Fe(t) + l | n << l | r, Ye = i + e2;
    } else Xe = 1 << i | n << l | r, Ye = e2;
  }
  function So(e2) {
    e2.return !== null && (Lt(e2, 1), Lu(e2, 1, 0));
  }
  function ko(e2) {
    for (; e2 === Jr; ) Jr = Yt[--qt], Yt[qt] = null, br = Yt[--qt], Yt[qt] = null;
    for (; e2 === jt; ) jt = _e[--Le], _e[Le] = null, Ye = _e[--Le], _e[Le] = null, Xe = _e[--Le], _e[Le] = null;
  }
  var ke = null;
  var Se = null;
  var B = false;
  var Oe = null;
  function Nu(e2, t) {
    var n = Ne(5, null, null, 0);
    n.elementType = "DELETED", n.stateNode = t, n.return = e2, t = e2.deletions, t === null ? (e2.deletions = [n], e2.flags |= 16) : t.push(n);
  }
  function Aa(e2, t) {
    switch (e2.tag) {
      case 5:
        var n = e2.type;
        return t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t !== null ? (e2.stateNode = t, ke = e2, Se = yt(t.firstChild), true) : false;
      case 6:
        return t = e2.pendingProps === "" || t.nodeType !== 3 ? null : t, t !== null ? (e2.stateNode = t, ke = e2, Se = null, true) : false;
      case 13:
        return t = t.nodeType !== 8 ? null : t, t !== null ? (n = jt !== null ? { id: Xe, overflow: Ye } : null, e2.memoizedState = { dehydrated: t, treeContext: n, retryLane: 1073741824 }, n = Ne(18, null, null, 0), n.stateNode = t, n.return = e2, e2.child = n, ke = e2, Se = null, true) : false;
      default:
        return false;
    }
  }
  function zi(e2) {
    return (e2.mode & 1) !== 0 && (e2.flags & 128) === 0;
  }
  function Ri(e2) {
    if (B) {
      var t = Se;
      if (t) {
        var n = t;
        if (!Aa(e2, t)) {
          if (zi(e2)) throw Error(x(418));
          t = yt(n.nextSibling);
          var r = ke;
          t && Aa(e2, t) ? Nu(r, n) : (e2.flags = e2.flags & -4097 | 2, B = false, ke = e2);
        }
      } else {
        if (zi(e2)) throw Error(x(418));
        e2.flags = e2.flags & -4097 | 2, B = false, ke = e2;
      }
    }
  }
  function ja(e2) {
    for (e2 = e2.return; e2 !== null && e2.tag !== 5 && e2.tag !== 3 && e2.tag !== 13; ) e2 = e2.return;
    ke = e2;
  }
  function Sr(e2) {
    if (e2 !== ke) return false;
    if (!B) return ja(e2), B = true, false;
    var t;
    if ((t = e2.tag !== 3) && !(t = e2.tag !== 5) && (t = e2.type, t = t !== "head" && t !== "body" && !Li(e2.type, e2.memoizedProps)), t && (t = Se)) {
      if (zi(e2)) throw Tu(), Error(x(418));
      for (; t; ) Nu(e2, t), t = yt(t.nextSibling);
    }
    if (ja(e2), e2.tag === 13) {
      if (e2 = e2.memoizedState, e2 = e2 !== null ? e2.dehydrated : null, !e2) throw Error(x(317));
      e: {
        for (e2 = e2.nextSibling, t = 0; e2; ) {
          if (e2.nodeType === 8) {
            var n = e2.data;
            if (n === "/$") {
              if (t === 0) {
                Se = yt(e2.nextSibling);
                break e;
              }
              t--;
            } else n !== "$" && n !== "$!" && n !== "$?" || t++;
          }
          e2 = e2.nextSibling;
        }
        Se = null;
      }
    } else Se = ke ? yt(e2.stateNode.nextSibling) : null;
    return true;
  }
  function Tu() {
    for (var e2 = Se; e2; ) e2 = yt(e2.nextSibling);
  }
  function cn() {
    Se = ke = null, B = false;
  }
  function Mo(e2) {
    Oe === null ? Oe = [e2] : Oe.push(e2);
  }
  var Vf = rt.ReactCurrentBatchConfig;
  function En(e2, t, n) {
    if (e2 = n.ref, e2 !== null && typeof e2 != "function" && typeof e2 != "object") {
      if (n._owner) {
        if (n = n._owner, n) {
          if (n.tag !== 1) throw Error(x(309));
          var r = n.stateNode;
        }
        if (!r) throw Error(x(147, e2));
        var l = r, i = "" + e2;
        return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === i ? t.ref : (t = function(o) {
          var a = l.refs;
          o === null ? delete a[i] : a[i] = o;
        }, t._stringRef = i, t);
      }
      if (typeof e2 != "string") throw Error(x(284));
      if (!n._owner) throw Error(x(290, e2));
    }
    return e2;
  }
  function kr(e2, t) {
    throw e2 = Object.prototype.toString.call(t), Error(x(31, e2 === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e2));
  }
  function Oa(e2) {
    var t = e2._init;
    return t(e2._payload);
  }
  function Pu(e2) {
    function t(d, c) {
      if (e2) {
        var p = d.deletions;
        p === null ? (d.deletions = [c], d.flags |= 16) : p.push(c);
      }
    }
    function n(d, c) {
      if (!e2) return null;
      for (; c !== null; ) t(d, c), c = c.sibling;
      return null;
    }
    function r(d, c) {
      for (d = /* @__PURE__ */ new Map(); c !== null; ) c.key !== null ? d.set(c.key, c) : d.set(c.index, c), c = c.sibling;
      return d;
    }
    function l(d, c) {
      return d = St(d, c), d.index = 0, d.sibling = null, d;
    }
    function i(d, c, p) {
      return d.index = p, e2 ? (p = d.alternate, p !== null ? (p = p.index, p < c ? (d.flags |= 2, c) : p) : (d.flags |= 2, c)) : (d.flags |= 1048576, c);
    }
    function o(d) {
      return e2 && d.alternate === null && (d.flags |= 2), d;
    }
    function a(d, c, p, w) {
      return c === null || c.tag !== 6 ? (c = bl(p, d.mode, w), c.return = d, c) : (c = l(c, p), c.return = d, c);
    }
    function s(d, c, p, w) {
      var C = p.type;
      return C === Wt ? h(d, c, p.props.children, w, p.key) : c !== null && (c.elementType === C || typeof C == "object" && C !== null && C.$$typeof === st && Oa(C) === c.type) ? (w = l(c, p.props), w.ref = En(d, c, p), w.return = d, w) : (w = Vr(p.type, p.key, p.props, null, d.mode, w), w.ref = En(d, c, p), w.return = d, w);
    }
    function u(d, c, p, w) {
      return c === null || c.tag !== 4 || c.stateNode.containerInfo !== p.containerInfo || c.stateNode.implementation !== p.implementation ? (c = ei(p, d.mode, w), c.return = d, c) : (c = l(c, p.children || []), c.return = d, c);
    }
    function h(d, c, p, w, C) {
      return c === null || c.tag !== 7 ? (c = It(p, d.mode, w, C), c.return = d, c) : (c = l(c, p), c.return = d, c);
    }
    function g(d, c, p) {
      if (typeof c == "string" && c !== "" || typeof c == "number") return c = bl("" + c, d.mode, p), c.return = d, c;
      if (typeof c == "object" && c !== null) {
        switch (c.$$typeof) {
          case dr:
            return p = Vr(c.type, c.key, c.props, null, d.mode, p), p.ref = En(d, null, c), p.return = d, p;
          case Bt:
            return c = ei(c, d.mode, p), c.return = d, c;
          case st:
            var w = c._init;
            return g(d, w(c._payload), p);
        }
        if (Nn(c) || wn(c)) return c = It(c, d.mode, p, null), c.return = d, c;
        kr(d, c);
      }
      return null;
    }
    function f(d, c, p, w) {
      var C = c !== null ? c.key : null;
      if (typeof p == "string" && p !== "" || typeof p == "number") return C !== null ? null : a(d, c, "" + p, w);
      if (typeof p == "object" && p !== null) {
        switch (p.$$typeof) {
          case dr:
            return p.key === C ? s(d, c, p, w) : null;
          case Bt:
            return p.key === C ? u(d, c, p, w) : null;
          case st:
            return C = p._init, f(d, c, C(p._payload), w);
        }
        if (Nn(p) || wn(p)) return C !== null ? null : h(d, c, p, w, null);
        kr(d, p);
      }
      return null;
    }
    function v(d, c, p, w, C) {
      if (typeof w == "string" && w !== "" || typeof w == "number") return d = d.get(p) || null, a(c, d, "" + w, C);
      if (typeof w == "object" && w !== null) {
        switch (w.$$typeof) {
          case dr:
            return d = d.get(w.key === null ? p : w.key) || null, s(c, d, w, C);
          case Bt:
            return d = d.get(w.key === null ? p : w.key) || null, u(c, d, w, C);
          case st:
            var T = w._init;
            return v(d, c, p, T(w._payload), C);
        }
        if (Nn(w) || wn(w)) return d = d.get(p) || null, h(c, d, w, C, null);
        kr(c, w);
      }
      return null;
    }
    function m(d, c, p, w) {
      for (var C = null, T = null, E = c, z = c = 0, V = null; E !== null && z < p.length; z++) {
        E.index > z ? (V = E, E = null) : V = E.sibling;
        var A = f(d, E, p[z], w);
        if (A === null) {
          E === null && (E = V);
          break;
        }
        e2 && E && A.alternate === null && t(d, E), c = i(A, c, z), T === null ? C = A : T.sibling = A, T = A, E = V;
      }
      if (z === p.length) return n(d, E), B && Lt(d, z), C;
      if (E === null) {
        for (; z < p.length; z++) E = g(d, p[z], w), E !== null && (c = i(E, c, z), T === null ? C = E : T.sibling = E, T = E);
        return B && Lt(d, z), C;
      }
      for (E = r(d, E); z < p.length; z++) V = v(E, d, z, p[z], w), V !== null && (e2 && V.alternate !== null && E.delete(V.key === null ? z : V.key), c = i(V, c, z), T === null ? C = V : T.sibling = V, T = V);
      return e2 && E.forEach(function(ye) {
        return t(d, ye);
      }), B && Lt(d, z), C;
    }
    function y(d, c, p, w) {
      var C = wn(p);
      if (typeof C != "function") throw Error(x(150));
      if (p = C.call(p), p == null) throw Error(x(151));
      for (var T = C = null, E = c, z = c = 0, V = null, A = p.next(); E !== null && !A.done; z++, A = p.next()) {
        E.index > z ? (V = E, E = null) : V = E.sibling;
        var ye = f(d, E, A.value, w);
        if (ye === null) {
          E === null && (E = V);
          break;
        }
        e2 && E && ye.alternate === null && t(d, E), c = i(ye, c, z), T === null ? C = ye : T.sibling = ye, T = ye, E = V;
      }
      if (A.done) return n(d, E), B && Lt(d, z), C;
      if (E === null) {
        for (; !A.done; z++, A = p.next()) A = g(d, A.value, w), A !== null && (c = i(A, c, z), T === null ? C = A : T.sibling = A, T = A);
        return B && Lt(d, z), C;
      }
      for (E = r(d, E); !A.done; z++, A = p.next()) A = v(E, d, z, A.value, w), A !== null && (e2 && A.alternate !== null && E.delete(A.key === null ? z : A.key), c = i(A, c, z), T === null ? C = A : T.sibling = A, T = A);
      return e2 && E.forEach(function(Re) {
        return t(d, Re);
      }), B && Lt(d, z), C;
    }
    function M(d, c, p, w) {
      if (typeof p == "object" && p !== null && p.type === Wt && p.key === null && (p = p.props.children), typeof p == "object" && p !== null) {
        switch (p.$$typeof) {
          case dr:
            e: {
              for (var C = p.key, T = c; T !== null; ) {
                if (T.key === C) {
                  if (C = p.type, C === Wt) {
                    if (T.tag === 7) {
                      n(d, T.sibling), c = l(T, p.props.children), c.return = d, d = c;
                      break e;
                    }
                  } else if (T.elementType === C || typeof C == "object" && C !== null && C.$$typeof === st && Oa(C) === T.type) {
                    n(d, T.sibling), c = l(T, p.props), c.ref = En(d, T, p), c.return = d, d = c;
                    break e;
                  }
                  n(d, T);
                  break;
                } else t(d, T);
                T = T.sibling;
              }
              p.type === Wt ? (c = It(p.props.children, d.mode, w, p.key), c.return = d, d = c) : (w = Vr(p.type, p.key, p.props, null, d.mode, w), w.ref = En(d, c, p), w.return = d, d = w);
            }
            return o(d);
          case Bt:
            e: {
              for (T = p.key; c !== null; ) {
                if (c.key === T) if (c.tag === 4 && c.stateNode.containerInfo === p.containerInfo && c.stateNode.implementation === p.implementation) {
                  n(d, c.sibling), c = l(c, p.children || []), c.return = d, d = c;
                  break e;
                } else {
                  n(d, c);
                  break;
                }
                else t(d, c);
                c = c.sibling;
              }
              c = ei(p, d.mode, w), c.return = d, d = c;
            }
            return o(d);
          case st:
            return T = p._init, M(d, c, T(p._payload), w);
        }
        if (Nn(p)) return m(d, c, p, w);
        if (wn(p)) return y(d, c, p, w);
        kr(d, p);
      }
      return typeof p == "string" && p !== "" || typeof p == "number" ? (p = "" + p, c !== null && c.tag === 6 ? (n(d, c.sibling), c = l(c, p), c.return = d, d = c) : (n(d, c), c = bl(p, d.mode, w), c.return = d, d = c), o(d)) : n(d, c);
    }
    return M;
  }
  var dn = Pu(true);
  var zu = Pu(false);
  var el = Ct(null);
  var tl = null;
  var Zt = null;
  var Eo = null;
  function Co() {
    Eo = Zt = tl = null;
  }
  function _o(e2) {
    var t = el.current;
    U(el), e2._currentValue = t;
  }
  function Ii(e2, t, n) {
    for (; e2 !== null; ) {
      var r = e2.alternate;
      if ((e2.childLanes & t) !== t ? (e2.childLanes |= t, r !== null && (r.childLanes |= t)) : r !== null && (r.childLanes & t) !== t && (r.childLanes |= t), e2 === n) break;
      e2 = e2.return;
    }
  }
  function ln(e2, t) {
    tl = e2, Eo = Zt = null, e2 = e2.dependencies, e2 !== null && e2.firstContext !== null && (e2.lanes & t && (pe = true), e2.firstContext = null);
  }
  function Pe(e2) {
    var t = e2._currentValue;
    if (Eo !== e2) if (e2 = { context: e2, memoizedValue: t, next: null }, Zt === null) {
      if (tl === null) throw Error(x(308));
      Zt = e2, tl.dependencies = { lanes: 0, firstContext: e2 };
    } else Zt = Zt.next = e2;
    return t;
  }
  var Pt = null;
  function Lo(e2) {
    Pt === null ? Pt = [e2] : Pt.push(e2);
  }
  function Ru(e2, t, n, r) {
    var l = t.interleaved;
    return l === null ? (n.next = n, Lo(t)) : (n.next = l.next, l.next = n), t.interleaved = n, tt(e2, r);
  }
  function tt(e2, t) {
    e2.lanes |= t;
    var n = e2.alternate;
    for (n !== null && (n.lanes |= t), n = e2, e2 = e2.return; e2 !== null; ) e2.childLanes |= t, n = e2.alternate, n !== null && (n.childLanes |= t), n = e2, e2 = e2.return;
    return n.tag === 3 ? n.stateNode : null;
  }
  var ut = false;
  function No(e2) {
    e2.updateQueue = { baseState: e2.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
  }
  function Iu(e2, t) {
    e2 = e2.updateQueue, t.updateQueue === e2 && (t.updateQueue = { baseState: e2.baseState, firstBaseUpdate: e2.firstBaseUpdate, lastBaseUpdate: e2.lastBaseUpdate, shared: e2.shared, effects: e2.effects });
  }
  function qe(e2, t) {
    return { eventTime: e2, lane: t, tag: 0, payload: null, callback: null, next: null };
  }
  function vt(e2, t, n) {
    var r = e2.updateQueue;
    if (r === null) return null;
    if (r = r.shared, O & 2) {
      var l = r.pending;
      return l === null ? t.next = t : (t.next = l.next, l.next = t), r.pending = t, tt(e2, n);
    }
    return l = r.interleaved, l === null ? (t.next = t, Lo(r)) : (t.next = l.next, l.next = t), r.interleaved = t, tt(e2, n);
  }
  function Ir(e2, t, n) {
    if (t = t.updateQueue, t !== null && (t = t.shared, (n & 4194240) !== 0)) {
      var r = t.lanes;
      r &= e2.pendingLanes, n |= r, t.lanes = n, po(e2, n);
    }
  }
  function Fa(e2, t) {
    var n = e2.updateQueue, r = e2.alternate;
    if (r !== null && (r = r.updateQueue, n === r)) {
      var l = null, i = null;
      if (n = n.firstBaseUpdate, n !== null) {
        do {
          var o = { eventTime: n.eventTime, lane: n.lane, tag: n.tag, payload: n.payload, callback: n.callback, next: null };
          i === null ? l = i = o : i = i.next = o, n = n.next;
        } while (n !== null);
        i === null ? l = i = t : i = i.next = t;
      } else l = i = t;
      n = { baseState: r.baseState, firstBaseUpdate: l, lastBaseUpdate: i, shared: r.shared, effects: r.effects }, e2.updateQueue = n;
      return;
    }
    e2 = n.lastBaseUpdate, e2 === null ? n.firstBaseUpdate = t : e2.next = t, n.lastBaseUpdate = t;
  }
  function nl(e2, t, n, r) {
    var l = e2.updateQueue;
    ut = false;
    var i = l.firstBaseUpdate, o = l.lastBaseUpdate, a = l.shared.pending;
    if (a !== null) {
      l.shared.pending = null;
      var s = a, u = s.next;
      s.next = null, o === null ? i = u : o.next = u, o = s;
      var h = e2.alternate;
      h !== null && (h = h.updateQueue, a = h.lastBaseUpdate, a !== o && (a === null ? h.firstBaseUpdate = u : a.next = u, h.lastBaseUpdate = s));
    }
    if (i !== null) {
      var g = l.baseState;
      o = 0, h = u = s = null, a = i;
      do {
        var f = a.lane, v = a.eventTime;
        if ((r & f) === f) {
          h !== null && (h = h.next = { eventTime: v, lane: 0, tag: a.tag, payload: a.payload, callback: a.callback, next: null });
          e: {
            var m = e2, y = a;
            switch (f = t, v = n, y.tag) {
              case 1:
                if (m = y.payload, typeof m == "function") {
                  g = m.call(v, g, f);
                  break e;
                }
                g = m;
                break e;
              case 3:
                m.flags = m.flags & -65537 | 128;
              case 0:
                if (m = y.payload, f = typeof m == "function" ? m.call(v, g, f) : m, f == null) break e;
                g = K({}, g, f);
                break e;
              case 2:
                ut = true;
            }
          }
          a.callback !== null && a.lane !== 0 && (e2.flags |= 64, f = l.effects, f === null ? l.effects = [a] : f.push(a));
        } else v = { eventTime: v, lane: f, tag: a.tag, payload: a.payload, callback: a.callback, next: null }, h === null ? (u = h = v, s = g) : h = h.next = v, o |= f;
        if (a = a.next, a === null) {
          if (a = l.shared.pending, a === null) break;
          f = a, a = f.next, f.next = null, l.lastBaseUpdate = f, l.shared.pending = null;
        }
      } while (true);
      if (h === null && (s = g), l.baseState = s, l.firstBaseUpdate = u, l.lastBaseUpdate = h, t = l.shared.interleaved, t !== null) {
        l = t;
        do
          o |= l.lane, l = l.next;
        while (l !== t);
      } else i === null && (l.shared.lanes = 0);
      Ft |= o, e2.lanes = o, e2.memoizedState = g;
    }
  }
  function Da(e2, t, n) {
    if (e2 = t.effects, t.effects = null, e2 !== null) for (t = 0; t < e2.length; t++) {
      var r = e2[t], l = r.callback;
      if (l !== null) {
        if (r.callback = null, r = n, typeof l != "function") throw Error(x(191, l));
        l.call(r);
      }
    }
  }
  var sr = {};
  var $e = Ct(sr);
  var Jn = Ct(sr);
  var bn = Ct(sr);
  function zt(e2) {
    if (e2 === sr) throw Error(x(174));
    return e2;
  }
  function To(e2, t) {
    switch (D(bn, t), D(Jn, e2), D($e, sr), e2 = t.nodeType, e2) {
      case 9:
      case 11:
        t = (t = t.documentElement) ? t.namespaceURI : pi(null, "");
        break;
      default:
        e2 = e2 === 8 ? t.parentNode : t, t = e2.namespaceURI || null, e2 = e2.tagName, t = pi(t, e2);
    }
    U($e), D($e, t);
  }
  function fn() {
    U($e), U(Jn), U(bn);
  }
  function Au(e2) {
    zt(bn.current);
    var t = zt($e.current), n = pi(t, e2.type);
    t !== n && (D(Jn, e2), D($e, n));
  }
  function Po(e2) {
    Jn.current === e2 && (U($e), U(Jn));
  }
  var $ = Ct(0);
  function rl(e2) {
    for (var t = e2; t !== null; ) {
      if (t.tag === 13) {
        var n = t.memoizedState;
        if (n !== null && (n = n.dehydrated, n === null || n.data === "$?" || n.data === "$!")) return t;
      } else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
        if (t.flags & 128) return t;
      } else if (t.child !== null) {
        t.child.return = t, t = t.child;
        continue;
      }
      if (t === e2) break;
      for (; t.sibling === null; ) {
        if (t.return === null || t.return === e2) return null;
        t = t.return;
      }
      t.sibling.return = t.return, t = t.sibling;
    }
    return null;
  }
  var Gl = [];
  function zo() {
    for (var e2 = 0; e2 < Gl.length; e2++) Gl[e2]._workInProgressVersionPrimary = null;
    Gl.length = 0;
  }
  var Ar = rt.ReactCurrentDispatcher;
  var Xl = rt.ReactCurrentBatchConfig;
  var Ot = 0;
  var Q = null;
  var q = null;
  var J = null;
  var ll = false;
  var On = false;
  var er = 0;
  var Hf = 0;
  function re() {
    throw Error(x(321));
  }
  function Ro(e2, t) {
    if (t === null) return false;
    for (var n = 0; n < t.length && n < e2.length; n++) if (!Ve(e2[n], t[n])) return false;
    return true;
  }
  function Io(e2, t, n, r, l, i) {
    if (Ot = i, Q = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, Ar.current = e2 === null || e2.memoizedState === null ? $f : Qf, e2 = n(r, l), On) {
      i = 0;
      do {
        if (On = false, er = 0, 25 <= i) throw Error(x(301));
        i += 1, J = q = null, t.updateQueue = null, Ar.current = Kf, e2 = n(r, l);
      } while (On);
    }
    if (Ar.current = il, t = q !== null && q.next !== null, Ot = 0, J = q = Q = null, ll = false, t) throw Error(x(300));
    return e2;
  }
  function Ao() {
    var e2 = er !== 0;
    return er = 0, e2;
  }
  function Ue() {
    var e2 = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
    return J === null ? Q.memoizedState = J = e2 : J = J.next = e2, J;
  }
  function ze() {
    if (q === null) {
      var e2 = Q.alternate;
      e2 = e2 !== null ? e2.memoizedState : null;
    } else e2 = q.next;
    var t = J === null ? Q.memoizedState : J.next;
    if (t !== null) J = t, q = e2;
    else {
      if (e2 === null) throw Error(x(310));
      q = e2, e2 = { memoizedState: q.memoizedState, baseState: q.baseState, baseQueue: q.baseQueue, queue: q.queue, next: null }, J === null ? Q.memoizedState = J = e2 : J = J.next = e2;
    }
    return J;
  }
  function tr(e2, t) {
    return typeof t == "function" ? t(e2) : t;
  }
  function Yl(e2) {
    var t = ze(), n = t.queue;
    if (n === null) throw Error(x(311));
    n.lastRenderedReducer = e2;
    var r = q, l = r.baseQueue, i = n.pending;
    if (i !== null) {
      if (l !== null) {
        var o = l.next;
        l.next = i.next, i.next = o;
      }
      r.baseQueue = l = i, n.pending = null;
    }
    if (l !== null) {
      i = l.next, r = r.baseState;
      var a = o = null, s = null, u = i;
      do {
        var h = u.lane;
        if ((Ot & h) === h) s !== null && (s = s.next = { lane: 0, action: u.action, hasEagerState: u.hasEagerState, eagerState: u.eagerState, next: null }), r = u.hasEagerState ? u.eagerState : e2(r, u.action);
        else {
          var g = { lane: h, action: u.action, hasEagerState: u.hasEagerState, eagerState: u.eagerState, next: null };
          s === null ? (a = s = g, o = r) : s = s.next = g, Q.lanes |= h, Ft |= h;
        }
        u = u.next;
      } while (u !== null && u !== i);
      s === null ? o = r : s.next = a, Ve(r, t.memoizedState) || (pe = true), t.memoizedState = r, t.baseState = o, t.baseQueue = s, n.lastRenderedState = r;
    }
    if (e2 = n.interleaved, e2 !== null) {
      l = e2;
      do
        i = l.lane, Q.lanes |= i, Ft |= i, l = l.next;
      while (l !== e2);
    } else l === null && (n.lanes = 0);
    return [t.memoizedState, n.dispatch];
  }
  function ql(e2) {
    var t = ze(), n = t.queue;
    if (n === null) throw Error(x(311));
    n.lastRenderedReducer = e2;
    var r = n.dispatch, l = n.pending, i = t.memoizedState;
    if (l !== null) {
      n.pending = null;
      var o = l = l.next;
      do
        i = e2(i, o.action), o = o.next;
      while (o !== l);
      Ve(i, t.memoizedState) || (pe = true), t.memoizedState = i, t.baseQueue === null && (t.baseState = i), n.lastRenderedState = i;
    }
    return [i, r];
  }
  function ju() {
  }
  function Ou(e2, t) {
    var n = Q, r = ze(), l = t(), i = !Ve(r.memoizedState, l);
    if (i && (r.memoizedState = l, pe = true), r = r.queue, jo(Vu.bind(null, n, r, e2), [e2]), r.getSnapshot !== t || i || J !== null && J.memoizedState.tag & 1) {
      if (n.flags |= 2048, nr(9, Du.bind(null, n, r, l, t), void 0, null), b === null) throw Error(x(349));
      Ot & 30 || Fu(n, t, l);
    }
    return l;
  }
  function Fu(e2, t, n) {
    e2.flags |= 16384, e2 = { getSnapshot: t, value: n }, t = Q.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, Q.updateQueue = t, t.stores = [e2]) : (n = t.stores, n === null ? t.stores = [e2] : n.push(e2));
  }
  function Du(e2, t, n, r) {
    t.value = n, t.getSnapshot = r, Hu(t) && Uu(e2);
  }
  function Vu(e2, t, n) {
    return n(function() {
      Hu(t) && Uu(e2);
    });
  }
  function Hu(e2) {
    var t = e2.getSnapshot;
    e2 = e2.value;
    try {
      var n = t();
      return !Ve(e2, n);
    } catch (e3) {
      return true;
    }
  }
  function Uu(e2) {
    var t = tt(e2, 1);
    t !== null && De(t, e2, 1, -1);
  }
  function Va(e2) {
    var t = Ue();
    return typeof e2 == "function" && (e2 = e2()), t.memoizedState = t.baseState = e2, e2 = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: tr, lastRenderedState: e2 }, t.queue = e2, e2 = e2.dispatch = Wf.bind(null, Q, e2), [t.memoizedState, e2];
  }
  function nr(e2, t, n, r) {
    return e2 = { tag: e2, create: t, destroy: n, deps: r, next: null }, t = Q.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, Q.updateQueue = t, t.lastEffect = e2.next = e2) : (n = t.lastEffect, n === null ? t.lastEffect = e2.next = e2 : (r = n.next, n.next = e2, e2.next = r, t.lastEffect = e2)), e2;
  }
  function Bu() {
    return ze().memoizedState;
  }
  function jr(e2, t, n, r) {
    var l = Ue();
    Q.flags |= e2, l.memoizedState = nr(1 | t, n, void 0, r === void 0 ? null : r);
  }
  function vl(e2, t, n, r) {
    var l = ze();
    r = r === void 0 ? null : r;
    var i = void 0;
    if (q !== null) {
      var o = q.memoizedState;
      if (i = o.destroy, r !== null && Ro(r, o.deps)) {
        l.memoizedState = nr(t, n, i, r);
        return;
      }
    }
    Q.flags |= e2, l.memoizedState = nr(1 | t, n, i, r);
  }
  function Ha(e2, t) {
    return jr(8390656, 8, e2, t);
  }
  function jo(e2, t) {
    return vl(2048, 8, e2, t);
  }
  function Wu(e2, t) {
    return vl(4, 2, e2, t);
  }
  function $u(e2, t) {
    return vl(4, 4, e2, t);
  }
  function Qu(e2, t) {
    if (typeof t == "function") return e2 = e2(), t(e2), function() {
      t(null);
    };
    if (t != null) return e2 = e2(), t.current = e2, function() {
      t.current = null;
    };
  }
  function Ku(e2, t, n) {
    return n = n != null ? n.concat([e2]) : null, vl(4, 4, Qu.bind(null, t, e2), n);
  }
  function Oo() {
  }
  function Gu(e2, t) {
    var n = ze();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Ro(t, r[1]) ? r[0] : (n.memoizedState = [e2, t], e2);
  }
  function Xu(e2, t) {
    var n = ze();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Ro(t, r[1]) ? r[0] : (e2 = e2(), n.memoizedState = [e2, t], e2);
  }
  function Yu(e2, t, n) {
    return Ot & 21 ? (Ve(n, t) || (n = eu(), Q.lanes |= n, Ft |= n, e2.baseState = true), t) : (e2.baseState && (e2.baseState = false, pe = true), e2.memoizedState = n);
  }
  function Uf(e2, t) {
    var n = F;
    F = n !== 0 && 4 > n ? n : 4, e2(true);
    var r = Xl.transition;
    Xl.transition = {};
    try {
      e2(false), t();
    } finally {
      F = n, Xl.transition = r;
    }
  }
  function qu() {
    return ze().memoizedState;
  }
  function Bf(e2, t, n) {
    var r = xt(e2);
    if (n = { lane: r, action: n, hasEagerState: false, eagerState: null, next: null }, Zu(e2)) Ju(t, n);
    else if (n = Ru(e2, t, n, r), n !== null) {
      var l = se();
      De(n, e2, r, l), bu(n, t, r);
    }
  }
  function Wf(e2, t, n) {
    var r = xt(e2), l = { lane: r, action: n, hasEagerState: false, eagerState: null, next: null };
    if (Zu(e2)) Ju(t, l);
    else {
      var i = e2.alternate;
      if (e2.lanes === 0 && (i === null || i.lanes === 0) && (i = t.lastRenderedReducer, i !== null)) try {
        var o = t.lastRenderedState, a = i(o, n);
        if (l.hasEagerState = true, l.eagerState = a, Ve(a, o)) {
          var s = t.interleaved;
          s === null ? (l.next = l, Lo(t)) : (l.next = s.next, s.next = l), t.interleaved = l;
          return;
        }
      } catch (e3) {
      } finally {
      }
      n = Ru(e2, t, l, r), n !== null && (l = se(), De(n, e2, r, l), bu(n, t, r));
    }
  }
  function Zu(e2) {
    var t = e2.alternate;
    return e2 === Q || t !== null && t === Q;
  }
  function Ju(e2, t) {
    On = ll = true;
    var n = e2.pending;
    n === null ? t.next = t : (t.next = n.next, n.next = t), e2.pending = t;
  }
  function bu(e2, t, n) {
    if (n & 4194240) {
      var r = t.lanes;
      r &= e2.pendingLanes, n |= r, t.lanes = n, po(e2, n);
    }
  }
  var il = { readContext: Pe, useCallback: re, useContext: re, useEffect: re, useImperativeHandle: re, useInsertionEffect: re, useLayoutEffect: re, useMemo: re, useReducer: re, useRef: re, useState: re, useDebugValue: re, useDeferredValue: re, useTransition: re, useMutableSource: re, useSyncExternalStore: re, useId: re, unstable_isNewReconciler: false };
  var $f = { readContext: Pe, useCallback: function(e2, t) {
    return Ue().memoizedState = [e2, t === void 0 ? null : t], e2;
  }, useContext: Pe, useEffect: Ha, useImperativeHandle: function(e2, t, n) {
    return n = n != null ? n.concat([e2]) : null, jr(4194308, 4, Qu.bind(null, t, e2), n);
  }, useLayoutEffect: function(e2, t) {
    return jr(4194308, 4, e2, t);
  }, useInsertionEffect: function(e2, t) {
    return jr(4, 2, e2, t);
  }, useMemo: function(e2, t) {
    var n = Ue();
    return t = t === void 0 ? null : t, e2 = e2(), n.memoizedState = [e2, t], e2;
  }, useReducer: function(e2, t, n) {
    var r = Ue();
    return t = n !== void 0 ? n(t) : t, r.memoizedState = r.baseState = t, e2 = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: e2, lastRenderedState: t }, r.queue = e2, e2 = e2.dispatch = Bf.bind(null, Q, e2), [r.memoizedState, e2];
  }, useRef: function(e2) {
    var t = Ue();
    return e2 = { current: e2 }, t.memoizedState = e2;
  }, useState: Va, useDebugValue: Oo, useDeferredValue: function(e2) {
    return Ue().memoizedState = e2;
  }, useTransition: function() {
    var e2 = Va(false), t = e2[0];
    return e2 = Uf.bind(null, e2[1]), Ue().memoizedState = e2, [t, e2];
  }, useMutableSource: function() {
  }, useSyncExternalStore: function(e2, t, n) {
    var r = Q, l = Ue();
    if (B) {
      if (n === void 0) throw Error(x(407));
      n = n();
    } else {
      if (n = t(), b === null) throw Error(x(349));
      Ot & 30 || Fu(r, t, n);
    }
    l.memoizedState = n;
    var i = { value: n, getSnapshot: t };
    return l.queue = i, Ha(Vu.bind(null, r, i, e2), [e2]), r.flags |= 2048, nr(9, Du.bind(null, r, i, n, t), void 0, null), n;
  }, useId: function() {
    var e2 = Ue(), t = b.identifierPrefix;
    if (B) {
      var n = Ye, r = Xe;
      n = (r & ~(1 << 32 - Fe(r) - 1)).toString(32) + n, t = ":" + t + "R" + n, n = er++, 0 < n && (t += "H" + n.toString(32)), t += ":";
    } else n = Hf++, t = ":" + t + "r" + n.toString(32) + ":";
    return e2.memoizedState = t;
  }, unstable_isNewReconciler: false };
  var Qf = { readContext: Pe, useCallback: Gu, useContext: Pe, useEffect: jo, useImperativeHandle: Ku, useInsertionEffect: Wu, useLayoutEffect: $u, useMemo: Xu, useReducer: Yl, useRef: Bu, useState: function() {
    return Yl(tr);
  }, useDebugValue: Oo, useDeferredValue: function(e2) {
    var t = ze();
    return Yu(t, q.memoizedState, e2);
  }, useTransition: function() {
    var e2 = Yl(tr)[0], t = ze().memoizedState;
    return [e2, t];
  }, useMutableSource: ju, useSyncExternalStore: Ou, useId: qu, unstable_isNewReconciler: false };
  var Kf = { readContext: Pe, useCallback: Gu, useContext: Pe, useEffect: jo, useImperativeHandle: Ku, useInsertionEffect: Wu, useLayoutEffect: $u, useMemo: Xu, useReducer: ql, useRef: Bu, useState: function() {
    return ql(tr);
  }, useDebugValue: Oo, useDeferredValue: function(e2) {
    var t = ze();
    return q === null ? t.memoizedState = e2 : Yu(t, q.memoizedState, e2);
  }, useTransition: function() {
    var e2 = ql(tr)[0], t = ze().memoizedState;
    return [e2, t];
  }, useMutableSource: ju, useSyncExternalStore: Ou, useId: qu, unstable_isNewReconciler: false };
  function Ae(e2, t) {
    if (e2 && e2.defaultProps) {
      t = K({}, t), e2 = e2.defaultProps;
      for (var n in e2) t[n] === void 0 && (t[n] = e2[n]);
      return t;
    }
    return t;
  }
  function Ai(e2, t, n, r) {
    t = e2.memoizedState, n = n(r, t), n = n == null ? t : K({}, t, n), e2.memoizedState = n, e2.lanes === 0 && (e2.updateQueue.baseState = n);
  }
  var wl = { isMounted: function(e2) {
    return (e2 = e2._reactInternals) ? Ht(e2) === e2 : false;
  }, enqueueSetState: function(e2, t, n) {
    e2 = e2._reactInternals;
    var r = se(), l = xt(e2), i = qe(r, l);
    i.payload = t, n != null && (i.callback = n), t = vt(e2, i, l), t !== null && (De(t, e2, l, r), Ir(t, e2, l));
  }, enqueueReplaceState: function(e2, t, n) {
    e2 = e2._reactInternals;
    var r = se(), l = xt(e2), i = qe(r, l);
    i.tag = 1, i.payload = t, n != null && (i.callback = n), t = vt(e2, i, l), t !== null && (De(t, e2, l, r), Ir(t, e2, l));
  }, enqueueForceUpdate: function(e2, t) {
    e2 = e2._reactInternals;
    var n = se(), r = xt(e2), l = qe(n, r);
    l.tag = 2, t != null && (l.callback = t), t = vt(e2, l, r), t !== null && (De(t, e2, r, n), Ir(t, e2, r));
  } };
  function Ua(e2, t, n, r, l, i, o) {
    return e2 = e2.stateNode, typeof e2.shouldComponentUpdate == "function" ? e2.shouldComponentUpdate(r, i, o) : t.prototype && t.prototype.isPureReactComponent ? !Xn(n, r) || !Xn(l, i) : true;
  }
  function ec(e2, t, n) {
    var r = false, l = Mt, i = t.contextType;
    return typeof i == "object" && i !== null ? i = Pe(i) : (l = me(t) ? At : oe.current, r = t.contextTypes, i = (r = r != null) ? un(e2, l) : Mt), t = new t(n, i), e2.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = wl, e2.stateNode = t, t._reactInternals = e2, r && (e2 = e2.stateNode, e2.__reactInternalMemoizedUnmaskedChildContext = l, e2.__reactInternalMemoizedMaskedChildContext = i), t;
  }
  function Ba(e2, t, n, r) {
    e2 = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e2 && wl.enqueueReplaceState(t, t.state, null);
  }
  function ji(e2, t, n, r) {
    var l = e2.stateNode;
    l.props = n, l.state = e2.memoizedState, l.refs = {}, No(e2);
    var i = t.contextType;
    typeof i == "object" && i !== null ? l.context = Pe(i) : (i = me(t) ? At : oe.current, l.context = un(e2, i)), l.state = e2.memoizedState, i = t.getDerivedStateFromProps, typeof i == "function" && (Ai(e2, t, i, n), l.state = e2.memoizedState), typeof t.getDerivedStateFromProps == "function" || typeof l.getSnapshotBeforeUpdate == "function" || typeof l.UNSAFE_componentWillMount != "function" && typeof l.componentWillMount != "function" || (t = l.state, typeof l.componentWillMount == "function" && l.componentWillMount(), typeof l.UNSAFE_componentWillMount == "function" && l.UNSAFE_componentWillMount(), t !== l.state && wl.enqueueReplaceState(l, l.state, null), nl(e2, n, l, r), l.state = e2.memoizedState), typeof l.componentDidMount == "function" && (e2.flags |= 4194308);
  }
  function pn(e2, t) {
    try {
      var n = "", r = t;
      do
        n += wd(r), r = r.return;
      while (r);
      var l = n;
    } catch (i) {
      l = `
Error generating stack: ` + i.message + `
` + i.stack;
    }
    return { value: e2, source: t, stack: l, digest: null };
  }
  function Zl(e2, t, n) {
    return { value: e2, source: null, stack: n != null ? n : null, digest: t != null ? t : null };
  }
  function Oi(e2, t) {
    try {
      console.error(t.value);
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  var Gf = typeof WeakMap == "function" ? WeakMap : Map;
  function tc(e2, t, n) {
    n = qe(-1, n), n.tag = 3, n.payload = { element: null };
    var r = t.value;
    return n.callback = function() {
      al || (al = true, Ki = r), Oi(e2, t);
    }, n;
  }
  function nc(e2, t, n) {
    n = qe(-1, n), n.tag = 3;
    var r = e2.type.getDerivedStateFromError;
    if (typeof r == "function") {
      var l = t.value;
      n.payload = function() {
        return r(l);
      }, n.callback = function() {
        Oi(e2, t);
      };
    }
    var i = e2.stateNode;
    return i !== null && typeof i.componentDidCatch == "function" && (n.callback = function() {
      Oi(e2, t), typeof r != "function" && (wt === null ? wt = /* @__PURE__ */ new Set([this]) : wt.add(this));
      var o = t.stack;
      this.componentDidCatch(t.value, { componentStack: o !== null ? o : "" });
    }), n;
  }
  function Wa(e2, t, n) {
    var r = e2.pingCache;
    if (r === null) {
      r = e2.pingCache = new Gf();
      var l = /* @__PURE__ */ new Set();
      r.set(t, l);
    } else l = r.get(t), l === void 0 && (l = /* @__PURE__ */ new Set(), r.set(t, l));
    l.has(n) || (l.add(n), e2 = ap.bind(null, e2, t, n), t.then(e2, e2));
  }
  function $a(e2) {
    do {
      var t;
      if ((t = e2.tag === 13) && (t = e2.memoizedState, t = t !== null ? t.dehydrated !== null : true), t) return e2;
      e2 = e2.return;
    } while (e2 !== null);
    return null;
  }
  function Qa(e2, t, n, r, l) {
    return e2.mode & 1 ? (e2.flags |= 65536, e2.lanes = l, e2) : (e2 === t ? e2.flags |= 65536 : (e2.flags |= 128, n.flags |= 131072, n.flags &= -52805, n.tag === 1 && (n.alternate === null ? n.tag = 17 : (t = qe(-1, 1), t.tag = 2, vt(n, t, 1))), n.lanes |= 1), e2);
  }
  var Xf = rt.ReactCurrentOwner;
  var pe = false;
  function ae(e2, t, n, r) {
    t.child = e2 === null ? zu(t, null, n, r) : dn(t, e2.child, n, r);
  }
  function Ka(e2, t, n, r, l) {
    n = n.render;
    var i = t.ref;
    return ln(t, l), r = Io(e2, t, n, r, i, l), n = Ao(), e2 !== null && !pe ? (t.updateQueue = e2.updateQueue, t.flags &= -2053, e2.lanes &= ~l, nt(e2, t, l)) : (B && n && So(t), t.flags |= 1, ae(e2, t, r, l), t.child);
  }
  function Ga(e2, t, n, r, l) {
    if (e2 === null) {
      var i = n.type;
      return typeof i == "function" && !$o(i) && i.defaultProps === void 0 && n.compare === null && n.defaultProps === void 0 ? (t.tag = 15, t.type = i, rc(e2, t, i, r, l)) : (e2 = Vr(n.type, null, r, t, t.mode, l), e2.ref = t.ref, e2.return = t, t.child = e2);
    }
    if (i = e2.child, !(e2.lanes & l)) {
      var o = i.memoizedProps;
      if (n = n.compare, n = n !== null ? n : Xn, n(o, r) && e2.ref === t.ref) return nt(e2, t, l);
    }
    return t.flags |= 1, e2 = St(i, r), e2.ref = t.ref, e2.return = t, t.child = e2;
  }
  function rc(e2, t, n, r, l) {
    if (e2 !== null) {
      var i = e2.memoizedProps;
      if (Xn(i, r) && e2.ref === t.ref) if (pe = false, t.pendingProps = r = i, (e2.lanes & l) !== 0) e2.flags & 131072 && (pe = true);
      else return t.lanes = e2.lanes, nt(e2, t, l);
    }
    return Fi(e2, t, n, r, l);
  }
  function lc(e2, t, n) {
    var r = t.pendingProps, l = r.children, i = e2 !== null ? e2.memoizedState : null;
    if (r.mode === "hidden") if (!(t.mode & 1)) t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, D(bt, xe), xe |= n;
    else {
      if (!(n & 1073741824)) return e2 = i !== null ? i.baseLanes | n : n, t.lanes = t.childLanes = 1073741824, t.memoizedState = { baseLanes: e2, cachePool: null, transitions: null }, t.updateQueue = null, D(bt, xe), xe |= e2, null;
      t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, r = i !== null ? i.baseLanes : n, D(bt, xe), xe |= r;
    }
    else i !== null ? (r = i.baseLanes | n, t.memoizedState = null) : r = n, D(bt, xe), xe |= r;
    return ae(e2, t, l, n), t.child;
  }
  function ic(e2, t) {
    var n = t.ref;
    (e2 === null && n !== null || e2 !== null && e2.ref !== n) && (t.flags |= 512, t.flags |= 2097152);
  }
  function Fi(e2, t, n, r, l) {
    var i = me(n) ? At : oe.current;
    return i = un(t, i), ln(t, l), n = Io(e2, t, n, r, i, l), r = Ao(), e2 !== null && !pe ? (t.updateQueue = e2.updateQueue, t.flags &= -2053, e2.lanes &= ~l, nt(e2, t, l)) : (B && r && So(t), t.flags |= 1, ae(e2, t, n, l), t.child);
  }
  function Xa(e2, t, n, r, l) {
    if (me(n)) {
      var i = true;
      Zr(t);
    } else i = false;
    if (ln(t, l), t.stateNode === null) Or(e2, t), ec(t, n, r), ji(t, n, r, l), r = true;
    else if (e2 === null) {
      var o = t.stateNode, a = t.memoizedProps;
      o.props = a;
      var s = o.context, u = n.contextType;
      typeof u == "object" && u !== null ? u = Pe(u) : (u = me(n) ? At : oe.current, u = un(t, u));
      var h = n.getDerivedStateFromProps, g = typeof h == "function" || typeof o.getSnapshotBeforeUpdate == "function";
      g || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (a !== r || s !== u) && Ba(t, o, r, u), ut = false;
      var f = t.memoizedState;
      o.state = f, nl(t, r, o, l), s = t.memoizedState, a !== r || f !== s || he.current || ut ? (typeof h == "function" && (Ai(t, n, h, r), s = t.memoizedState), (a = ut || Ua(t, n, a, r, f, s, u)) ? (g || typeof o.UNSAFE_componentWillMount != "function" && typeof o.componentWillMount != "function" || (typeof o.componentWillMount == "function" && o.componentWillMount(), typeof o.UNSAFE_componentWillMount == "function" && o.UNSAFE_componentWillMount()), typeof o.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = s), o.props = r, o.state = s, o.context = u, r = a) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), r = false);
    } else {
      o = t.stateNode, Iu(e2, t), a = t.memoizedProps, u = t.type === t.elementType ? a : Ae(t.type, a), o.props = u, g = t.pendingProps, f = o.context, s = n.contextType, typeof s == "object" && s !== null ? s = Pe(s) : (s = me(n) ? At : oe.current, s = un(t, s));
      var v = n.getDerivedStateFromProps;
      (h = typeof v == "function" || typeof o.getSnapshotBeforeUpdate == "function") || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (a !== g || f !== s) && Ba(t, o, r, s), ut = false, f = t.memoizedState, o.state = f, nl(t, r, o, l);
      var m = t.memoizedState;
      a !== g || f !== m || he.current || ut ? (typeof v == "function" && (Ai(t, n, v, r), m = t.memoizedState), (u = ut || Ua(t, n, u, r, f, m, s) || false) ? (h || typeof o.UNSAFE_componentWillUpdate != "function" && typeof o.componentWillUpdate != "function" || (typeof o.componentWillUpdate == "function" && o.componentWillUpdate(r, m, s), typeof o.UNSAFE_componentWillUpdate == "function" && o.UNSAFE_componentWillUpdate(r, m, s)), typeof o.componentDidUpdate == "function" && (t.flags |= 4), typeof o.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof o.componentDidUpdate != "function" || a === e2.memoizedProps && f === e2.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || a === e2.memoizedProps && f === e2.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = m), o.props = r, o.state = m, o.context = s, r = u) : (typeof o.componentDidUpdate != "function" || a === e2.memoizedProps && f === e2.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || a === e2.memoizedProps && f === e2.memoizedState || (t.flags |= 1024), r = false);
    }
    return Di(e2, t, n, r, i, l);
  }
  function Di(e2, t, n, r, l, i) {
    ic(e2, t);
    var o = (t.flags & 128) !== 0;
    if (!r && !o) return l && Ia(t, n, false), nt(e2, t, i);
    r = t.stateNode, Xf.current = t;
    var a = o && typeof n.getDerivedStateFromError != "function" ? null : r.render();
    return t.flags |= 1, e2 !== null && o ? (t.child = dn(t, e2.child, null, i), t.child = dn(t, null, a, i)) : ae(e2, t, a, i), t.memoizedState = r.state, l && Ia(t, n, true), t.child;
  }
  function oc(e2) {
    var t = e2.stateNode;
    t.pendingContext ? Ra(e2, t.pendingContext, t.pendingContext !== t.context) : t.context && Ra(e2, t.context, false), To(e2, t.containerInfo);
  }
  function Ya(e2, t, n, r, l) {
    return cn(), Mo(l), t.flags |= 256, ae(e2, t, n, r), t.child;
  }
  var Vi = { dehydrated: null, treeContext: null, retryLane: 0 };
  function Hi(e2) {
    return { baseLanes: e2, cachePool: null, transitions: null };
  }
  function ac(e2, t, n) {
    var r = t.pendingProps, l = $.current, i = false, o = (t.flags & 128) !== 0, a;
    if ((a = o) || (a = e2 !== null && e2.memoizedState === null ? false : (l & 2) !== 0), a ? (i = true, t.flags &= -129) : (e2 === null || e2.memoizedState !== null) && (l |= 1), D($, l & 1), e2 === null) return Ri(t), e2 = t.memoizedState, e2 !== null && (e2 = e2.dehydrated, e2 !== null) ? (t.mode & 1 ? e2.data === "$!" ? t.lanes = 8 : t.lanes = 1073741824 : t.lanes = 1, null) : (o = r.children, e2 = r.fallback, i ? (r = t.mode, i = t.child, o = { mode: "hidden", children: o }, !(r & 1) && i !== null ? (i.childLanes = 0, i.pendingProps = o) : i = kl(o, r, 0, null), e2 = It(e2, r, n, null), i.return = t, e2.return = t, i.sibling = e2, t.child = i, t.child.memoizedState = Hi(n), t.memoizedState = Vi, e2) : Fo(t, o));
    if (l = e2.memoizedState, l !== null && (a = l.dehydrated, a !== null)) return Yf(e2, t, o, r, a, l, n);
    if (i) {
      i = r.fallback, o = t.mode, l = e2.child, a = l.sibling;
      var s = { mode: "hidden", children: r.children };
      return !(o & 1) && t.child !== l ? (r = t.child, r.childLanes = 0, r.pendingProps = s, t.deletions = null) : (r = St(l, s), r.subtreeFlags = l.subtreeFlags & 14680064), a !== null ? i = St(a, i) : (i = It(i, o, n, null), i.flags |= 2), i.return = t, r.return = t, r.sibling = i, t.child = r, r = i, i = t.child, o = e2.child.memoizedState, o = o === null ? Hi(n) : { baseLanes: o.baseLanes | n, cachePool: null, transitions: o.transitions }, i.memoizedState = o, i.childLanes = e2.childLanes & ~n, t.memoizedState = Vi, r;
    }
    return i = e2.child, e2 = i.sibling, r = St(i, { mode: "visible", children: r.children }), !(t.mode & 1) && (r.lanes = n), r.return = t, r.sibling = null, e2 !== null && (n = t.deletions, n === null ? (t.deletions = [e2], t.flags |= 16) : n.push(e2)), t.child = r, t.memoizedState = null, r;
  }
  function Fo(e2, t) {
    return t = kl({ mode: "visible", children: t }, e2.mode, 0, null), t.return = e2, e2.child = t;
  }
  function Mr(e2, t, n, r) {
    return r !== null && Mo(r), dn(t, e2.child, null, n), e2 = Fo(t, t.pendingProps.children), e2.flags |= 2, t.memoizedState = null, e2;
  }
  function Yf(e2, t, n, r, l, i, o) {
    if (n) return t.flags & 256 ? (t.flags &= -257, r = Zl(Error(x(422))), Mr(e2, t, o, r)) : t.memoizedState !== null ? (t.child = e2.child, t.flags |= 128, null) : (i = r.fallback, l = t.mode, r = kl({ mode: "visible", children: r.children }, l, 0, null), i = It(i, l, o, null), i.flags |= 2, r.return = t, i.return = t, r.sibling = i, t.child = r, t.mode & 1 && dn(t, e2.child, null, o), t.child.memoizedState = Hi(o), t.memoizedState = Vi, i);
    if (!(t.mode & 1)) return Mr(e2, t, o, null);
    if (l.data === "$!") {
      if (r = l.nextSibling && l.nextSibling.dataset, r) var a = r.dgst;
      return r = a, i = Error(x(419)), r = Zl(i, r, void 0), Mr(e2, t, o, r);
    }
    if (a = (o & e2.childLanes) !== 0, pe || a) {
      if (r = b, r !== null) {
        switch (o & -o) {
          case 4:
            l = 2;
            break;
          case 16:
            l = 8;
            break;
          case 64:
          case 128:
          case 256:
          case 512:
          case 1024:
          case 2048:
          case 4096:
          case 8192:
          case 16384:
          case 32768:
          case 65536:
          case 131072:
          case 262144:
          case 524288:
          case 1048576:
          case 2097152:
          case 4194304:
          case 8388608:
          case 16777216:
          case 33554432:
          case 67108864:
            l = 32;
            break;
          case 536870912:
            l = 268435456;
            break;
          default:
            l = 0;
        }
        l = l & (r.suspendedLanes | o) ? 0 : l, l !== 0 && l !== i.retryLane && (i.retryLane = l, tt(e2, l), De(r, e2, l, -1));
      }
      return Wo(), r = Zl(Error(x(421))), Mr(e2, t, o, r);
    }
    return l.data === "$?" ? (t.flags |= 128, t.child = e2.child, t = sp.bind(null, e2), l._reactRetry = t, null) : (e2 = i.treeContext, Se = yt(l.nextSibling), ke = t, B = true, Oe = null, e2 !== null && (_e[Le++] = Xe, _e[Le++] = Ye, _e[Le++] = jt, Xe = e2.id, Ye = e2.overflow, jt = t), t = Fo(t, r.children), t.flags |= 4096, t);
  }
  function qa(e2, t, n) {
    e2.lanes |= t;
    var r = e2.alternate;
    r !== null && (r.lanes |= t), Ii(e2.return, t, n);
  }
  function Jl(e2, t, n, r, l) {
    var i = e2.memoizedState;
    i === null ? e2.memoizedState = { isBackwards: t, rendering: null, renderingStartTime: 0, last: r, tail: n, tailMode: l } : (i.isBackwards = t, i.rendering = null, i.renderingStartTime = 0, i.last = r, i.tail = n, i.tailMode = l);
  }
  function sc(e2, t, n) {
    var r = t.pendingProps, l = r.revealOrder, i = r.tail;
    if (ae(e2, t, r.children, n), r = $.current, r & 2) r = r & 1 | 2, t.flags |= 128;
    else {
      if (e2 !== null && e2.flags & 128) e: for (e2 = t.child; e2 !== null; ) {
        if (e2.tag === 13) e2.memoizedState !== null && qa(e2, n, t);
        else if (e2.tag === 19) qa(e2, n, t);
        else if (e2.child !== null) {
          e2.child.return = e2, e2 = e2.child;
          continue;
        }
        if (e2 === t) break e;
        for (; e2.sibling === null; ) {
          if (e2.return === null || e2.return === t) break e;
          e2 = e2.return;
        }
        e2.sibling.return = e2.return, e2 = e2.sibling;
      }
      r &= 1;
    }
    if (D($, r), !(t.mode & 1)) t.memoizedState = null;
    else switch (l) {
      case "forwards":
        for (n = t.child, l = null; n !== null; ) e2 = n.alternate, e2 !== null && rl(e2) === null && (l = n), n = n.sibling;
        n = l, n === null ? (l = t.child, t.child = null) : (l = n.sibling, n.sibling = null), Jl(t, false, l, n, i);
        break;
      case "backwards":
        for (n = null, l = t.child, t.child = null; l !== null; ) {
          if (e2 = l.alternate, e2 !== null && rl(e2) === null) {
            t.child = l;
            break;
          }
          e2 = l.sibling, l.sibling = n, n = l, l = e2;
        }
        Jl(t, true, n, null, i);
        break;
      case "together":
        Jl(t, false, null, null, void 0);
        break;
      default:
        t.memoizedState = null;
    }
    return t.child;
  }
  function Or(e2, t) {
    !(t.mode & 1) && e2 !== null && (e2.alternate = null, t.alternate = null, t.flags |= 2);
  }
  function nt(e2, t, n) {
    if (e2 !== null && (t.dependencies = e2.dependencies), Ft |= t.lanes, !(n & t.childLanes)) return null;
    if (e2 !== null && t.child !== e2.child) throw Error(x(153));
    if (t.child !== null) {
      for (e2 = t.child, n = St(e2, e2.pendingProps), t.child = n, n.return = t; e2.sibling !== null; ) e2 = e2.sibling, n = n.sibling = St(e2, e2.pendingProps), n.return = t;
      n.sibling = null;
    }
    return t.child;
  }
  function qf(e2, t, n) {
    switch (t.tag) {
      case 3:
        oc(t), cn();
        break;
      case 5:
        Au(t);
        break;
      case 1:
        me(t.type) && Zr(t);
        break;
      case 4:
        To(t, t.stateNode.containerInfo);
        break;
      case 10:
        var r = t.type._context, l = t.memoizedProps.value;
        D(el, r._currentValue), r._currentValue = l;
        break;
      case 13:
        if (r = t.memoizedState, r !== null) return r.dehydrated !== null ? (D($, $.current & 1), t.flags |= 128, null) : n & t.child.childLanes ? ac(e2, t, n) : (D($, $.current & 1), e2 = nt(e2, t, n), e2 !== null ? e2.sibling : null);
        D($, $.current & 1);
        break;
      case 19:
        if (r = (n & t.childLanes) !== 0, e2.flags & 128) {
          if (r) return sc(e2, t, n);
          t.flags |= 128;
        }
        if (l = t.memoizedState, l !== null && (l.rendering = null, l.tail = null, l.lastEffect = null), D($, $.current), r) break;
        return null;
      case 22:
      case 23:
        return t.lanes = 0, lc(e2, t, n);
    }
    return nt(e2, t, n);
  }
  var uc;
  var Ui;
  var cc;
  var dc;
  uc = function(e2, t) {
    for (var n = t.child; n !== null; ) {
      if (n.tag === 5 || n.tag === 6) e2.appendChild(n.stateNode);
      else if (n.tag !== 4 && n.child !== null) {
        n.child.return = n, n = n.child;
        continue;
      }
      if (n === t) break;
      for (; n.sibling === null; ) {
        if (n.return === null || n.return === t) return;
        n = n.return;
      }
      n.sibling.return = n.return, n = n.sibling;
    }
  };
  Ui = function() {
  };
  cc = function(e2, t, n, r) {
    var l = e2.memoizedProps;
    if (l !== r) {
      e2 = t.stateNode, zt($e.current);
      var i = null;
      switch (n) {
        case "input":
          l = ui(e2, l), r = ui(e2, r), i = [];
          break;
        case "select":
          l = K({}, l, { value: void 0 }), r = K({}, r, { value: void 0 }), i = [];
          break;
        case "textarea":
          l = fi(e2, l), r = fi(e2, r), i = [];
          break;
        default:
          typeof l.onClick != "function" && typeof r.onClick == "function" && (e2.onclick = Yr);
      }
      hi(n, r);
      var o;
      n = null;
      for (u in l) if (!r.hasOwnProperty(u) && l.hasOwnProperty(u) && l[u] != null) if (u === "style") {
        var a = l[u];
        for (o in a) a.hasOwnProperty(o) && (n || (n = {}), n[o] = "");
      } else u !== "dangerouslySetInnerHTML" && u !== "children" && u !== "suppressContentEditableWarning" && u !== "suppressHydrationWarning" && u !== "autoFocus" && (Un.hasOwnProperty(u) ? i || (i = []) : (i = i || []).push(u, null));
      for (u in r) {
        var s = r[u];
        if (a = l != null ? l[u] : void 0, r.hasOwnProperty(u) && s !== a && (s != null || a != null)) if (u === "style") if (a) {
          for (o in a) !a.hasOwnProperty(o) || s && s.hasOwnProperty(o) || (n || (n = {}), n[o] = "");
          for (o in s) s.hasOwnProperty(o) && a[o] !== s[o] && (n || (n = {}), n[o] = s[o]);
        } else n || (i || (i = []), i.push(u, n)), n = s;
        else u === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, a = a ? a.__html : void 0, s != null && a !== s && (i = i || []).push(u, s)) : u === "children" ? typeof s != "string" && typeof s != "number" || (i = i || []).push(u, "" + s) : u !== "suppressContentEditableWarning" && u !== "suppressHydrationWarning" && (Un.hasOwnProperty(u) ? (s != null && u === "onScroll" && H("scroll", e2), i || a === s || (i = [])) : (i = i || []).push(u, s));
      }
      n && (i = i || []).push("style", n);
      var u = i;
      (t.updateQueue = u) && (t.flags |= 4);
    }
  };
  dc = function(e2, t, n, r) {
    n !== r && (t.flags |= 4);
  };
  function Cn(e2, t) {
    if (!B) switch (e2.tailMode) {
      case "hidden":
        t = e2.tail;
        for (var n = null; t !== null; ) t.alternate !== null && (n = t), t = t.sibling;
        n === null ? e2.tail = null : n.sibling = null;
        break;
      case "collapsed":
        n = e2.tail;
        for (var r = null; n !== null; ) n.alternate !== null && (r = n), n = n.sibling;
        r === null ? t || e2.tail === null ? e2.tail = null : e2.tail.sibling = null : r.sibling = null;
    }
  }
  function le(e2) {
    var t = e2.alternate !== null && e2.alternate.child === e2.child, n = 0, r = 0;
    if (t) for (var l = e2.child; l !== null; ) n |= l.lanes | l.childLanes, r |= l.subtreeFlags & 14680064, r |= l.flags & 14680064, l.return = e2, l = l.sibling;
    else for (l = e2.child; l !== null; ) n |= l.lanes | l.childLanes, r |= l.subtreeFlags, r |= l.flags, l.return = e2, l = l.sibling;
    return e2.subtreeFlags |= r, e2.childLanes = n, t;
  }
  function Zf(e2, t, n) {
    var r = t.pendingProps;
    switch (ko(t), t.tag) {
      case 2:
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return le(t), null;
      case 1:
        return me(t.type) && qr(), le(t), null;
      case 3:
        return r = t.stateNode, fn(), U(he), U(oe), zo(), r.pendingContext && (r.context = r.pendingContext, r.pendingContext = null), (e2 === null || e2.child === null) && (Sr(t) ? t.flags |= 4 : e2 === null || e2.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Oe !== null && (Yi(Oe), Oe = null))), Ui(e2, t), le(t), null;
      case 5:
        Po(t);
        var l = zt(bn.current);
        if (n = t.type, e2 !== null && t.stateNode != null) cc(e2, t, n, r, l), e2.ref !== t.ref && (t.flags |= 512, t.flags |= 2097152);
        else {
          if (!r) {
            if (t.stateNode === null) throw Error(x(166));
            return le(t), null;
          }
          if (e2 = zt($e.current), Sr(t)) {
            r = t.stateNode, n = t.type;
            var i = t.memoizedProps;
            switch (r[Be] = t, r[Zn] = i, e2 = (t.mode & 1) !== 0, n) {
              case "dialog":
                H("cancel", r), H("close", r);
                break;
              case "iframe":
              case "object":
              case "embed":
                H("load", r);
                break;
              case "video":
              case "audio":
                for (l = 0; l < Pn.length; l++) H(Pn[l], r);
                break;
              case "source":
                H("error", r);
                break;
              case "img":
              case "image":
              case "link":
                H("error", r), H("load", r);
                break;
              case "details":
                H("toggle", r);
                break;
              case "input":
                ia(r, i), H("invalid", r);
                break;
              case "select":
                r._wrapperState = { wasMultiple: !!i.multiple }, H("invalid", r);
                break;
              case "textarea":
                aa(r, i), H("invalid", r);
            }
            hi(n, i), l = null;
            for (var o in i) if (i.hasOwnProperty(o)) {
              var a = i[o];
              o === "children" ? typeof a == "string" ? r.textContent !== a && (i.suppressHydrationWarning !== true && xr(r.textContent, a, e2), l = ["children", a]) : typeof a == "number" && r.textContent !== "" + a && (i.suppressHydrationWarning !== true && xr(r.textContent, a, e2), l = ["children", "" + a]) : Un.hasOwnProperty(o) && a != null && o === "onScroll" && H("scroll", r);
            }
            switch (n) {
              case "input":
                fr(r), oa(r, i, true);
                break;
              case "textarea":
                fr(r), sa(r);
                break;
              case "select":
              case "option":
                break;
              default:
                typeof i.onClick == "function" && (r.onclick = Yr);
            }
            r = l, t.updateQueue = r, r !== null && (t.flags |= 4);
          } else {
            o = l.nodeType === 9 ? l : l.ownerDocument, e2 === "http://www.w3.org/1999/xhtml" && (e2 = Vs(n)), e2 === "http://www.w3.org/1999/xhtml" ? n === "script" ? (e2 = o.createElement("div"), e2.innerHTML = "<script><\/script>", e2 = e2.removeChild(e2.firstChild)) : typeof r.is == "string" ? e2 = o.createElement(n, { is: r.is }) : (e2 = o.createElement(n), n === "select" && (o = e2, r.multiple ? o.multiple = true : r.size && (o.size = r.size))) : e2 = o.createElementNS(e2, n), e2[Be] = t, e2[Zn] = r, uc(e2, t, false, false), t.stateNode = e2;
            e: {
              switch (o = mi(n, r), n) {
                case "dialog":
                  H("cancel", e2), H("close", e2), l = r;
                  break;
                case "iframe":
                case "object":
                case "embed":
                  H("load", e2), l = r;
                  break;
                case "video":
                case "audio":
                  for (l = 0; l < Pn.length; l++) H(Pn[l], e2);
                  l = r;
                  break;
                case "source":
                  H("error", e2), l = r;
                  break;
                case "img":
                case "image":
                case "link":
                  H("error", e2), H("load", e2), l = r;
                  break;
                case "details":
                  H("toggle", e2), l = r;
                  break;
                case "input":
                  ia(e2, r), l = ui(e2, r), H("invalid", e2);
                  break;
                case "option":
                  l = r;
                  break;
                case "select":
                  e2._wrapperState = { wasMultiple: !!r.multiple }, l = K({}, r, { value: void 0 }), H("invalid", e2);
                  break;
                case "textarea":
                  aa(e2, r), l = fi(e2, r), H("invalid", e2);
                  break;
                default:
                  l = r;
              }
              hi(n, l), a = l;
              for (i in a) if (a.hasOwnProperty(i)) {
                var s = a[i];
                i === "style" ? Bs(e2, s) : i === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, s != null && Hs(e2, s)) : i === "children" ? typeof s == "string" ? (n !== "textarea" || s !== "") && Bn(e2, s) : typeof s == "number" && Bn(e2, "" + s) : i !== "suppressContentEditableWarning" && i !== "suppressHydrationWarning" && i !== "autoFocus" && (Un.hasOwnProperty(i) ? s != null && i === "onScroll" && H("scroll", e2) : s != null && oo(e2, i, s, o));
              }
              switch (n) {
                case "input":
                  fr(e2), oa(e2, r, false);
                  break;
                case "textarea":
                  fr(e2), sa(e2);
                  break;
                case "option":
                  r.value != null && e2.setAttribute("value", "" + kt(r.value));
                  break;
                case "select":
                  e2.multiple = !!r.multiple, i = r.value, i != null ? en(e2, !!r.multiple, i, false) : r.defaultValue != null && en(e2, !!r.multiple, r.defaultValue, true);
                  break;
                default:
                  typeof l.onClick == "function" && (e2.onclick = Yr);
              }
              switch (n) {
                case "button":
                case "input":
                case "select":
                case "textarea":
                  r = !!r.autoFocus;
                  break e;
                case "img":
                  r = true;
                  break e;
                default:
                  r = false;
              }
            }
            r && (t.flags |= 4);
          }
          t.ref !== null && (t.flags |= 512, t.flags |= 2097152);
        }
        return le(t), null;
      case 6:
        if (e2 && t.stateNode != null) dc(e2, t, e2.memoizedProps, r);
        else {
          if (typeof r != "string" && t.stateNode === null) throw Error(x(166));
          if (n = zt(bn.current), zt($e.current), Sr(t)) {
            if (r = t.stateNode, n = t.memoizedProps, r[Be] = t, (i = r.nodeValue !== n) && (e2 = ke, e2 !== null)) switch (e2.tag) {
              case 3:
                xr(r.nodeValue, n, (e2.mode & 1) !== 0);
                break;
              case 5:
                e2.memoizedProps.suppressHydrationWarning !== true && xr(r.nodeValue, n, (e2.mode & 1) !== 0);
            }
            i && (t.flags |= 4);
          } else r = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(r), r[Be] = t, t.stateNode = r;
        }
        return le(t), null;
      case 13:
        if (U($), r = t.memoizedState, e2 === null || e2.memoizedState !== null && e2.memoizedState.dehydrated !== null) {
          if (B && Se !== null && t.mode & 1 && !(t.flags & 128)) Tu(), cn(), t.flags |= 98560, i = false;
          else if (i = Sr(t), r !== null && r.dehydrated !== null) {
            if (e2 === null) {
              if (!i) throw Error(x(318));
              if (i = t.memoizedState, i = i !== null ? i.dehydrated : null, !i) throw Error(x(317));
              i[Be] = t;
            } else cn(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
            le(t), i = false;
          } else Oe !== null && (Yi(Oe), Oe = null), i = true;
          if (!i) return t.flags & 65536 ? t : null;
        }
        return t.flags & 128 ? (t.lanes = n, t) : (r = r !== null, r !== (e2 !== null && e2.memoizedState !== null) && r && (t.child.flags |= 8192, t.mode & 1 && (e2 === null || $.current & 1 ? Z === 0 && (Z = 3) : Wo())), t.updateQueue !== null && (t.flags |= 4), le(t), null);
      case 4:
        return fn(), Ui(e2, t), e2 === null && Yn(t.stateNode.containerInfo), le(t), null;
      case 10:
        return _o(t.type._context), le(t), null;
      case 17:
        return me(t.type) && qr(), le(t), null;
      case 19:
        if (U($), i = t.memoizedState, i === null) return le(t), null;
        if (r = (t.flags & 128) !== 0, o = i.rendering, o === null) if (r) Cn(i, false);
        else {
          if (Z !== 0 || e2 !== null && e2.flags & 128) for (e2 = t.child; e2 !== null; ) {
            if (o = rl(e2), o !== null) {
              for (t.flags |= 128, Cn(i, false), r = o.updateQueue, r !== null && (t.updateQueue = r, t.flags |= 4), t.subtreeFlags = 0, r = n, n = t.child; n !== null; ) i = n, e2 = r, i.flags &= 14680066, o = i.alternate, o === null ? (i.childLanes = 0, i.lanes = e2, i.child = null, i.subtreeFlags = 0, i.memoizedProps = null, i.memoizedState = null, i.updateQueue = null, i.dependencies = null, i.stateNode = null) : (i.childLanes = o.childLanes, i.lanes = o.lanes, i.child = o.child, i.subtreeFlags = 0, i.deletions = null, i.memoizedProps = o.memoizedProps, i.memoizedState = o.memoizedState, i.updateQueue = o.updateQueue, i.type = o.type, e2 = o.dependencies, i.dependencies = e2 === null ? null : { lanes: e2.lanes, firstContext: e2.firstContext }), n = n.sibling;
              return D($, $.current & 1 | 2), t.child;
            }
            e2 = e2.sibling;
          }
          i.tail !== null && X() > hn && (t.flags |= 128, r = true, Cn(i, false), t.lanes = 4194304);
        }
        else {
          if (!r) if (e2 = rl(o), e2 !== null) {
            if (t.flags |= 128, r = true, n = e2.updateQueue, n !== null && (t.updateQueue = n, t.flags |= 4), Cn(i, true), i.tail === null && i.tailMode === "hidden" && !o.alternate && !B) return le(t), null;
          } else 2 * X() - i.renderingStartTime > hn && n !== 1073741824 && (t.flags |= 128, r = true, Cn(i, false), t.lanes = 4194304);
          i.isBackwards ? (o.sibling = t.child, t.child = o) : (n = i.last, n !== null ? n.sibling = o : t.child = o, i.last = o);
        }
        return i.tail !== null ? (t = i.tail, i.rendering = t, i.tail = t.sibling, i.renderingStartTime = X(), t.sibling = null, n = $.current, D($, r ? n & 1 | 2 : n & 1), t) : (le(t), null);
      case 22:
      case 23:
        return Bo(), r = t.memoizedState !== null, e2 !== null && e2.memoizedState !== null !== r && (t.flags |= 8192), r && t.mode & 1 ? xe & 1073741824 && (le(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : le(t), null;
      case 24:
        return null;
      case 25:
        return null;
    }
    throw Error(x(156, t.tag));
  }
  function Jf(e2, t) {
    switch (ko(t), t.tag) {
      case 1:
        return me(t.type) && qr(), e2 = t.flags, e2 & 65536 ? (t.flags = e2 & -65537 | 128, t) : null;
      case 3:
        return fn(), U(he), U(oe), zo(), e2 = t.flags, e2 & 65536 && !(e2 & 128) ? (t.flags = e2 & -65537 | 128, t) : null;
      case 5:
        return Po(t), null;
      case 13:
        if (U($), e2 = t.memoizedState, e2 !== null && e2.dehydrated !== null) {
          if (t.alternate === null) throw Error(x(340));
          cn();
        }
        return e2 = t.flags, e2 & 65536 ? (t.flags = e2 & -65537 | 128, t) : null;
      case 19:
        return U($), null;
      case 4:
        return fn(), null;
      case 10:
        return _o(t.type._context), null;
      case 22:
      case 23:
        return Bo(), null;
      case 24:
        return null;
      default:
        return null;
    }
  }
  var Er = false;
  var ie = false;
  var bf = typeof WeakSet == "function" ? WeakSet : Set;
  var N = null;
  function Jt(e2, t) {
    var n = e2.ref;
    if (n !== null) if (typeof n == "function") try {
      n(null);
    } catch (r) {
      G(e2, t, r);
    }
    else n.current = null;
  }
  function Bi(e2, t, n) {
    try {
      n();
    } catch (r) {
      G(e2, t, r);
    }
  }
  var Za = false;
  function ep(e2, t) {
    if (Ci = Kr, e2 = gu(), xo(e2)) {
      if ("selectionStart" in e2) var n = { start: e2.selectionStart, end: e2.selectionEnd };
      else e: {
        n = (n = e2.ownerDocument) && n.defaultView || window;
        var r = n.getSelection && n.getSelection();
        if (r && r.rangeCount !== 0) {
          n = r.anchorNode;
          var l = r.anchorOffset, i = r.focusNode;
          r = r.focusOffset;
          try {
            n.nodeType, i.nodeType;
          } catch (e3) {
            n = null;
            break e;
          }
          var o = 0, a = -1, s = -1, u = 0, h = 0, g = e2, f = null;
          t: for (; ; ) {
            for (var v; g !== n || l !== 0 && g.nodeType !== 3 || (a = o + l), g !== i || r !== 0 && g.nodeType !== 3 || (s = o + r), g.nodeType === 3 && (o += g.nodeValue.length), (v = g.firstChild) !== null; ) f = g, g = v;
            for (; ; ) {
              if (g === e2) break t;
              if (f === n && ++u === l && (a = o), f === i && ++h === r && (s = o), (v = g.nextSibling) !== null) break;
              g = f, f = g.parentNode;
            }
            g = v;
          }
          n = a === -1 || s === -1 ? null : { start: a, end: s };
        } else n = null;
      }
      n = n || { start: 0, end: 0 };
    } else n = null;
    for (_i = { focusedElem: e2, selectionRange: n }, Kr = false, N = t; N !== null; ) if (t = N, e2 = t.child, (t.subtreeFlags & 1028) !== 0 && e2 !== null) e2.return = t, N = e2;
    else for (; N !== null; ) {
      t = N;
      try {
        var m = t.alternate;
        if (t.flags & 1024) switch (t.tag) {
          case 0:
          case 11:
          case 15:
            break;
          case 1:
            if (m !== null) {
              var y = m.memoizedProps, M = m.memoizedState, d = t.stateNode, c = d.getSnapshotBeforeUpdate(t.elementType === t.type ? y : Ae(t.type, y), M);
              d.__reactInternalSnapshotBeforeUpdate = c;
            }
            break;
          case 3:
            var p = t.stateNode.containerInfo;
            p.nodeType === 1 ? p.textContent = "" : p.nodeType === 9 && p.documentElement && p.removeChild(p.documentElement);
            break;
          case 5:
          case 6:
          case 4:
          case 17:
            break;
          default:
            throw Error(x(163));
        }
      } catch (w) {
        G(t, t.return, w);
      }
      if (e2 = t.sibling, e2 !== null) {
        e2.return = t.return, N = e2;
        break;
      }
      N = t.return;
    }
    return m = Za, Za = false, m;
  }
  function Fn(e2, t, n) {
    var r = t.updateQueue;
    if (r = r !== null ? r.lastEffect : null, r !== null) {
      var l = r = r.next;
      do {
        if ((l.tag & e2) === e2) {
          var i = l.destroy;
          l.destroy = void 0, i !== void 0 && Bi(t, n, i);
        }
        l = l.next;
      } while (l !== r);
    }
  }
  function xl(e2, t) {
    if (t = t.updateQueue, t = t !== null ? t.lastEffect : null, t !== null) {
      var n = t = t.next;
      do {
        if ((n.tag & e2) === e2) {
          var r = n.create;
          n.destroy = r();
        }
        n = n.next;
      } while (n !== t);
    }
  }
  function Wi(e2) {
    var t = e2.ref;
    if (t !== null) {
      var n = e2.stateNode;
      switch (e2.tag) {
        case 5:
          e2 = n;
          break;
        default:
          e2 = n;
      }
      typeof t == "function" ? t(e2) : t.current = e2;
    }
  }
  function fc(e2) {
    var t = e2.alternate;
    t !== null && (e2.alternate = null, fc(t)), e2.child = null, e2.deletions = null, e2.sibling = null, e2.tag === 5 && (t = e2.stateNode, t !== null && (delete t[Be], delete t[Zn], delete t[Ti], delete t[Of], delete t[Ff])), e2.stateNode = null, e2.return = null, e2.dependencies = null, e2.memoizedProps = null, e2.memoizedState = null, e2.pendingProps = null, e2.stateNode = null, e2.updateQueue = null;
  }
  function pc(e2) {
    return e2.tag === 5 || e2.tag === 3 || e2.tag === 4;
  }
  function Ja(e2) {
    e: for (; ; ) {
      for (; e2.sibling === null; ) {
        if (e2.return === null || pc(e2.return)) return null;
        e2 = e2.return;
      }
      for (e2.sibling.return = e2.return, e2 = e2.sibling; e2.tag !== 5 && e2.tag !== 6 && e2.tag !== 18; ) {
        if (e2.flags & 2 || e2.child === null || e2.tag === 4) continue e;
        e2.child.return = e2, e2 = e2.child;
      }
      if (!(e2.flags & 2)) return e2.stateNode;
    }
  }
  function $i(e2, t, n) {
    var r = e2.tag;
    if (r === 5 || r === 6) e2 = e2.stateNode, t ? n.nodeType === 8 ? n.parentNode.insertBefore(e2, t) : n.insertBefore(e2, t) : (n.nodeType === 8 ? (t = n.parentNode, t.insertBefore(e2, n)) : (t = n, t.appendChild(e2)), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = Yr));
    else if (r !== 4 && (e2 = e2.child, e2 !== null)) for ($i(e2, t, n), e2 = e2.sibling; e2 !== null; ) $i(e2, t, n), e2 = e2.sibling;
  }
  function Qi(e2, t, n) {
    var r = e2.tag;
    if (r === 5 || r === 6) e2 = e2.stateNode, t ? n.insertBefore(e2, t) : n.appendChild(e2);
    else if (r !== 4 && (e2 = e2.child, e2 !== null)) for (Qi(e2, t, n), e2 = e2.sibling; e2 !== null; ) Qi(e2, t, n), e2 = e2.sibling;
  }
  var ee = null;
  var je = false;
  function at(e2, t, n) {
    for (n = n.child; n !== null; ) hc(e2, t, n), n = n.sibling;
  }
  function hc(e2, t, n) {
    if (We && typeof We.onCommitFiberUnmount == "function") try {
      We.onCommitFiberUnmount(fl, n);
    } catch (e3) {
    }
    switch (n.tag) {
      case 5:
        ie || Jt(n, t);
      case 6:
        var r = ee, l = je;
        ee = null, at(e2, t, n), ee = r, je = l, ee !== null && (je ? (e2 = ee, n = n.stateNode, e2.nodeType === 8 ? e2.parentNode.removeChild(n) : e2.removeChild(n)) : ee.removeChild(n.stateNode));
        break;
      case 18:
        ee !== null && (je ? (e2 = ee, n = n.stateNode, e2.nodeType === 8 ? Ql(e2.parentNode, n) : e2.nodeType === 1 && Ql(e2, n), Kn(e2)) : Ql(ee, n.stateNode));
        break;
      case 4:
        r = ee, l = je, ee = n.stateNode.containerInfo, je = true, at(e2, t, n), ee = r, je = l;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        if (!ie && (r = n.updateQueue, r !== null && (r = r.lastEffect, r !== null))) {
          l = r = r.next;
          do {
            var i = l, o = i.destroy;
            i = i.tag, o !== void 0 && (i & 2 || i & 4) && Bi(n, t, o), l = l.next;
          } while (l !== r);
        }
        at(e2, t, n);
        break;
      case 1:
        if (!ie && (Jt(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function")) try {
          r.props = n.memoizedProps, r.state = n.memoizedState, r.componentWillUnmount();
        } catch (a) {
          G(n, t, a);
        }
        at(e2, t, n);
        break;
      case 21:
        at(e2, t, n);
        break;
      case 22:
        n.mode & 1 ? (ie = (r = ie) || n.memoizedState !== null, at(e2, t, n), ie = r) : at(e2, t, n);
        break;
      default:
        at(e2, t, n);
    }
  }
  function ba(e2) {
    var t = e2.updateQueue;
    if (t !== null) {
      e2.updateQueue = null;
      var n = e2.stateNode;
      n === null && (n = e2.stateNode = new bf()), t.forEach(function(r) {
        var l = up.bind(null, e2, r);
        n.has(r) || (n.add(r), r.then(l, l));
      });
    }
  }
  function Ie(e2, t) {
    var n = t.deletions;
    if (n !== null) for (var r = 0; r < n.length; r++) {
      var l = n[r];
      try {
        var i = e2, o = t, a = o;
        e: for (; a !== null; ) {
          switch (a.tag) {
            case 5:
              ee = a.stateNode, je = false;
              break e;
            case 3:
              ee = a.stateNode.containerInfo, je = true;
              break e;
            case 4:
              ee = a.stateNode.containerInfo, je = true;
              break e;
          }
          a = a.return;
        }
        if (ee === null) throw Error(x(160));
        hc(i, o, l), ee = null, je = false;
        var s = l.alternate;
        s !== null && (s.return = null), l.return = null;
      } catch (u) {
        G(l, t, u);
      }
    }
    if (t.subtreeFlags & 12854) for (t = t.child; t !== null; ) mc(t, e2), t = t.sibling;
  }
  function mc(e2, t) {
    var n = e2.alternate, r = e2.flags;
    switch (e2.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (Ie(t, e2), He(e2), r & 4) {
          try {
            Fn(3, e2, e2.return), xl(3, e2);
          } catch (y) {
            G(e2, e2.return, y);
          }
          try {
            Fn(5, e2, e2.return);
          } catch (y) {
            G(e2, e2.return, y);
          }
        }
        break;
      case 1:
        Ie(t, e2), He(e2), r & 512 && n !== null && Jt(n, n.return);
        break;
      case 5:
        if (Ie(t, e2), He(e2), r & 512 && n !== null && Jt(n, n.return), e2.flags & 32) {
          var l = e2.stateNode;
          try {
            Bn(l, "");
          } catch (y) {
            G(e2, e2.return, y);
          }
        }
        if (r & 4 && (l = e2.stateNode, l != null)) {
          var i = e2.memoizedProps, o = n !== null ? n.memoizedProps : i, a = e2.type, s = e2.updateQueue;
          if (e2.updateQueue = null, s !== null) try {
            a === "input" && i.type === "radio" && i.name != null && Fs(l, i), mi(a, o);
            var u = mi(a, i);
            for (o = 0; o < s.length; o += 2) {
              var h = s[o], g = s[o + 1];
              h === "style" ? Bs(l, g) : h === "dangerouslySetInnerHTML" ? Hs(l, g) : h === "children" ? Bn(l, g) : oo(l, h, g, u);
            }
            switch (a) {
              case "input":
                ci(l, i);
                break;
              case "textarea":
                Ds(l, i);
                break;
              case "select":
                var f = l._wrapperState.wasMultiple;
                l._wrapperState.wasMultiple = !!i.multiple;
                var v = i.value;
                v != null ? en(l, !!i.multiple, v, false) : f !== !!i.multiple && (i.defaultValue != null ? en(l, !!i.multiple, i.defaultValue, true) : en(l, !!i.multiple, i.multiple ? [] : "", false));
            }
            l[Zn] = i;
          } catch (y) {
            G(e2, e2.return, y);
          }
        }
        break;
      case 6:
        if (Ie(t, e2), He(e2), r & 4) {
          if (e2.stateNode === null) throw Error(x(162));
          l = e2.stateNode, i = e2.memoizedProps;
          try {
            l.nodeValue = i;
          } catch (y) {
            G(e2, e2.return, y);
          }
        }
        break;
      case 3:
        if (Ie(t, e2), He(e2), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
          Kn(t.containerInfo);
        } catch (y) {
          G(e2, e2.return, y);
        }
        break;
      case 4:
        Ie(t, e2), He(e2);
        break;
      case 13:
        Ie(t, e2), He(e2), l = e2.child, l.flags & 8192 && (i = l.memoizedState !== null, l.stateNode.isHidden = i, !i || l.alternate !== null && l.alternate.memoizedState !== null || (Ho = X())), r & 4 && ba(e2);
        break;
      case 22:
        if (h = n !== null && n.memoizedState !== null, e2.mode & 1 ? (ie = (u = ie) || h, Ie(t, e2), ie = u) : Ie(t, e2), He(e2), r & 8192) {
          if (u = e2.memoizedState !== null, (e2.stateNode.isHidden = u) && !h && e2.mode & 1) for (N = e2, h = e2.child; h !== null; ) {
            for (g = N = h; N !== null; ) {
              switch (f = N, v = f.child, f.tag) {
                case 0:
                case 11:
                case 14:
                case 15:
                  Fn(4, f, f.return);
                  break;
                case 1:
                  Jt(f, f.return);
                  var m = f.stateNode;
                  if (typeof m.componentWillUnmount == "function") {
                    r = f, n = f.return;
                    try {
                      t = r, m.props = t.memoizedProps, m.state = t.memoizedState, m.componentWillUnmount();
                    } catch (y) {
                      G(r, n, y);
                    }
                  }
                  break;
                case 5:
                  Jt(f, f.return);
                  break;
                case 22:
                  if (f.memoizedState !== null) {
                    ts(g);
                    continue;
                  }
              }
              v !== null ? (v.return = f, N = v) : ts(g);
            }
            h = h.sibling;
          }
          e: for (h = null, g = e2; ; ) {
            if (g.tag === 5) {
              if (h === null) {
                h = g;
                try {
                  l = g.stateNode, u ? (i = l.style, typeof i.setProperty == "function" ? i.setProperty("display", "none", "important") : i.display = "none") : (a = g.stateNode, s = g.memoizedProps.style, o = s != null && s.hasOwnProperty("display") ? s.display : null, a.style.display = Us("display", o));
                } catch (y) {
                  G(e2, e2.return, y);
                }
              }
            } else if (g.tag === 6) {
              if (h === null) try {
                g.stateNode.nodeValue = u ? "" : g.memoizedProps;
              } catch (y) {
                G(e2, e2.return, y);
              }
            } else if ((g.tag !== 22 && g.tag !== 23 || g.memoizedState === null || g === e2) && g.child !== null) {
              g.child.return = g, g = g.child;
              continue;
            }
            if (g === e2) break e;
            for (; g.sibling === null; ) {
              if (g.return === null || g.return === e2) break e;
              h === g && (h = null), g = g.return;
            }
            h === g && (h = null), g.sibling.return = g.return, g = g.sibling;
          }
        }
        break;
      case 19:
        Ie(t, e2), He(e2), r & 4 && ba(e2);
        break;
      case 21:
        break;
      default:
        Ie(t, e2), He(e2);
    }
  }
  function He(e2) {
    var t = e2.flags;
    if (t & 2) {
      try {
        e: {
          for (var n = e2.return; n !== null; ) {
            if (pc(n)) {
              var r = n;
              break e;
            }
            n = n.return;
          }
          throw Error(x(160));
        }
        switch (r.tag) {
          case 5:
            var l = r.stateNode;
            r.flags & 32 && (Bn(l, ""), r.flags &= -33);
            var i = Ja(e2);
            Qi(e2, i, l);
            break;
          case 3:
          case 4:
            var o = r.stateNode.containerInfo, a = Ja(e2);
            $i(e2, a, o);
            break;
          default:
            throw Error(x(161));
        }
      } catch (s) {
        G(e2, e2.return, s);
      }
      e2.flags &= -3;
    }
    t & 4096 && (e2.flags &= -4097);
  }
  function tp(e2, t, n) {
    N = e2, gc(e2);
  }
  function gc(e2, t, n) {
    for (var r = (e2.mode & 1) !== 0; N !== null; ) {
      var l = N, i = l.child;
      if (l.tag === 22 && r) {
        var o = l.memoizedState !== null || Er;
        if (!o) {
          var a = l.alternate, s = a !== null && a.memoizedState !== null || ie;
          a = Er;
          var u = ie;
          if (Er = o, (ie = s) && !u) for (N = l; N !== null; ) o = N, s = o.child, o.tag === 22 && o.memoizedState !== null ? ns(l) : s !== null ? (s.return = o, N = s) : ns(l);
          for (; i !== null; ) N = i, gc(i), i = i.sibling;
          N = l, Er = a, ie = u;
        }
        es(e2);
      } else l.subtreeFlags & 8772 && i !== null ? (i.return = l, N = i) : es(e2);
    }
  }
  function es(e2) {
    for (; N !== null; ) {
      var t = N;
      if (t.flags & 8772) {
        var n = t.alternate;
        try {
          if (t.flags & 8772) switch (t.tag) {
            case 0:
            case 11:
            case 15:
              ie || xl(5, t);
              break;
            case 1:
              var r = t.stateNode;
              if (t.flags & 4 && !ie) if (n === null) r.componentDidMount();
              else {
                var l = t.elementType === t.type ? n.memoizedProps : Ae(t.type, n.memoizedProps);
                r.componentDidUpdate(l, n.memoizedState, r.__reactInternalSnapshotBeforeUpdate);
              }
              var i = t.updateQueue;
              i !== null && Da(t, i, r);
              break;
            case 3:
              var o = t.updateQueue;
              if (o !== null) {
                if (n = null, t.child !== null) switch (t.child.tag) {
                  case 5:
                    n = t.child.stateNode;
                    break;
                  case 1:
                    n = t.child.stateNode;
                }
                Da(t, o, n);
              }
              break;
            case 5:
              var a = t.stateNode;
              if (n === null && t.flags & 4) {
                n = a;
                var s = t.memoizedProps;
                switch (t.type) {
                  case "button":
                  case "input":
                  case "select":
                  case "textarea":
                    s.autoFocus && n.focus();
                    break;
                  case "img":
                    s.src && (n.src = s.src);
                }
              }
              break;
            case 6:
              break;
            case 4:
              break;
            case 12:
              break;
            case 13:
              if (t.memoizedState === null) {
                var u = t.alternate;
                if (u !== null) {
                  var h = u.memoizedState;
                  if (h !== null) {
                    var g = h.dehydrated;
                    g !== null && Kn(g);
                  }
                }
              }
              break;
            case 19:
            case 17:
            case 21:
            case 22:
            case 23:
            case 25:
              break;
            default:
              throw Error(x(163));
          }
          ie || t.flags & 512 && Wi(t);
        } catch (f) {
          G(t, t.return, f);
        }
      }
      if (t === e2) {
        N = null;
        break;
      }
      if (n = t.sibling, n !== null) {
        n.return = t.return, N = n;
        break;
      }
      N = t.return;
    }
  }
  function ts(e2) {
    for (; N !== null; ) {
      var t = N;
      if (t === e2) {
        N = null;
        break;
      }
      var n = t.sibling;
      if (n !== null) {
        n.return = t.return, N = n;
        break;
      }
      N = t.return;
    }
  }
  function ns(e2) {
    for (; N !== null; ) {
      var t = N;
      try {
        switch (t.tag) {
          case 0:
          case 11:
          case 15:
            var n = t.return;
            try {
              xl(4, t);
            } catch (s) {
              G(t, n, s);
            }
            break;
          case 1:
            var r = t.stateNode;
            if (typeof r.componentDidMount == "function") {
              var l = t.return;
              try {
                r.componentDidMount();
              } catch (s) {
                G(t, l, s);
              }
            }
            var i = t.return;
            try {
              Wi(t);
            } catch (s) {
              G(t, i, s);
            }
            break;
          case 5:
            var o = t.return;
            try {
              Wi(t);
            } catch (s) {
              G(t, o, s);
            }
        }
      } catch (s) {
        G(t, t.return, s);
      }
      if (t === e2) {
        N = null;
        break;
      }
      var a = t.sibling;
      if (a !== null) {
        a.return = t.return, N = a;
        break;
      }
      N = t.return;
    }
  }
  var np = Math.ceil;
  var ol = rt.ReactCurrentDispatcher;
  var Do = rt.ReactCurrentOwner;
  var Te = rt.ReactCurrentBatchConfig;
  var O = 0;
  var b = null;
  var Y = null;
  var te = 0;
  var xe = 0;
  var bt = Ct(0);
  var Z = 0;
  var rr = null;
  var Ft = 0;
  var Sl = 0;
  var Vo = 0;
  var Dn = null;
  var fe = null;
  var Ho = 0;
  var hn = 1 / 0;
  var Ke = null;
  var al = false;
  var Ki = null;
  var wt = null;
  var Cr = false;
  var pt = null;
  var sl = 0;
  var Vn = 0;
  var Gi = null;
  var Fr = -1;
  var Dr = 0;
  function se() {
    return O & 6 ? X() : Fr !== -1 ? Fr : Fr = X();
  }
  function xt(e2) {
    return e2.mode & 1 ? O & 2 && te !== 0 ? te & -te : Vf.transition !== null ? (Dr === 0 && (Dr = eu()), Dr) : (e2 = F, e2 !== 0 || (e2 = window.event, e2 = e2 === void 0 ? 16 : au(e2.type)), e2) : 1;
  }
  function De(e2, t, n, r) {
    if (50 < Vn) throw Vn = 0, Gi = null, Error(x(185));
    ir(e2, n, r), (!(O & 2) || e2 !== b) && (e2 === b && (!(O & 2) && (Sl |= n), Z === 4 && dt(e2, te)), ge(e2, r), n === 1 && O === 0 && !(t.mode & 1) && (hn = X() + 500, yl && _t()));
  }
  function ge(e2, t) {
    var n = e2.callbackNode;
    Dd(e2, t);
    var r = Qr(e2, e2 === b ? te : 0);
    if (r === 0) n !== null && da(n), e2.callbackNode = null, e2.callbackPriority = 0;
    else if (t = r & -r, e2.callbackPriority !== t) {
      if (n != null && da(n), t === 1) e2.tag === 0 ? Df(rs.bind(null, e2)) : _u(rs.bind(null, e2)), Af(function() {
        !(O & 6) && _t();
      }), n = null;
      else {
        switch (tu(r)) {
          case 1:
            n = fo;
            break;
          case 4:
            n = Js;
            break;
          case 16:
            n = $r;
            break;
          case 536870912:
            n = bs;
            break;
          default:
            n = $r;
        }
        n = Ec(n, yc.bind(null, e2));
      }
      e2.callbackPriority = t, e2.callbackNode = n;
    }
  }
  function yc(e2, t) {
    if (Fr = -1, Dr = 0, O & 6) throw Error(x(327));
    var n = e2.callbackNode;
    if (on() && e2.callbackNode !== n) return null;
    var r = Qr(e2, e2 === b ? te : 0);
    if (r === 0) return null;
    if (r & 30 || r & e2.expiredLanes || t) t = ul(e2, r);
    else {
      t = r;
      var l = O;
      O |= 2;
      var i = wc();
      (b !== e2 || te !== t) && (Ke = null, hn = X() + 500, Rt(e2, t));
      do
        try {
          ip();
          break;
        } catch (a) {
          vc(e2, a);
        }
      while (true);
      Co(), ol.current = i, O = l, Y !== null ? t = 0 : (b = null, te = 0, t = Z);
    }
    if (t !== 0) {
      if (t === 2 && (l = xi(e2), l !== 0 && (r = l, t = Xi(e2, l))), t === 1) throw n = rr, Rt(e2, 0), dt(e2, r), ge(e2, X()), n;
      if (t === 6) dt(e2, r);
      else {
        if (l = e2.current.alternate, !(r & 30) && !rp(l) && (t = ul(e2, r), t === 2 && (i = xi(e2), i !== 0 && (r = i, t = Xi(e2, i))), t === 1)) throw n = rr, Rt(e2, 0), dt(e2, r), ge(e2, X()), n;
        switch (e2.finishedWork = l, e2.finishedLanes = r, t) {
          case 0:
          case 1:
            throw Error(x(345));
          case 2:
            Nt(e2, fe, Ke);
            break;
          case 3:
            if (dt(e2, r), (r & 130023424) === r && (t = Ho + 500 - X(), 10 < t)) {
              if (Qr(e2, 0) !== 0) break;
              if (l = e2.suspendedLanes, (l & r) !== r) {
                se(), e2.pingedLanes |= e2.suspendedLanes & l;
                break;
              }
              e2.timeoutHandle = Ni(Nt.bind(null, e2, fe, Ke), t);
              break;
            }
            Nt(e2, fe, Ke);
            break;
          case 4:
            if (dt(e2, r), (r & 4194240) === r) break;
            for (t = e2.eventTimes, l = -1; 0 < r; ) {
              var o = 31 - Fe(r);
              i = 1 << o, o = t[o], o > l && (l = o), r &= ~i;
            }
            if (r = l, r = X() - r, r = (120 > r ? 120 : 480 > r ? 480 : 1080 > r ? 1080 : 1920 > r ? 1920 : 3e3 > r ? 3e3 : 4320 > r ? 4320 : 1960 * np(r / 1960)) - r, 10 < r) {
              e2.timeoutHandle = Ni(Nt.bind(null, e2, fe, Ke), r);
              break;
            }
            Nt(e2, fe, Ke);
            break;
          case 5:
            Nt(e2, fe, Ke);
            break;
          default:
            throw Error(x(329));
        }
      }
    }
    return ge(e2, X()), e2.callbackNode === n ? yc.bind(null, e2) : null;
  }
  function Xi(e2, t) {
    var n = Dn;
    return e2.current.memoizedState.isDehydrated && (Rt(e2, t).flags |= 256), e2 = ul(e2, t), e2 !== 2 && (t = fe, fe = n, t !== null && Yi(t)), e2;
  }
  function Yi(e2) {
    fe === null ? fe = e2 : fe.push.apply(fe, e2);
  }
  function rp(e2) {
    for (var t = e2; ; ) {
      if (t.flags & 16384) {
        var n = t.updateQueue;
        if (n !== null && (n = n.stores, n !== null)) for (var r = 0; r < n.length; r++) {
          var l = n[r], i = l.getSnapshot;
          l = l.value;
          try {
            if (!Ve(i(), l)) return false;
          } catch (e3) {
            return false;
          }
        }
      }
      if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
      else {
        if (t === e2) break;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === e2) return true;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    }
    return true;
  }
  function dt(e2, t) {
    for (t &= ~Vo, t &= ~Sl, e2.suspendedLanes |= t, e2.pingedLanes &= ~t, e2 = e2.expirationTimes; 0 < t; ) {
      var n = 31 - Fe(t), r = 1 << n;
      e2[n] = -1, t &= ~r;
    }
  }
  function rs(e2) {
    if (O & 6) throw Error(x(327));
    on();
    var t = Qr(e2, 0);
    if (!(t & 1)) return ge(e2, X()), null;
    var n = ul(e2, t);
    if (e2.tag !== 0 && n === 2) {
      var r = xi(e2);
      r !== 0 && (t = r, n = Xi(e2, r));
    }
    if (n === 1) throw n = rr, Rt(e2, 0), dt(e2, t), ge(e2, X()), n;
    if (n === 6) throw Error(x(345));
    return e2.finishedWork = e2.current.alternate, e2.finishedLanes = t, Nt(e2, fe, Ke), ge(e2, X()), null;
  }
  function Uo(e2, t) {
    var n = O;
    O |= 1;
    try {
      return e2(t);
    } finally {
      O = n, O === 0 && (hn = X() + 500, yl && _t());
    }
  }
  function Dt(e2) {
    pt !== null && pt.tag === 0 && !(O & 6) && on();
    var t = O;
    O |= 1;
    var n = Te.transition, r = F;
    try {
      if (Te.transition = null, F = 1, e2) return e2();
    } finally {
      F = r, Te.transition = n, O = t, !(O & 6) && _t();
    }
  }
  function Bo() {
    xe = bt.current, U(bt);
  }
  function Rt(e2, t) {
    e2.finishedWork = null, e2.finishedLanes = 0;
    var n = e2.timeoutHandle;
    if (n !== -1 && (e2.timeoutHandle = -1, If(n)), Y !== null) for (n = Y.return; n !== null; ) {
      var r = n;
      switch (ko(r), r.tag) {
        case 1:
          r = r.type.childContextTypes, r != null && qr();
          break;
        case 3:
          fn(), U(he), U(oe), zo();
          break;
        case 5:
          Po(r);
          break;
        case 4:
          fn();
          break;
        case 13:
          U($);
          break;
        case 19:
          U($);
          break;
        case 10:
          _o(r.type._context);
          break;
        case 22:
        case 23:
          Bo();
      }
      n = n.return;
    }
    if (b = e2, Y = e2 = St(e2.current, null), te = xe = t, Z = 0, rr = null, Vo = Sl = Ft = 0, fe = Dn = null, Pt !== null) {
      for (t = 0; t < Pt.length; t++) if (n = Pt[t], r = n.interleaved, r !== null) {
        n.interleaved = null;
        var l = r.next, i = n.pending;
        if (i !== null) {
          var o = i.next;
          i.next = l, r.next = o;
        }
        n.pending = r;
      }
      Pt = null;
    }
    return e2;
  }
  function vc(e2, t) {
    do {
      var n = Y;
      try {
        if (Co(), Ar.current = il, ll) {
          for (var r = Q.memoizedState; r !== null; ) {
            var l = r.queue;
            l !== null && (l.pending = null), r = r.next;
          }
          ll = false;
        }
        if (Ot = 0, J = q = Q = null, On = false, er = 0, Do.current = null, n === null || n.return === null) {
          Z = 1, rr = t, Y = null;
          break;
        }
        e: {
          var i = e2, o = n.return, a = n, s = t;
          if (t = te, a.flags |= 32768, s !== null && typeof s == "object" && typeof s.then == "function") {
            var u = s, h = a, g = h.tag;
            if (!(h.mode & 1) && (g === 0 || g === 11 || g === 15)) {
              var f = h.alternate;
              f ? (h.updateQueue = f.updateQueue, h.memoizedState = f.memoizedState, h.lanes = f.lanes) : (h.updateQueue = null, h.memoizedState = null);
            }
            var v = $a(o);
            if (v !== null) {
              v.flags &= -257, Qa(v, o, a, i, t), v.mode & 1 && Wa(i, u, t), t = v, s = u;
              var m = t.updateQueue;
              if (m === null) {
                var y = /* @__PURE__ */ new Set();
                y.add(s), t.updateQueue = y;
              } else m.add(s);
              break e;
            } else {
              if (!(t & 1)) {
                Wa(i, u, t), Wo();
                break e;
              }
              s = Error(x(426));
            }
          } else if (B && a.mode & 1) {
            var M = $a(o);
            if (M !== null) {
              !(M.flags & 65536) && (M.flags |= 256), Qa(M, o, a, i, t), Mo(pn(s, a));
              break e;
            }
          }
          i = s = pn(s, a), Z !== 4 && (Z = 2), Dn === null ? Dn = [i] : Dn.push(i), i = o;
          do {
            switch (i.tag) {
              case 3:
                i.flags |= 65536, t &= -t, i.lanes |= t;
                var d = tc(i, s, t);
                Fa(i, d);
                break e;
              case 1:
                a = s;
                var c = i.type, p = i.stateNode;
                if (!(i.flags & 128) && (typeof c.getDerivedStateFromError == "function" || p !== null && typeof p.componentDidCatch == "function" && (wt === null || !wt.has(p)))) {
                  i.flags |= 65536, t &= -t, i.lanes |= t;
                  var w = nc(i, a, t);
                  Fa(i, w);
                  break e;
                }
            }
            i = i.return;
          } while (i !== null);
        }
        Sc(n);
      } catch (C) {
        t = C, Y === n && n !== null && (Y = n = n.return);
        continue;
      }
      break;
    } while (true);
  }
  function wc() {
    var e2 = ol.current;
    return ol.current = il, e2 === null ? il : e2;
  }
  function Wo() {
    (Z === 0 || Z === 3 || Z === 2) && (Z = 4), b === null || !(Ft & 268435455) && !(Sl & 268435455) || dt(b, te);
  }
  function ul(e2, t) {
    var n = O;
    O |= 2;
    var r = wc();
    (b !== e2 || te !== t) && (Ke = null, Rt(e2, t));
    do
      try {
        lp();
        break;
      } catch (l) {
        vc(e2, l);
      }
    while (true);
    if (Co(), O = n, ol.current = r, Y !== null) throw Error(x(261));
    return b = null, te = 0, Z;
  }
  function lp() {
    for (; Y !== null; ) xc(Y);
  }
  function ip() {
    for (; Y !== null && !Td(); ) xc(Y);
  }
  function xc(e2) {
    var t = Mc(e2.alternate, e2, xe);
    e2.memoizedProps = e2.pendingProps, t === null ? Sc(e2) : Y = t, Do.current = null;
  }
  function Sc(e2) {
    var t = e2;
    do {
      var n = t.alternate;
      if (e2 = t.return, t.flags & 32768) {
        if (n = Jf(n, t), n !== null) {
          n.flags &= 32767, Y = n;
          return;
        }
        if (e2 !== null) e2.flags |= 32768, e2.subtreeFlags = 0, e2.deletions = null;
        else {
          Z = 6, Y = null;
          return;
        }
      } else if (n = Zf(n, t, xe), n !== null) {
        Y = n;
        return;
      }
      if (t = t.sibling, t !== null) {
        Y = t;
        return;
      }
      Y = t = e2;
    } while (t !== null);
    Z === 0 && (Z = 5);
  }
  function Nt(e2, t, n) {
    var r = F, l = Te.transition;
    try {
      Te.transition = null, F = 1, op(e2, t, n, r);
    } finally {
      Te.transition = l, F = r;
    }
    return null;
  }
  function op(e2, t, n, r) {
    do
      on();
    while (pt !== null);
    if (O & 6) throw Error(x(327));
    n = e2.finishedWork;
    var l = e2.finishedLanes;
    if (n === null) return null;
    if (e2.finishedWork = null, e2.finishedLanes = 0, n === e2.current) throw Error(x(177));
    e2.callbackNode = null, e2.callbackPriority = 0;
    var i = n.lanes | n.childLanes;
    if (Vd(e2, i), e2 === b && (Y = b = null, te = 0), !(n.subtreeFlags & 2064) && !(n.flags & 2064) || Cr || (Cr = true, Ec($r, function() {
      return on(), null;
    })), i = (n.flags & 15990) !== 0, n.subtreeFlags & 15990 || i) {
      i = Te.transition, Te.transition = null;
      var o = F;
      F = 1;
      var a = O;
      O |= 4, Do.current = null, ep(e2, n), mc(n, e2), _f(_i), Kr = !!Ci, _i = Ci = null, e2.current = n, tp(n), Pd(), O = a, F = o, Te.transition = i;
    } else e2.current = n;
    if (Cr && (Cr = false, pt = e2, sl = l), i = e2.pendingLanes, i === 0 && (wt = null), Id(n.stateNode), ge(e2, X()), t !== null) for (r = e2.onRecoverableError, n = 0; n < t.length; n++) l = t[n], r(l.value, { componentStack: l.stack, digest: l.digest });
    if (al) throw al = false, e2 = Ki, Ki = null, e2;
    return sl & 1 && e2.tag !== 0 && on(), i = e2.pendingLanes, i & 1 ? e2 === Gi ? Vn++ : (Vn = 0, Gi = e2) : Vn = 0, _t(), null;
  }
  function on() {
    if (pt !== null) {
      var e2 = tu(sl), t = Te.transition, n = F;
      try {
        if (Te.transition = null, F = 16 > e2 ? 16 : e2, pt === null) var r = false;
        else {
          if (e2 = pt, pt = null, sl = 0, O & 6) throw Error(x(331));
          var l = O;
          for (O |= 4, N = e2.current; N !== null; ) {
            var i = N, o = i.child;
            if (N.flags & 16) {
              var a = i.deletions;
              if (a !== null) {
                for (var s = 0; s < a.length; s++) {
                  var u = a[s];
                  for (N = u; N !== null; ) {
                    var h = N;
                    switch (h.tag) {
                      case 0:
                      case 11:
                      case 15:
                        Fn(8, h, i);
                    }
                    var g = h.child;
                    if (g !== null) g.return = h, N = g;
                    else for (; N !== null; ) {
                      h = N;
                      var f = h.sibling, v = h.return;
                      if (fc(h), h === u) {
                        N = null;
                        break;
                      }
                      if (f !== null) {
                        f.return = v, N = f;
                        break;
                      }
                      N = v;
                    }
                  }
                }
                var m = i.alternate;
                if (m !== null) {
                  var y = m.child;
                  if (y !== null) {
                    m.child = null;
                    do {
                      var M = y.sibling;
                      y.sibling = null, y = M;
                    } while (y !== null);
                  }
                }
                N = i;
              }
            }
            if (i.subtreeFlags & 2064 && o !== null) o.return = i, N = o;
            else e: for (; N !== null; ) {
              if (i = N, i.flags & 2048) switch (i.tag) {
                case 0:
                case 11:
                case 15:
                  Fn(9, i, i.return);
              }
              var d = i.sibling;
              if (d !== null) {
                d.return = i.return, N = d;
                break e;
              }
              N = i.return;
            }
          }
          var c = e2.current;
          for (N = c; N !== null; ) {
            o = N;
            var p = o.child;
            if (o.subtreeFlags & 2064 && p !== null) p.return = o, N = p;
            else e: for (o = c; N !== null; ) {
              if (a = N, a.flags & 2048) try {
                switch (a.tag) {
                  case 0:
                  case 11:
                  case 15:
                    xl(9, a);
                }
              } catch (C) {
                G(a, a.return, C);
              }
              if (a === o) {
                N = null;
                break e;
              }
              var w = a.sibling;
              if (w !== null) {
                w.return = a.return, N = w;
                break e;
              }
              N = a.return;
            }
          }
          if (O = l, _t(), We && typeof We.onPostCommitFiberRoot == "function") try {
            We.onPostCommitFiberRoot(fl, e2);
          } catch (e3) {
          }
          r = true;
        }
        return r;
      } finally {
        F = n, Te.transition = t;
      }
    }
    return false;
  }
  function ls(e2, t, n) {
    t = pn(n, t), t = tc(e2, t, 1), e2 = vt(e2, t, 1), t = se(), e2 !== null && (ir(e2, 1, t), ge(e2, t));
  }
  function G(e2, t, n) {
    if (e2.tag === 3) ls(e2, e2, n);
    else for (; t !== null; ) {
      if (t.tag === 3) {
        ls(t, e2, n);
        break;
      } else if (t.tag === 1) {
        var r = t.stateNode;
        if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (wt === null || !wt.has(r))) {
          e2 = pn(n, e2), e2 = nc(t, e2, 1), t = vt(t, e2, 1), e2 = se(), t !== null && (ir(t, 1, e2), ge(t, e2));
          break;
        }
      }
      t = t.return;
    }
  }
  function ap(e2, t, n) {
    var r = e2.pingCache;
    r !== null && r.delete(t), t = se(), e2.pingedLanes |= e2.suspendedLanes & n, b === e2 && (te & n) === n && (Z === 4 || Z === 3 && (te & 130023424) === te && 500 > X() - Ho ? Rt(e2, 0) : Vo |= n), ge(e2, t);
  }
  function kc(e2, t) {
    t === 0 && (e2.mode & 1 ? (t = mr, mr <<= 1, !(mr & 130023424) && (mr = 4194304)) : t = 1);
    var n = se();
    e2 = tt(e2, t), e2 !== null && (ir(e2, t, n), ge(e2, n));
  }
  function sp(e2) {
    var t = e2.memoizedState, n = 0;
    t !== null && (n = t.retryLane), kc(e2, n);
  }
  function up(e2, t) {
    var n = 0;
    switch (e2.tag) {
      case 13:
        var r = e2.stateNode, l = e2.memoizedState;
        l !== null && (n = l.retryLane);
        break;
      case 19:
        r = e2.stateNode;
        break;
      default:
        throw Error(x(314));
    }
    r !== null && r.delete(t), kc(e2, n);
  }
  var Mc;
  Mc = function(e2, t, n) {
    if (e2 !== null) if (e2.memoizedProps !== t.pendingProps || he.current) pe = true;
    else {
      if (!(e2.lanes & n) && !(t.flags & 128)) return pe = false, qf(e2, t, n);
      pe = !!(e2.flags & 131072);
    }
    else pe = false, B && t.flags & 1048576 && Lu(t, br, t.index);
    switch (t.lanes = 0, t.tag) {
      case 2:
        var r = t.type;
        Or(e2, t), e2 = t.pendingProps;
        var l = un(t, oe.current);
        ln(t, n), l = Io(null, t, r, e2, l, n);
        var i = Ao();
        return t.flags |= 1, typeof l == "object" && l !== null && typeof l.render == "function" && l.$$typeof === void 0 ? (t.tag = 1, t.memoizedState = null, t.updateQueue = null, me(r) ? (i = true, Zr(t)) : i = false, t.memoizedState = l.state !== null && l.state !== void 0 ? l.state : null, No(t), l.updater = wl, t.stateNode = l, l._reactInternals = t, ji(t, r, e2, n), t = Di(null, t, r, true, i, n)) : (t.tag = 0, B && i && So(t), ae(null, t, l, n), t = t.child), t;
      case 16:
        r = t.elementType;
        e: {
          switch (Or(e2, t), e2 = t.pendingProps, l = r._init, r = l(r._payload), t.type = r, l = t.tag = dp(r), e2 = Ae(r, e2), l) {
            case 0:
              t = Fi(null, t, r, e2, n);
              break e;
            case 1:
              t = Xa(null, t, r, e2, n);
              break e;
            case 11:
              t = Ka(null, t, r, e2, n);
              break e;
            case 14:
              t = Ga(null, t, r, Ae(r.type, e2), n);
              break e;
          }
          throw Error(x(306, r, ""));
        }
        return t;
      case 0:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : Ae(r, l), Fi(e2, t, r, l, n);
      case 1:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : Ae(r, l), Xa(e2, t, r, l, n);
      case 3:
        e: {
          if (oc(t), e2 === null) throw Error(x(387));
          r = t.pendingProps, i = t.memoizedState, l = i.element, Iu(e2, t), nl(t, r, null, n);
          var o = t.memoizedState;
          if (r = o.element, i.isDehydrated) if (i = { element: r, isDehydrated: false, cache: o.cache, pendingSuspenseBoundaries: o.pendingSuspenseBoundaries, transitions: o.transitions }, t.updateQueue.baseState = i, t.memoizedState = i, t.flags & 256) {
            l = pn(Error(x(423)), t), t = Ya(e2, t, r, n, l);
            break e;
          } else if (r !== l) {
            l = pn(Error(x(424)), t), t = Ya(e2, t, r, n, l);
            break e;
          } else for (Se = yt(t.stateNode.containerInfo.firstChild), ke = t, B = true, Oe = null, n = zu(t, null, r, n), t.child = n; n; ) n.flags = n.flags & -3 | 4096, n = n.sibling;
          else {
            if (cn(), r === l) {
              t = nt(e2, t, n);
              break e;
            }
            ae(e2, t, r, n);
          }
          t = t.child;
        }
        return t;
      case 5:
        return Au(t), e2 === null && Ri(t), r = t.type, l = t.pendingProps, i = e2 !== null ? e2.memoizedProps : null, o = l.children, Li(r, l) ? o = null : i !== null && Li(r, i) && (t.flags |= 32), ic(e2, t), ae(e2, t, o, n), t.child;
      case 6:
        return e2 === null && Ri(t), null;
      case 13:
        return ac(e2, t, n);
      case 4:
        return To(t, t.stateNode.containerInfo), r = t.pendingProps, e2 === null ? t.child = dn(t, null, r, n) : ae(e2, t, r, n), t.child;
      case 11:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : Ae(r, l), Ka(e2, t, r, l, n);
      case 7:
        return ae(e2, t, t.pendingProps, n), t.child;
      case 8:
        return ae(e2, t, t.pendingProps.children, n), t.child;
      case 12:
        return ae(e2, t, t.pendingProps.children, n), t.child;
      case 10:
        e: {
          if (r = t.type._context, l = t.pendingProps, i = t.memoizedProps, o = l.value, D(el, r._currentValue), r._currentValue = o, i !== null) if (Ve(i.value, o)) {
            if (i.children === l.children && !he.current) {
              t = nt(e2, t, n);
              break e;
            }
          } else for (i = t.child, i !== null && (i.return = t); i !== null; ) {
            var a = i.dependencies;
            if (a !== null) {
              o = i.child;
              for (var s = a.firstContext; s !== null; ) {
                if (s.context === r) {
                  if (i.tag === 1) {
                    s = qe(-1, n & -n), s.tag = 2;
                    var u = i.updateQueue;
                    if (u !== null) {
                      u = u.shared;
                      var h = u.pending;
                      h === null ? s.next = s : (s.next = h.next, h.next = s), u.pending = s;
                    }
                  }
                  i.lanes |= n, s = i.alternate, s !== null && (s.lanes |= n), Ii(i.return, n, t), a.lanes |= n;
                  break;
                }
                s = s.next;
              }
            } else if (i.tag === 10) o = i.type === t.type ? null : i.child;
            else if (i.tag === 18) {
              if (o = i.return, o === null) throw Error(x(341));
              o.lanes |= n, a = o.alternate, a !== null && (a.lanes |= n), Ii(o, n, t), o = i.sibling;
            } else o = i.child;
            if (o !== null) o.return = i;
            else for (o = i; o !== null; ) {
              if (o === t) {
                o = null;
                break;
              }
              if (i = o.sibling, i !== null) {
                i.return = o.return, o = i;
                break;
              }
              o = o.return;
            }
            i = o;
          }
          ae(e2, t, l.children, n), t = t.child;
        }
        return t;
      case 9:
        return l = t.type, r = t.pendingProps.children, ln(t, n), l = Pe(l), r = r(l), t.flags |= 1, ae(e2, t, r, n), t.child;
      case 14:
        return r = t.type, l = Ae(r, t.pendingProps), l = Ae(r.type, l), Ga(e2, t, r, l, n);
      case 15:
        return rc(e2, t, t.type, t.pendingProps, n);
      case 17:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : Ae(r, l), Or(e2, t), t.tag = 1, me(r) ? (e2 = true, Zr(t)) : e2 = false, ln(t, n), ec(t, r, l), ji(t, r, l, n), Di(null, t, r, true, e2, n);
      case 19:
        return sc(e2, t, n);
      case 22:
        return lc(e2, t, n);
    }
    throw Error(x(156, t.tag));
  };
  function Ec(e2, t) {
    return Zs(e2, t);
  }
  function cp(e2, t, n, r) {
    this.tag = e2, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function Ne(e2, t, n, r) {
    return new cp(e2, t, n, r);
  }
  function $o(e2) {
    return e2 = e2.prototype, !(!e2 || !e2.isReactComponent);
  }
  function dp(e2) {
    if (typeof e2 == "function") return $o(e2) ? 1 : 0;
    if (e2 != null) {
      if (e2 = e2.$$typeof, e2 === so) return 11;
      if (e2 === uo) return 14;
    }
    return 2;
  }
  function St(e2, t) {
    var n = e2.alternate;
    return n === null ? (n = Ne(e2.tag, t, e2.key, e2.mode), n.elementType = e2.elementType, n.type = e2.type, n.stateNode = e2.stateNode, n.alternate = e2, e2.alternate = n) : (n.pendingProps = t, n.type = e2.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e2.flags & 14680064, n.childLanes = e2.childLanes, n.lanes = e2.lanes, n.child = e2.child, n.memoizedProps = e2.memoizedProps, n.memoizedState = e2.memoizedState, n.updateQueue = e2.updateQueue, t = e2.dependencies, n.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }, n.sibling = e2.sibling, n.index = e2.index, n.ref = e2.ref, n;
  }
  function Vr(e2, t, n, r, l, i) {
    var o = 2;
    if (r = e2, typeof e2 == "function") $o(e2) && (o = 1);
    else if (typeof e2 == "string") o = 5;
    else e: switch (e2) {
      case Wt:
        return It(n.children, l, i, t);
      case ao:
        o = 8, l |= 8;
        break;
      case ii:
        return e2 = Ne(12, n, t, l | 2), e2.elementType = ii, e2.lanes = i, e2;
      case oi:
        return e2 = Ne(13, n, t, l), e2.elementType = oi, e2.lanes = i, e2;
      case ai:
        return e2 = Ne(19, n, t, l), e2.elementType = ai, e2.lanes = i, e2;
      case As:
        return kl(n, l, i, t);
      default:
        if (typeof e2 == "object" && e2 !== null) switch (e2.$$typeof) {
          case Rs:
            o = 10;
            break e;
          case Is:
            o = 9;
            break e;
          case so:
            o = 11;
            break e;
          case uo:
            o = 14;
            break e;
          case st:
            o = 16, r = null;
            break e;
        }
        throw Error(x(130, e2 == null ? e2 : typeof e2, ""));
    }
    return t = Ne(o, n, t, l), t.elementType = e2, t.type = r, t.lanes = i, t;
  }
  function It(e2, t, n, r) {
    return e2 = Ne(7, e2, r, t), e2.lanes = n, e2;
  }
  function kl(e2, t, n, r) {
    return e2 = Ne(22, e2, r, t), e2.elementType = As, e2.lanes = n, e2.stateNode = { isHidden: false }, e2;
  }
  function bl(e2, t, n) {
    return e2 = Ne(6, e2, null, t), e2.lanes = n, e2;
  }
  function ei(e2, t, n) {
    return t = Ne(4, e2.children !== null ? e2.children : [], e2.key, t), t.lanes = n, t.stateNode = { containerInfo: e2.containerInfo, pendingChildren: null, implementation: e2.implementation }, t;
  }
  function fp(e2, t, n, r, l) {
    this.tag = t, this.containerInfo = e2, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = Al(0), this.expirationTimes = Al(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = Al(0), this.identifierPrefix = r, this.onRecoverableError = l, this.mutableSourceEagerHydrationData = null;
  }
  function Qo(e2, t, n, r, l, i, o, a, s) {
    return e2 = new fp(e2, t, n, a, s), t === 1 ? (t = 1, i === true && (t |= 8)) : t = 0, i = Ne(3, null, null, t), e2.current = i, i.stateNode = e2, i.memoizedState = { element: r, isDehydrated: n, cache: null, transitions: null, pendingSuspenseBoundaries: null }, No(i), e2;
  }
  function pp(e2, t, n) {
    var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return { $$typeof: Bt, key: r == null ? null : "" + r, children: e2, containerInfo: t, implementation: n };
  }
  function Cc(e2) {
    if (!e2) return Mt;
    e2 = e2._reactInternals;
    e: {
      if (Ht(e2) !== e2 || e2.tag !== 1) throw Error(x(170));
      var t = e2;
      do {
        switch (t.tag) {
          case 3:
            t = t.stateNode.context;
            break e;
          case 1:
            if (me(t.type)) {
              t = t.stateNode.__reactInternalMemoizedMergedChildContext;
              break e;
            }
        }
        t = t.return;
      } while (t !== null);
      throw Error(x(171));
    }
    if (e2.tag === 1) {
      var n = e2.type;
      if (me(n)) return Cu(e2, n, t);
    }
    return t;
  }
  function _c(e2, t, n, r, l, i, o, a, s) {
    return e2 = Qo(n, r, true, e2, l, i, o, a, s), e2.context = Cc(null), n = e2.current, r = se(), l = xt(n), i = qe(r, l), i.callback = t != null ? t : null, vt(n, i, l), e2.current.lanes = l, ir(e2, l, r), ge(e2, r), e2;
  }
  function Ml(e2, t, n, r) {
    var l = t.current, i = se(), o = xt(l);
    return n = Cc(n), t.context === null ? t.context = n : t.pendingContext = n, t = qe(i, o), t.payload = { element: e2 }, r = r === void 0 ? null : r, r !== null && (t.callback = r), e2 = vt(l, t, o), e2 !== null && (De(e2, l, o, i), Ir(e2, l, o)), o;
  }
  function cl(e2) {
    if (e2 = e2.current, !e2.child) return null;
    switch (e2.child.tag) {
      case 5:
        return e2.child.stateNode;
      default:
        return e2.child.stateNode;
    }
  }
  function is(e2, t) {
    if (e2 = e2.memoizedState, e2 !== null && e2.dehydrated !== null) {
      var n = e2.retryLane;
      e2.retryLane = n !== 0 && n < t ? n : t;
    }
  }
  function Ko(e2, t) {
    is(e2, t), (e2 = e2.alternate) && is(e2, t);
  }
  function hp() {
    return null;
  }
  var Lc = typeof reportError == "function" ? reportError : function(e2) {
    console.error(e2);
  };
  function Go(e2) {
    this._internalRoot = e2;
  }
  El.prototype.render = Go.prototype.render = function(e2) {
    var t = this._internalRoot;
    if (t === null) throw Error(x(409));
    Ml(e2, t, null, null);
  };
  El.prototype.unmount = Go.prototype.unmount = function() {
    var e2 = this._internalRoot;
    if (e2 !== null) {
      this._internalRoot = null;
      var t = e2.containerInfo;
      Dt(function() {
        Ml(null, e2, null, null);
      }), t[et] = null;
    }
  };
  function El(e2) {
    this._internalRoot = e2;
  }
  El.prototype.unstable_scheduleHydration = function(e2) {
    if (e2) {
      var t = lu();
      e2 = { blockedOn: null, target: e2, priority: t };
      for (var n = 0; n < ct.length && t !== 0 && t < ct[n].priority; n++) ;
      ct.splice(n, 0, e2), n === 0 && ou(e2);
    }
  };
  function Xo(e2) {
    return !(!e2 || e2.nodeType !== 1 && e2.nodeType !== 9 && e2.nodeType !== 11);
  }
  function Cl(e2) {
    return !(!e2 || e2.nodeType !== 1 && e2.nodeType !== 9 && e2.nodeType !== 11 && (e2.nodeType !== 8 || e2.nodeValue !== " react-mount-point-unstable "));
  }
  function os() {
  }
  function mp(e2, t, n, r, l) {
    if (l) {
      if (typeof r == "function") {
        var i = r;
        r = function() {
          var u = cl(o);
          i.call(u);
        };
      }
      var o = _c(t, r, e2, 0, null, false, false, "", os);
      return e2._reactRootContainer = o, e2[et] = o.current, Yn(e2.nodeType === 8 ? e2.parentNode : e2), Dt(), o;
    }
    for (; l = e2.lastChild; ) e2.removeChild(l);
    if (typeof r == "function") {
      var a = r;
      r = function() {
        var u = cl(s);
        a.call(u);
      };
    }
    var s = Qo(e2, 0, false, null, null, false, false, "", os);
    return e2._reactRootContainer = s, e2[et] = s.current, Yn(e2.nodeType === 8 ? e2.parentNode : e2), Dt(function() {
      Ml(t, s, n, r);
    }), s;
  }
  function _l(e2, t, n, r, l) {
    var i = n._reactRootContainer;
    if (i) {
      var o = i;
      if (typeof l == "function") {
        var a = l;
        l = function() {
          var s = cl(o);
          a.call(s);
        };
      }
      Ml(t, o, e2, l);
    } else o = mp(n, t, e2, l, r);
    return cl(o);
  }
  nu = function(e2) {
    switch (e2.tag) {
      case 3:
        var t = e2.stateNode;
        if (t.current.memoizedState.isDehydrated) {
          var n = Tn(t.pendingLanes);
          n !== 0 && (po(t, n | 1), ge(t, X()), !(O & 6) && (hn = X() + 500, _t()));
        }
        break;
      case 13:
        Dt(function() {
          var r = tt(e2, 1);
          if (r !== null) {
            var l = se();
            De(r, e2, 1, l);
          }
        }), Ko(e2, 1);
    }
  };
  ho = function(e2) {
    if (e2.tag === 13) {
      var t = tt(e2, 134217728);
      if (t !== null) {
        var n = se();
        De(t, e2, 134217728, n);
      }
      Ko(e2, 134217728);
    }
  };
  ru = function(e2) {
    if (e2.tag === 13) {
      var t = xt(e2), n = tt(e2, t);
      if (n !== null) {
        var r = se();
        De(n, e2, t, r);
      }
      Ko(e2, t);
    }
  };
  lu = function() {
    return F;
  };
  iu = function(e2, t) {
    var n = F;
    try {
      return F = e2, t();
    } finally {
      F = n;
    }
  };
  yi = function(e2, t, n) {
    switch (t) {
      case "input":
        if (ci(e2, n), t = n.name, n.type === "radio" && t != null) {
          for (n = e2; n.parentNode; ) n = n.parentNode;
          for (n = n.querySelectorAll("input[name=" + JSON.stringify("" + t) + '][type="radio"]'), t = 0; t < n.length; t++) {
            var r = n[t];
            if (r !== e2 && r.form === e2.form) {
              var l = gl(r);
              if (!l) throw Error(x(90));
              Os(r), ci(r, l);
            }
          }
        }
        break;
      case "textarea":
        Ds(e2, n);
        break;
      case "select":
        t = n.value, t != null && en(e2, !!n.multiple, t, false);
    }
  };
  Qs = Uo;
  Ks = Dt;
  var gp = { usingClientEntryPoint: false, Events: [ar, Gt, gl, Ws, $s, Uo] };
  var _n = { findFiberByHostInstance: Tt, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" };
  var yp = { bundleType: _n.bundleType, version: _n.version, rendererPackageName: _n.rendererPackageName, rendererConfig: _n.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: rt.ReactCurrentDispatcher, findHostInstanceByFiber: function(e2) {
    return e2 = Ys(e2), e2 === null ? null : e2.stateNode;
  }, findFiberByHostInstance: _n.findFiberByHostInstance || hp, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.3.1-next-f1338f8080-20240426" };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    _r = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!_r.isDisabled && _r.supportsFiber) try {
      fl = _r.inject(yp), We = _r;
    } catch (e2) {
    }
  }
  var _r;
  Ee.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = gp;
  Ee.createPortal = function(e2, t) {
    var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!Xo(t)) throw Error(x(200));
    return pp(e2, t, null, n);
  };
  Ee.createRoot = function(e2, t) {
    if (!Xo(e2)) throw Error(x(299));
    var n = false, r = "", l = Lc;
    return t != null && (t.unstable_strictMode === true && (n = true), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onRecoverableError !== void 0 && (l = t.onRecoverableError)), t = Qo(e2, 1, false, null, null, n, false, r, l), e2[et] = t.current, Yn(e2.nodeType === 8 ? e2.parentNode : e2), new Go(t);
  };
  Ee.findDOMNode = function(e2) {
    if (e2 == null) return null;
    if (e2.nodeType === 1) return e2;
    var t = e2._reactInternals;
    if (t === void 0) throw typeof e2.render == "function" ? Error(x(188)) : (e2 = Object.keys(e2).join(","), Error(x(268, e2)));
    return e2 = Ys(t), e2 = e2 === null ? null : e2.stateNode, e2;
  };
  Ee.flushSync = function(e2) {
    return Dt(e2);
  };
  Ee.hydrate = function(e2, t, n) {
    if (!Cl(t)) throw Error(x(200));
    return _l(null, e2, t, true, n);
  };
  Ee.hydrateRoot = function(e2, t, n) {
    if (!Xo(e2)) throw Error(x(405));
    var r = n != null && n.hydratedSources || null, l = false, i = "", o = Lc;
    if (n != null && (n.unstable_strictMode === true && (l = true), n.identifierPrefix !== void 0 && (i = n.identifierPrefix), n.onRecoverableError !== void 0 && (o = n.onRecoverableError)), t = _c(t, null, e2, 1, n != null ? n : null, l, false, i, o), e2[et] = t.current, Yn(e2), r) for (e2 = 0; e2 < r.length; e2++) n = r[e2], l = n._getVersion, l = l(n._source), t.mutableSourceEagerHydrationData == null ? t.mutableSourceEagerHydrationData = [n, l] : t.mutableSourceEagerHydrationData.push(n, l);
    return new El(t);
  };
  Ee.render = function(e2, t, n) {
    if (!Cl(t)) throw Error(x(200));
    return _l(null, e2, t, false, n);
  };
  Ee.unmountComponentAtNode = function(e2) {
    if (!Cl(e2)) throw Error(x(40));
    return e2._reactRootContainer ? (Dt(function() {
      _l(null, null, e2, false, function() {
        e2._reactRootContainer = null, e2[et] = null;
      });
    }), true) : false;
  };
  Ee.unstable_batchedUpdates = Uo;
  Ee.unstable_renderSubtreeIntoContainer = function(e2, t, n, r) {
    if (!Cl(n)) throw Error(x(200));
    if (e2 == null || e2._reactInternals === void 0) throw Error(x(38));
    return _l(e2, t, n, false, r);
  };
  Ee.version = "18.3.1-next-f1338f8080-20240426";
  function Nc() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function")) try {
      __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Nc);
    } catch (e2) {
      console.error(e2);
    }
  }
  Nc(), Ns.exports = Ee;
  var vp = Ns.exports;
  var as = vp;
  ri.createRoot = as.createRoot, ri.hydrateRoot = as.hydrateRoot;
  var Tc = { exports: {} };
  var Ll = {};
  var wp = k;
  var xp = Symbol.for("react.element");
  var Sp = Symbol.for("react.fragment");
  var kp = Object.prototype.hasOwnProperty;
  var Mp = wp.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner;
  var Ep = { key: true, ref: true, __self: true, __source: true };
  function Pc(e2, t, n) {
    var r, l = {}, i = null, o = null;
    n !== void 0 && (i = "" + n), t.key !== void 0 && (i = "" + t.key), t.ref !== void 0 && (o = t.ref);
    for (r in t) kp.call(t, r) && !Ep.hasOwnProperty(r) && (l[r] = t[r]);
    if (e2 && e2.defaultProps) for (r in t = e2.defaultProps, t) l[r] === void 0 && (l[r] = t[r]);
    return { $$typeof: xp, type: e2, key: i, ref: o, props: l, _owner: Mp.current };
  }
  Ll.Fragment = Sp;
  Ll.jsx = Pc;
  Ll.jsxs = Pc;
  Tc.exports = Ll;
  var S = Tc.exports;
  var zc = { Monitor: '<rect width="20" height="14" x="2" y="3" rx="2"></rect><line x1="8" x2="16" y1="21" y2="21"></line><line x1="12" x2="12" y1="17" y2="21"></line>', Rocket: '<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"></path><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09"></path><path d="M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05"></path>', Lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>', Microchip: '<path d="M10 12h4"></path><path d="M10 17h4"></path><path d="M10 7h4"></path><path d="M18 12h2"></path><path d="M18 18h2"></path><path d="M18 6h2"></path><path d="M4 12h2"></path><path d="M4 18h2"></path><path d="M4 6h2"></path><rect x="6" y="2" width="12" height="20" rx="2"></rect>', ShieldAlert: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="M12 8v4"></path><path d="M12 16h.01"></path>', Network: '<rect x="16" y="16" width="6" height="6" rx="1"></rect><rect x="2" y="16" width="6" height="6" rx="1"></rect><rect x="9" y="2" width="6" height="6" rx="1"></rect><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"></path><path d="M12 12V8"></path>', Table: '<path d="M12 3v18"></path><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path>', History: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path>', Boxes: '<path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z"></path><path d="m7 16.5-4.74-2.85"></path><path d="m7 16.5 5-3"></path><path d="M7 16.5v5.17"></path><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z"></path><path d="m17 16.5-5-3"></path><path d="m17 16.5 4.74-2.85"></path><path d="M17 16.5v5.17"></path><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z"></path><path d="M12 8 7.26 5.15"></path><path d="m12 8 4.74-2.85"></path><path d="M12 13.5V8"></path>', Cpu: '<path d="M12 20v2"></path><path d="M12 2v2"></path><path d="M17 20v2"></path><path d="M17 2v2"></path><path d="M2 12h2"></path><path d="M2 17h2"></path><path d="M2 7h2"></path><path d="M20 12h2"></path><path d="M20 17h2"></path><path d="M20 7h2"></path><path d="M7 20v2"></path><path d="M7 2v2"></path><rect x="4" y="4" width="16" height="16" rx="2"></rect><rect x="8" y="8" width="8" height="8" rx="1"></rect>', Gamepad2: '<line x1="6" x2="10" y1="11" y2="11"></line><line x1="8" x2="8" y1="9" y2="13"></line><line x1="15" x2="15.01" y1="12" y2="12"></line><line x1="18" x2="18.01" y1="10" y2="10"></line><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"></path>', Keyboard: '<path d="M10 8h.01"></path><path d="M12 12h.01"></path><path d="M14 8h.01"></path><path d="M16 12h.01"></path><path d="M18 8h.01"></path><path d="M6 8h.01"></path><path d="M7 16h10"></path><path d="M8 12h.01"></path><rect width="20" height="16" x="2" y="4" rx="2"></rect>', Presentation: '<path d="M2 3h20"></path><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"></path><path d="m7 21 5-5 5 5"></path>', FolderTree: '<path d="M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"></path><path d="M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"></path><path d="M3 5a2 2 0 0 0 2 2h3"></path><path d="M3 3v13a2 2 0 0 0 2 2h3"></path>', Terminal: '<path d="M12 19h8"></path><path d="m4 17 6-6-6-6"></path>', Type: '<path d="M12 4v16"></path><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"></path><path d="M9 20h6"></path>', Hash: '<line x1="4" x2="20" y1="9" y2="9"></line><line x1="4" x2="20" y1="15" y2="15"></line><line x1="10" x2="8" y1="3" y2="21"></line><line x1="16" x2="14" y1="3" y2="21"></line>', FileSearch: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path><circle cx="11.5" cy="14.5" r="2.5"></circle><path d="M13.3 16.3 15 18"></path>', FileText: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>', Layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path>', Wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"></path>', Key: '<path d="m2 21 9.6-9.6"></path><path d="m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19"></path><circle cx="15.5" cy="7.5" r="5.5"></circle>', FlaskConical: '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"></path><path d="M6.453 15h11.094"></path><path d="M8.5 2h7"></path>', Link: '<path d="m11 6 1.5-1.5a5 5 0 018.415 3.51A5 5 0 0119.5 11.5L18 13"></path><path d="m13 18-1.5 1.5a5 5 0 01-8.415-3.51A5 5 0 014.5 12.5L6 11"></path><path d="m9 15 6-6"></path>', Blocks: '<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"></path><rect x="14" y="2" width="8" height="8" rx="1"></rect>', Code: '<path d="m16 18 6-6-6-6"></path><path d="m8 6-6 6 6 6"></path>', Workflow: '<rect width="8" height="8" x="3" y="3" rx="2"></rect><path d="M7 11v4a2 2 0 0 0 2 2h4"></path><rect width="8" height="8" x="13" y="13" rx="2"></rect>', GitMerge: '<circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M6 21V9a9 9 0 0 0 9 9"></path>', MemoryStick: '<path d="M12 12v-2"></path><path d="M12 18v-2"></path><path d="M16 12v-2"></path><path d="M16 18v-2"></path><path d="M2 11h1.5"></path><path d="M20 18v-2"></path><path d="M20.5 11H22"></path><path d="M4 18v-2"></path><path d="M8 12v-2"></path><path d="M8 18v-2"></path><rect x="2" y="6" width="20" height="10" rx="2"></rect>', FileCode: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path><path d="M10 12.5 8 15l2 2.5"></path><path d="m14 12.5 2 2.5-2 2.5"></path>', Clock: '<circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path>', Crosshair: '<circle cx="12" cy="12" r="10"></circle><line x1="22" x2="18" y1="12" y2="12"></line><line x1="6" x2="2" y1="12" y2="12"></line><line x1="12" x2="12" y1="6" y2="2"></line><line x1="12" x2="12" y1="22" y2="18"></line>', Target: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>', Box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path>', Package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path><path d="M12 22V12"></path><polyline points="3.29 7 12 12 20.71 7"></polyline><path d="m7.5 4.27 9 5.15"></path>', Bug: '<path d="M12 20v-9"></path><path d="M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z"></path><path d="M14.12 3.88 16 2"></path><path d="M21 21a4 4 0 0 0-3.81-4"></path><path d="M21 5a4 4 0 0 1-3.55 3.97"></path><path d="M22 13h-4"></path><path d="M3 21a4 4 0 0 1 3.81-4"></path><path d="M3 5a4 4 0 0 0 3.55 3.97"></path><path d="M6 13H2"></path><path d="m8 2 1.88 1.88"></path><path d="M9 7.13V6a3 3 0 1 1 6 0v1.13"></path>', Zap: '<path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"></path>', Search: '<path d="m21 21-4.34-4.34"></path><circle cx="11" cy="11" r="8"></circle>', Shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>', Activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"></path>', Database: '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14a9 3 0 0 0 18 0V5"></path><path d="M3 12a9 3 0 0 0 18 0"></path>', Folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>', Wifi: '<path d="M12 20h.01"></path><path d="M2 8.82a15 15 0 0 1 20 0"></path><path d="M5 12.859a10 10 0 0 1 14 0"></path><path d="M8.5 16.429a5 5 0 0 1 7 0"></path>', Siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"></path><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"></path><path d="M21 12h1"></path><path d="M18.5 4.5 18 5"></path><path d="M2 12h1"></path><path d="M12 2v1"></path><path d="m4.929 4.929.707.707"></path><path d="M12 12v6"></path>', MessageSquare: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"></path>', BookOpen: '<path d="M12 5v16"></path><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"></path>', Swords: '<path d="m13 19 6-6"></path><path d="M14.5 17.5 3.586 6.586A2 2 0 013 5.172V3h2.172a2 2 0 011.414.586L17.5 14.5"></path><path d="m14.828 6.172 2.586-2.586A2 2 0 0118.828 3H21v2.172a2 2 0 01-.586 1.414l-2.586 2.586"></path><path d="m16 16 4 4"></path><path d="m19 21 2-2"></path><path d="m5 14 4 4"></path><path d="m5 21-2-2"></path><path d="M7.5 16.5 4 20"></path>', Ghost: '<path d="M15 10v1"></path><path d="M7.528 20.472a1.6 1.6 0 012.277 0l1.057 1.056a1.6 1.6 0 002.276 0l1.057-1.056a1.6 1.6 0 012.277 0l1.114 1.114a1.4 1.4 0 002.414-1V10a8 8 0 00-16 0v10.586a1.4 1.4 0 002.414 1z"></path><path d="M9 10v1"></path>', Radar: '<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"></path><path d="M4 6h.01"></path><path d="M2.29 9.62a10 10 0 1 0 19.02-1.27"></path><path d="M16.24 7.76a6 6 0 1 0-8.01 8.91"></path><path d="M12 18h.01"></path><path d="M17.99 11.66a6 6 0 0 1-2.22 5.01"></path><circle cx="12" cy="12" r="2"></circle><path d="m13.41 10.59 5.66-5.66"></path>', Factory: '<path d="M12 16h.01"></path><path d="M16 16h.01"></path><path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"></path><path d="M8 16h.01"></path>', Server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"></rect><rect width="20" height="8" x="2" y="14" rx="2" ry="2"></rect><line x1="6" x2="6.01" y1="6" y2="6"></line><line x1="6" x2="6.01" y1="18" y2="18"></line>', Play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path>', List: '<path d="M3 5h.01"></path><path d="M3 12h.01"></path><path d="M3 19h.01"></path><path d="M8 5h13"></path><path d="M8 12h13"></path><path d="M8 19h13"></path>', Sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>', Moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path>', ChevronLeft: '<path d="m15 18-6-6 6-6"></path>', ChevronRight: '<path d="m9 18 6-6-6-6"></path>', ChevronDown: '<path d="m6 9 6 6 6-6"></path>', X: '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>', Settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></path><circle cx="12" cy="12" r="3"></circle>', Ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"></path><path d="m14.5 12.5 2-2"></path><path d="m11.5 9.5 2-2"></path><path d="m8.5 6.5 2-2"></path><path d="m17.5 15.5 2-2"></path>', RefreshCw: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path>', CircleCheck: '<circle cx="12" cy="12" r="10"></circle><path d="m16 9-5.5 5.5L8 12"></path>', CircleX: '<circle cx="12" cy="12" r="10"></circle><path d="m15 9-6 6"></path><path d="m9 9 6 6"></path>', Puzzle: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"></path>', Laptop: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"></path><path d="M20.054 15.987H3.946"></path>', ArrowRight: '<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path>', Lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6"></path><path d="M10 22h4"></path>', Sliders: '<path d="M10 8h4"></path><path d="M12 21v-9"></path><path d="M12 8V3"></path><path d="M17 16h4"></path><path d="M19 12V3"></path><path d="M19 21v-5"></path><path d="M3 14h4"></path><path d="M5 10V3"></path><path d="M5 21v-7"></path>', Tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"></path><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"></circle>', Wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"></path><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"></path>', Building: '<path d="M12 10h.01"></path><path d="M12 14h.01"></path><path d="M12 6h.01"></path><path d="M16 10h.01"></path><path d="M16 14h.01"></path><path d="M16 6h.01"></path><path d="M8 10h.01"></path><path d="M8 14h.01"></path><path d="M8 6h.01"></path><path d="M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"></path><rect x="4" y="2" width="16" height="20" rx="2"></rect>', Smartphone: '<rect x="6" y="2" width="12" height="20" rx="2" ry="2"></rect><path d="M12 18h.01"></path>', Globe: '<circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path>', LockKeyhole: '<circle cx="12" cy="16" r="1"></circle><rect x="3" y="10" width="18" height="12" rx="2"></rect><path d="M7 10V7a5 5 0 0 1 10 0v3"></path>', ShieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path>', ShieldX: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m14.5 9.5-5 5"></path><path d="m9.5 9.5 5 5"></path>', TriangleAlert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>', Skull: '<path d="m12.5 17-.5-1-.5 1z"></path><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"></path><circle cx="15" cy="12" r="1"></circle><circle cx="9" cy="12" r="1"></circle>', BarChart3: '<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path>', TrendingUp: '<path d="M16 7h6v6"></path><path d="m22 7-8.5 8.5-5-5L2 17"></path>', File: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path>', Radio: '<path d="M16.247 7.761a6 6 0 0 1 0 8.478"></path><path d="M19.075 4.933a10 10 0 0 1 0 14.134"></path><path d="M4.925 19.067a10 10 0 0 1 0-14.134"></path><path d="M7.753 16.239a6 6 0 0 1 0-8.478"></path><circle cx="12" cy="12" r="2"></circle>', Bot: '<path d="M12 8V4H8"></path><rect width="16" height="12" x="4" y="8" rx="2"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path>', Flame: '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"></path>', Coffee: '<path d="M10 2v2"></path><path d="M14 2v2"></path><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"></path><path d="M6 2v2"></path>', ArrowDown: '<path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path>', ArrowUp: '<path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path>', Mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"></path><rect x="2" y="4" width="20" height="16" rx="2"></rect>', User: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>', Users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><path d="M16 3.128a4 4 0 0 1 0 7.744"></path><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><circle cx="9" cy="7" r="4"></circle>', Router: '<rect width="20" height="8" x="2" y="14" rx="2"></rect><path d="M6.01 18H6"></path><path d="M10.01 18H10"></path><path d="M15 10v4"></path><path d="M17.84 7.17a4 4 0 0 0-5.66 0"></path><path d="M20.66 4.34a8 8 0 0 0-11.31 0"></path>', HardDrive: '<path d="M10 16h.01"></path><path d="M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path><path d="M21.946 12.013H2.054"></path><path d="M6 16h.01"></path>', Gauge: '<path d="m12 14 4-4"></path><path d="M3.34 19a10 10 0 1 1 17.32 0"></path>', Waves: '<path d="M2 12q2.5 2 5 0t5 0 5 0 5 0"></path><path d="M2 19q2.5 2 5 0t5 0 5 0 5 0"></path><path d="M2 5q2.5 2 5 0t5 0 5 0 5 0"></path>', Cable: '<path d="M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z"></path><path d="M17 21v-2"></path><path d="M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10"></path><path d="M21 21v-2"></path><path d="M3 5V3"></path><path d="M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z"></path><path d="M7 5V3"></path>', StepForward: '<path d="M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"></path><path d="M3 4v16"></path>', CircuitBoard: '<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M11 9h4a2 2 0 0 0 2-2V3"></path><circle cx="9" cy="9" r="2"></circle><path d="M7 21v-4a2 2 0 0 1 2-2h4"></path><circle cx="15" cy="15" r="2"></circle>', Fan: '<path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618z"></path><path d="M12 12v.01"></path>', Move: '<path d="M12 2v20"></path><path d="m15 19-3 3-3-3"></path><path d="m19 9 3 3-3 3"></path><path d="M2 12h20"></path><path d="m5 9-3 3 3 3"></path><path d="m9 5 3-3 3 3"></path>', Rotate3d: '<path d="m15.194 13.707 3.814 1.86-1.86 3.814"></path><path d="M16.47214 7.52786 A 5 10 0 1 0 13 21.79796"></path><path d="M21.79796 11 A 10 5 0 1 0 19 15.57071"></path>', Plus: '<path d="M5 12h14"></path><path d="M12 5v14"></path>', Minus: '<path d="M5 12h14"></path>', Scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"></path><path d="M17 3h2a2 2 0 0 1 2 2v2"></path><path d="M21 17v2a2 2 0 0 1-2 2h-2"></path><path d="M7 21H5a2 2 0 0 1-2-2v-2"></path>', Trophy: '<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"></path><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"></path><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"></path><path d="M4 22h16"></path><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"></path><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"></path>', PartyPopper: '<path d="M10 2.015a3 3 0 01.836 3.216"></path><path d="M14.53 8.849c0-.798.37-1.596 1.755-1.596 1.126 0 1.855-.515 1.855-1.684C18.153 2.948 20.6 2 22 2"></path><path d="M15 2h.01"></path><path d="M21 16h.01"></path><path d="M22 11.764a3 3 0 00-4.246.247"></path><path d="M22 7h.01"></path><path d="M3.828 15.828 8.13 20.13"></path><path d="m5.46 11.462 7.001 7"></path><path d="M6 3h.01"></path><path d="M6.591 8.465a1 1 0 011.585-.249l7.595 7.454a1 1 0 01-.341 1.646l-12.134 4.68A1 1 0 012 20.713L6.54 8.579z"></path>' };
  var qi = ["Monitor", "Rocket", "Lock", "Microchip", "ShieldAlert", "Network", "Table", "History", "Boxes", "Cpu", "Gamepad2", "Keyboard", "Presentation", "FolderTree", "Terminal", "Type", "Hash", "FileSearch", "FileText", "Layers", "Wrench", "Key", "FlaskConical", "Link", "Blocks", "Code", "Workflow", "GitMerge", "MemoryStick", "FileCode", "Clock", "Crosshair", "Target", "Box", "Package", "Bug", "Zap", "Search", "Shield", "Activity", "Database", "Folder", "Wifi", "Siren", "MessageSquare", "BookOpen", "Swords", "Ghost", "Radar", "Factory", "Server", "Play", "List", "Sun", "Moon", "ChevronLeft", "ChevronRight", "ChevronDown", "X", "Settings", "Ruler", "RefreshCw", "CircleCheck", "CircleX", "Puzzle", "Laptop", "ArrowRight", "Lightbulb", "Sliders", "Tag", "Wallet", "Building", "Smartphone", "Globe", "LockKeyhole", "ShieldCheck", "ShieldX", "TriangleAlert", "Skull", "BarChart3", "TrendingUp", "File", "Radio", "Bot", "Flame", "Coffee", "ArrowDown", "ArrowUp", "Mail", "User", "Users", "Router", "HardDrive", "Gauge", "Waves", "Cable", "StepForward", "CircuitBoard", "Fan", "Move", "Rotate3d", "Plus", "Minus", "Scan", "Trophy", "PartyPopper"];
  var Rc = "FileText";
  var Ic = {};
  for (let e2 = 0; e2 < qi.length; e2 += 1) Ic[qi[e2]] = true;
  function Ac(e2) {
    return e2 && Ic[e2] === true ? e2 : Rc;
  }
  function Ze(e2) {
    const t = e2.size === void 0 ? 16 : e2.size;
    return Hn.createElement("svg", { xmlns: "http://www.w3.org/2000/svg", width: t, height: t, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", className: e2.className, dangerouslySetInnerHTML: { __html: zc[Ac(e2.name)] || "" } });
  }
  var Yo = "/icons/brand.svg";
  function jc(e2, t) {
    const n = k.useRef(null), [r, l] = k.useState(e2), i = k.useRef(e2);
    return k.useLayoutEffect(() => {
      e2 && !r && l(true);
    }, [e2, r]), k.useEffect(() => {
      if (e2) return;
      const o = window.setTimeout(function() {
        l(false);
      }, t);
      return function() {
        window.clearTimeout(o);
      };
    }, [e2, t]), k.useLayoutEffect(() => {
      const o = n.current;
      if (!o) return;
      if (o.getAttribute("data-unfold") === "1") {
        const g = o.getBoundingClientRect().height;
        o.style.height = g + "px", o.offsetHeight, o.style.height = e2 ? o.scrollHeight + "px" : "0px";
      } else {
        if (o.setAttribute("data-unfold", "1"), e2 && i.current) {
          o.style.height = "auto";
          return;
        }
        o.style.height = "0px", o.offsetHeight, o.style.height = e2 ? o.scrollHeight + "px" : "0px";
      }
      if (!e2) return;
      let s = false;
      const u = function() {
        s || (s = true, o.style.height = "auto");
      }, h = window.setTimeout(u, t + 60);
      return o.addEventListener("transitionend", u, { once: true }), function() {
        window.clearTimeout(h), o.removeEventListener("transitionend", u), u();
      };
    }, [e2, r]), { ref: n, mounted: r };
  }
  var Oc = 260;
  function Fc(e2) {
    return e2.hasChildren ? S.jsx("button", { type: "button", className: "card__arrow", "aria-label": e2.expanded ? "收起 " + e2.label : "展开 " + e2.label, "aria-expanded": e2.expanded, title: e2.expanded ? "收起子目录" : "展开子目录", onClick: (t) => {
      t.stopPropagation(), e2.onToggle();
    }, children: S.jsx("span", { className: "card__arrow-icon" + (e2.expanded ? " card__arrow-icon--on" : ""), children: S.jsx(Ze, { name: "ChevronRight", size: 12 }) }) }) : S.jsx("span", { className: "card__arrow card__arrow--empty", "aria-hidden": "true" });
  }
  var Cp = k.memo(function e(t) {
    const n = t.node, r = t.expandedIds[n.id] === true, l = t.activeId === n.id, i = !!t.currentNodeId && t.currentNodeId === n.id, o = !n.openable, a = n.name + (n.description ? " · " + n.description : "") + (n.missingEntry ? "（页面文件不存在）" : o ? "（分组节点）" : ""), s = jc(r && n.hasChildren, Oc);
    return S.jsxs("div", { className: "tree-node", children: [S.jsxs("div", { className: "card card--node" + (l ? " card--open" : "") + (i ? " card--current" : "") + (o ? " card--disabled" : "") + (n.matched ? " card--match" : ""), title: a, children: [S.jsx("span", { className: "card__stripe" }), S.jsx(Fc, { hasChildren: n.hasChildren, expanded: r, label: n.name, onToggle: () => t.onToggle(n.id) }), S.jsxs("button", { type: "button", className: "card__main", onClick: () => {
      n.openable ? t.onOpen(n) : n.hasChildren && t.onToggle(n.id);
    }, tabIndex: o && !n.hasChildren ? -1 : 0, children: [S.jsx("span", { className: "card__icon", children: S.jsx(Ze, { name: n.hasChildren && !n.openable ? "FolderTree" : n.icon, size: 13 }) }), S.jsxs("span", { className: "card__body", children: [S.jsx("span", { className: "card__name", children: n.name }), n.description ? S.jsx("span", { className: "card__desc", children: n.description }) : null] })] })] }), s.mounted ? S.jsx("div", { className: "tree-children", ref: s.ref, children: n.children.map((u) => S.jsx(e, { node: u, activeId: t.activeId, currentNodeId: t.currentNodeId, expandedIds: t.expandedIds, onToggle: t.onToggle, onOpen: t.onOpen }, u.id)) }) : null] });
  });
  var _p = k.memo(function(t) {
    const n = t.item, r = t.expandedIds[n.id] === true, l = t.activeId === n.id, i = n.nodes.length > 0, o = n.src !== "", a = n.name + (n.description ? " · " + n.description : ""), s = jc(r && i, Oc);
    return S.jsxs("div", { className: "tree-item", children: [S.jsxs("div", { className: "card" + (l ? " card--open" : "") + (n.matched ? " card--match" : ""), title: a, children: [S.jsx("span", { className: "card__stripe" }), S.jsx(Fc, { hasChildren: i, expanded: r, label: n.name, onToggle: () => t.onToggle(n.id) }), S.jsxs("button", { type: "button", className: "card__main", onClick: () => {
      o ? t.onOpen(n) : i && t.onToggle(n.id);
    }, tabIndex: !o && !i ? -1 : 0, children: [S.jsx("span", { className: "card__icon", children: S.jsx(Ze, { name: n.icon, size: 15 }) }), S.jsxs("span", { className: "card__body", children: [S.jsx("span", { className: "card__name", children: n.name }), n.description ? S.jsx("span", { className: "card__desc", children: n.description }) : null] }), n.pageCount > 1 ? S.jsx("span", { className: "card__count", children: n.pageCount }) : null] })] }), s.mounted ? S.jsx("div", { className: "tree-children", ref: s.ref, children: n.nodes.map((u) => S.jsx(Cp, { node: u, activeId: t.activeId, currentNodeId: t.currentNodeId, expandedIds: t.expandedIds, onToggle: t.onToggle, onOpen: t.onOpen }, u.id)) }) : null] });
  });
  var Lp = k.memo(function(t) {
    const n = t.category;
    return S.jsxs("section", { className: "category", children: [S.jsxs("div", { className: "category__head", children: [S.jsxs("h2", { className: "category__title", children: [S.jsx("span", { className: "category__icon", children: S.jsx(Ze, { name: n.icon, size: 14 }) }), n.name] }), n.description ? S.jsx("p", { className: "category__desc", children: n.description }) : null] }), S.jsx("div", { className: "card-list", children: n.items.map((r) => S.jsx(_p, { item: r, activeId: t.activeId, currentNodeId: t.currentNodeId, expandedIds: t.expandedIds, onToggle: t.onToggle, onOpen: t.onOpen }, r.id)) })] });
  });
  function Np(e2) {
    const t = e2.keyword.trim() !== "";
    return S.jsx("aside", { className: "sidebar" + (e2.collapsed ? " sidebar--collapsed" : "") + (e2.drawerOpen ? " sidebar--open" : ""), children: S.jsxs("div", { className: "sidebar__scroll", children: [S.jsxs("header", { className: "sidebar__head", children: [S.jsxs("div", { className: "head-row", children: [S.jsxs("div", { className: "sidebar__brand", children: [S.jsx("img", { className: "brand-icon sidebar__brand-icon", src: Yo, alt: "", "aria-hidden": "true" }), S.jsxs("div", { className: "sidebar__titles", children: [S.jsx("h1", { className: "sidebar__title", children: "交互式课件" }), S.jsx("p", { className: "sidebar__subtitle", children: "实用工具导航" })] })] }), S.jsxs("div", { className: "tool-group", children: [S.jsx("button", { type: "button", className: "tool-btn", "data-theme-toggle": "", onClick: (n) => e2.onToggleTheme(n.currentTarget), title: e2.theme === "dark" ? "切换到白昼" : "切换到黑夜", "aria-label": e2.theme === "dark" ? "切换到白昼" : "切换到黑夜", children: S.jsxs("span", { className: "tool-btn__icons", "aria-hidden": "true", children: [S.jsx("span", { className: "tool-btn__icon" + (e2.theme === "light" ? " tool-btn__icon--on" : ""), children: S.jsx(Ze, { name: "Moon", size: 14 }) }), S.jsx("span", { className: "tool-btn__icon" + (e2.theme === "dark" ? " tool-btn__icon--on" : ""), children: S.jsx(Ze, { name: "Sun", size: 14 }) })] }) }), S.jsx("button", { type: "button", className: "tool-btn", onClick: e2.onCollapse, title: "收起导航栏", "aria-label": "收起导航栏", children: S.jsx(Ze, { name: "ChevronLeft", size: 14 }) })] })] }), S.jsx("div", { className: "sidebar__stat", children: t ? "检出 " + e2.matchCount + " 个课件 · " + e2.matchPages + " 个页面" : "共 " + e2.totalItems + " 个课件 · " + e2.totalPages + " 个页面" }), S.jsx("div", { className: "search", children: S.jsx("input", { type: "text", className: "search__input", value: e2.keyword, onChange: (n) => e2.onKeywordChange(n.target.value), placeholder: "搜索课件 / 章节...", spellCheck: false }) })] }), e2.categories.map((n) => S.jsx(Lp, { category: n, activeId: e2.activeId, currentNodeId: e2.currentNodeId, expandedIds: e2.expandedIds, onToggle: e2.onToggleNode, onOpen: e2.onOpen }, n.slug)), e2.categories.length === 0 ? S.jsx("p", { className: "empty-result", children: "没有相合的课件" }) : null] }) });
  }
  var Lr = 12;
  var Tp = 4;
  var ss = 160;
  function Pp() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function zp(e2) {
    const t = k.useRef(null), n = k.useRef({}), r = k.useRef(null), l = k.useRef(null), i = k.useRef(false), o = k.useRef(0), a = k.useRef(0), s = k.useRef(0), u = k.useCallback(function(m, y, M) {
      if (a.current && window.cancelAnimationFrame(a.current), s.current && window.clearTimeout(s.current), y === M || Pp()) {
        m.scrollLeft = M, a.current = 0;
        return;
      }
      const d = Date.now();
      function c() {
        const p = Math.min(1, (Date.now() - d) / ss), w = 1 - Math.pow(1 - p, 3);
        m.scrollLeft = y + (M - y) * w, p < 1 ? a.current = window.requestAnimationFrame(c) : a.current = 0;
      }
      a.current = window.requestAnimationFrame(c), s.current = window.setTimeout(function() {
        s.current = 0, Math.abs(m.scrollLeft - M) > 1 && (m.scrollLeft = M);
      }, ss + 80);
    }, []), h = k.useCallback(function(m) {
      const y = t.current, M = n.current[e2.activeId];
      if (!y || !M || y.clientWidth === 0) return;
      const d = y.getBoundingClientRect(), c = M.getBoundingClientRect(), p = c.left - d.left + y.scrollLeft, w = p + c.width, C = r.current === null ? y.scrollLeft : r.current, T = C + y.clientWidth;
      let E = C;
      if (p - Lr < C) E = p - Lr;
      else if (w + Lr > T) E = w + Lr - y.clientWidth;
      else return;
      const z = Math.max(0, y.scrollWidth - y.clientWidth);
      if (E = Math.max(0, Math.min(E, z)), Math.abs(E - y.scrollLeft) < 1) {
        r.current = E;
        return;
      }
      const V = y.scrollLeft;
      if (r.current = E, !m) {
        a.current && window.cancelAnimationFrame(a.current), s.current && window.clearTimeout(s.current), a.current = 0, s.current = 0, y.scrollLeft = E;
        return;
      }
      u(y, V, E);
    }, [e2.activeId, u]);
    k.useEffect(function() {
      const m = window.requestAnimationFrame(function() {
        h(true);
      });
      return function() {
        window.cancelAnimationFrame(m);
      };
    }, [h, e2.tabs.length]), k.useEffect(function() {
      const m = t.current;
      if (!m || typeof ResizeObserver > "u") return;
      let y = 0;
      const M = new ResizeObserver(function() {
        y || (y = window.requestAnimationFrame(function() {
          y = 0, h(false);
        }));
      });
      return M.observe(m), function() {
        y && window.cancelAnimationFrame(y), M.disconnect();
      };
    }, [h]), k.useEffect(function() {
      function m() {
        document.visibilityState === "visible" && h(false);
      }
      return document.addEventListener("visibilitychange", m), function() {
        document.removeEventListener("visibilitychange", m), a.current && window.cancelAnimationFrame(a.current);
      };
    }, [h]), k.useEffect(function() {
      const m = t.current;
      if (!m) return;
      function y() {
        const M = r.current;
        M !== null && Math.abs(m.scrollLeft - M) < 1 && (r.current = null);
      }
      return m.addEventListener("scroll", y, { passive: true }), function() {
        m.removeEventListener("scroll", y);
      };
    }, []), k.useEffect(function() {
      const m = t.current;
      if (!m) return;
      function y(M) {
        if (M.ctrlKey || m.scrollWidth <= m.clientWidth) return;
        const d = Math.abs(M.deltaX) > Math.abs(M.deltaY) ? M.deltaX : M.deltaY;
        d !== 0 && (M.preventDefault(), r.current = null, a.current && window.cancelAnimationFrame(a.current), a.current = 0, m.scrollLeft += d);
      }
      return m.addEventListener("wheel", y, { passive: false }), function() {
        m.removeEventListener("wheel", y);
      };
    }, []);
    const g = k.useCallback(function(m) {
      const y = t.current;
      y && (m.target.closest(".tab__close, .expand-btn") || m.pointerType === "mouse" && m.button !== 0 || (l.current = { pointerId: m.pointerId, startX: m.clientX, startLeft: y.scrollLeft, moved: false }, r.current = null, a.current && window.cancelAnimationFrame(a.current), a.current = 0));
    }, []), f = k.useCallback(function(m) {
      const y = t.current, M = l.current;
      if (!y || !M || M.pointerId !== m.pointerId || y.scrollWidth <= y.clientWidth) return;
      const d = m.clientX - M.startX;
      if (!(!M.moved && Math.abs(d) < Tp)) {
        if (!M.moved) {
          M.moved = true, y.classList.add("tabbar--dragging");
          try {
            y.setPointerCapture(m.pointerId);
          } catch (e3) {
          }
        }
        y.scrollLeft = M.startLeft - d;
      }
    }, []), v = k.useCallback(function(m) {
      const y = t.current, M = l.current;
      if (!(!y || !M || M.pointerId !== m.pointerId)) {
        if (M.moved) {
          y.classList.remove("tabbar--dragging"), i.current = true, o.current && window.clearTimeout(o.current), o.current = window.setTimeout(function() {
            o.current = 0, i.current = false;
          }, 120);
          try {
            y.releasePointerCapture(m.pointerId);
          } catch (e3) {
          }
        }
        l.current = null;
      }
    }, []);
    return S.jsxs("div", { className: "tabbar", ref: t, onPointerDown: g, onPointerMove: f, onPointerUp: v, onPointerCancel: v, onClickCapture: function(m) {
      i.current && (i.current = false, o.current && (window.clearTimeout(o.current), o.current = 0), m.stopPropagation(), m.preventDefault());
    }, children: [e2.collapsed ? S.jsx("button", { type: "button", className: "expand-btn", onClick: e2.onExpand, title: "展开导航栏", "aria-label": "展开导航栏", children: S.jsx(Ze, { name: e2.narrow ? "List" : "ChevronRight", size: 14 }) }) : null, e2.tabs.map((m) => {
      const y = m.id === e2.activeId;
      return S.jsxs("div", { ref: (M) => {
        n.current[m.id] = M;
      }, className: "tab" + (y ? " tab--active" : ""), title: m.title, onClick: () => e2.onActivate(m.id), children: [S.jsx("span", { className: "tab__title", children: m.title }), m.closable ? S.jsx("button", { type: "button", className: "tab__close", "aria-label": "关闭标签页", onClick: (M) => {
        M.stopPropagation(), e2.onClose(m.id);
      }, children: S.jsx(Ze, { name: "X", size: 11 }) }) : null] }, m.id);
    })] });
  }
  var us = 320;
  var Rp = 200;
  function Ip(e2) {
    const [t, n] = k.useState(false), [r, l] = k.useState(false), i = k.useRef(0), o = k.useRef([]);
    return k.useEffect(() => {
      function a() {
        for (let g = 0; g < o.current.length; g += 1) window.clearTimeout(o.current[g]);
        o.current = [];
      }
      if (a(), e2.visible) return i.current === 0 && (i.current = Date.now()), n(true), l(false), a;
      const s = i.current === 0 ? us : Date.now() - i.current, u = Math.max(0, us - s), h = window.setTimeout(function() {
        l(true);
        const g = window.setTimeout(function() {
          n(false), i.current = 0;
        }, Rp);
        o.current.push(g);
      }, u);
      return o.current.push(h), a;
    }, [e2.visible]), t ? S.jsxs("div", { className: "veil" + (r ? " veil--off" : " veil--on"), role: "status", "aria-label": "正在加载课件", children: [S.jsx("span", { className: "veil__mark", "aria-hidden": "true", children: S.jsx("img", { className: "veil__logo", src: Yo, alt: "" }) }), S.jsx("span", { className: "veil__track", "aria-hidden": "true", children: S.jsx("span", { className: "veil__runner" }) }), S.jsx("span", { className: "veil__words", "aria-hidden": "true", children: S.jsxs("span", { className: "veil__words-inner", children: [S.jsx("span", { children: "等待响应中" }), S.jsx("span", { children: "加载资源中" }), S.jsx("span", { children: "页面渲染中" })] }) })] }) : null;
  }
  var Ap = 6;
  var jp = 1200;
  var Op = 15e3;
  function ti(e2, t) {
    if (e2[t] === true) return e2;
    const n = {};
    for (const r in e2) n[r] = e2[r];
    return n[t] = true, n;
  }
  function Fp(e2) {
    const [t, n] = k.useState(function() {
      return e2.tabs.map(function(f) {
        return f.id;
      });
    }), [r, l] = k.useState({}), [i, o] = k.useState({}), a = k.useRef({}), s = k.useRef({}), u = k.useCallback(function(f, v) {
      const m = s.current[f];
      m !== void 0 && (window.clearTimeout(m), delete s.current[f]);
      const y = a.current[f];
      y !== void 0 && (window.clearTimeout(y), delete a.current[f]), v && l(function(M) {
        return ti(M, f);
      }), o(function(M) {
        return ti(M, f);
      });
    }, []);
    k.useEffect(function() {
      function f(v) {
        const m = v.data;
        if (!m || typeof m != "object" || m.type !== "goodstudy-ready") return;
        const y = v.source, M = document.querySelectorAll("iframe.stage__frame");
        let d = "";
        for (let c = 0; c < M.length; c += 1) {
          const p = M[c];
          p.contentWindow === y && (d = p.getAttribute("data-tab-id") || "");
        }
        d && u(d);
      }
      return window.addEventListener("message", f), function() {
        window.removeEventListener("message", f);
      };
    }, [u]), k.useEffect(function() {
      const f = a.current, v = s.current;
      return function() {
        for (const m in f) window.clearTimeout(f[m]);
        for (const m in v) window.clearTimeout(v[m]);
      };
    }, []), k.useEffect(() => {
      n(function(f) {
        const v = [];
        for (let m = 0; m < f.length; m += 1) {
          const y = f[m];
          if (y === e2.activeId) continue;
          let M = false;
          for (let d = 0; d < e2.tabs.length; d += 1) if (e2.tabs[d].id === y) {
            M = true;
            break;
          }
          M && v.push(y);
        }
        for (v.push(e2.activeId); v.length > Ap; ) v.shift();
        return v;
      });
    }, [e2.activeId, e2.tabs]), k.useEffect(() => {
      l(function(f) {
        let v = false;
        const m = {};
        for (const y in f) t.indexOf(y) === -1 ? v = true : m[y] = f[y];
        return v ? m : f;
      }), o(function(f) {
        let v = false;
        const m = {};
        for (const y in f) t.indexOf(y) === -1 ? v = true : m[y] = f[y];
        return v ? m : f;
      });
      for (let f = 0; f < t.length; f += 1) {
        const v = t[f];
        s.current[v] === void 0 && (s.current[v] = window.setTimeout(function() {
          delete s.current[v], u(v, true);
        }, Op));
      }
      for (const f in s.current) t.indexOf(f) === -1 && (window.clearTimeout(s.current[f]), delete s.current[f]);
    }, [t, u]);
    const h = e2.tabs.filter(function(f) {
      return f.id === e2.activeId;
    })[0], g = !!h && !h.isHome && !(r[e2.activeId] === true && i[e2.activeId] === true);
    return S.jsxs("div", { className: "stage", children: [e2.tabs.map(function(f) {
      const v = f.id === e2.activeId;
      return f.isHome ? S.jsxs("div", { className: "welcome" + (v ? " welcome--active" : ""), children: [S.jsx("img", { className: "brand-icon welcome__logo", src: Yo, alt: "", "aria-hidden": "true" }), S.jsx("div", { className: "welcome__title", children: "交互式课件资源平台" }), S.jsxs("p", { className: "welcome__hint", children: ["从左侧选择一个课件开始", S.jsx("br", {}), "带箭头的课件可以展开章节，已打开的课件会留在标签栏"] })] }, f.id) : t.indexOf(f.id) === -1 ? null : S.jsx("iframe", { "data-tab-id": f.id, className: "stage__frame" + (v ? " stage__frame--active" : "") + (i[f.id] === true ? " stage__frame--ready" : ""), src: f.src, title: f.title, onLoad: (m) => {
        l(function(M) {
          return ti(M, f.id);
        }), a.current[f.id] === void 0 && (a.current[f.id] = window.setTimeout(function() {
          delete a.current[f.id], u(f.id, true);
        }, jp)), e2.onTabLoad && e2.onTabLoad(f.id);
        const y = m.currentTarget.contentWindow;
        if (y) try {
          y.postMessage({ type: "goodstudy-theme", theme: e2.theme }, "*");
        } catch (e3) {
        }
      } }, f.id);
    }), S.jsx(Ip, { visible: g })] });
  }
  var an = "is-theme-snap";
  var Dp = "theme-snap";
  var Vp = "courseware-reveal-force";
  var Hp = 420;
  var Up = "ease-in-out";
  var Dc = 120;
  var dl = ["--bg-main", "--bg-side", "--bg-cat", "--bg-card", "--bg-tab", "--bg-tabbar", "--bg-input", "--bg-btn", "--hover", "--border", "--border-strong", "--text", "--text-dim", "--text-faint", "--accent", "--accent-fill", "--accent-fg", "--accent-soft", "--tab-active", "--tab-active-fg", "--ok", "--ok-soft", "--warn", "--warn-soft", "--danger", "--danger-soft", "--info", "--info-soft", "--overlay", "--shadow-1", "--shadow-2"];
  var Je = null;
  var Zi = 0;
  function Bp() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function Wp() {
    try {
      const e2 = window.localStorage.getItem(Vp);
      if (e2 === "vt" || e2 === "legacy") return e2;
    } catch (e2) {
    }
    return null;
  }
  function $p(e2, t) {
    try {
      const n = getComputedStyle(document.documentElement).getPropertyValue(e2).trim(), r = parseInt(n, 10);
      return r > 0 ? r : t;
    } catch (e3) {
      return t;
    }
  }
  function Qp(e2, t) {
    try {
      return getComputedStyle(document.documentElement).getPropertyValue(e2).trim() || t;
    } catch (e3) {
      return t;
    }
  }
  function Vc(e2) {
    const t = window.innerWidth || document.documentElement.clientWidth || 0, n = window.innerHeight || document.documentElement.clientHeight || 0;
    let r = t / 2, l = n / 2;
    if (e2 && e2.getBoundingClientRect) {
      const a = e2.getBoundingClientRect();
      if (a.width >= 1 && a.height >= 1) {
        const s = a.left + a.width / 2, u = a.top + a.height / 2;
        s >= 0 && s <= t && u >= 0 && u <= n && (r = s, l = u);
      }
    }
    const i = Math.max(r, t - r), o = Math.max(l, n - l);
    return { x: r, y: l, radius: Math.sqrt(i * i + o * o) };
  }
  function Kp() {
    const e2 = getComputedStyle(document.documentElement), t = {};
    for (let n = 0; n < dl.length; n += 1) {
      const r = dl[n];
      t[r] = e2.getPropertyValue(r).trim();
    }
    return t;
  }
  function Gp(e2, t) {
    let n;
    try {
      n = e2.cloneNode(true);
    } catch (e3) {
      return null;
    }
    try {
      const r = n.querySelectorAll("[id]");
      for (let o = 0; o < r.length; o += 1) r[o].removeAttribute("id");
      n.removeAttribute("id");
      const l = n.querySelectorAll("a, button, input, select, textarea, [tabindex]");
      for (let o = 0; o < l.length; o += 1) l[o].setAttribute("tabindex", "-1");
      n.setAttribute("aria-hidden", "true"), n.classList.add(Dp);
      const i = n.querySelectorAll("iframe");
      for (let o = 0; o < i.length; o += 1) {
        const a = i[o], s = document.createElement("div");
        s.style.position = "absolute", s.style.top = "0", s.style.right = "0", s.style.bottom = "0", s.style.left = "0", s.style.backgroundColor = t["--bg-main"] || "transparent", a.parentNode && a.parentNode.replaceChild(s, a);
      }
      for (let o = 0; o < dl.length; o += 1) {
        const a = dl[o];
        t[a] && n.style.setProperty(a, t[a]);
      }
      return n;
    } catch (e3) {
      return null;
    }
  }
  function Xp(e2, t) {
    t.offsetHeight;
    const n = e2.querySelector(".sidebar__scroll"), r = t.querySelector(".sidebar__scroll");
    n && r && (r.scrollTop = n.scrollTop);
    const l = e2.querySelector(".tabbar"), i = t.querySelector(".tabbar");
    l && i && (i.scrollLeft = l.scrollLeft);
  }
  function Yp(e2) {
    e2.style.transition = "", e2.style.clipPath = "", e2.style.willChange = "", e2.style.position = "", e2.style.zIndex = "";
  }
  function qp(e2, t, n, r) {
    const l = document, i = l.startViewTransition;
    if (typeof i != "function") return false;
    const o = Vc(e2), a = document.documentElement;
    a.classList.add(an);
    let s;
    try {
      s = i.call(l, function() {
        t();
      });
    } catch (e3) {
      return a.classList.remove(an), false;
    }
    let u = false, h = 0;
    const g = function() {
      if (!u) {
        if (u = true, h !== 0 && (window.clearTimeout(h), h = 0), Je === g && (Je = null), s.skipTransition) try {
          s.skipTransition();
        } catch (e3) {
        }
        a.classList.remove(an);
      }
    };
    return Je = g, s.ready.then(function() {
      if (u) return;
      const f = [{ clipPath: "circle(0px at " + o.x + "px " + o.y + "px)" }, { clipPath: "circle(" + o.radius + "px at " + o.x + "px " + o.y + "px)" }], v = { duration: n, easing: r, pseudoElement: "::view-transition-new(root)" };
      try {
        a.animate(f, v).finished.then(g, g);
      } catch (e3) {
        g();
      }
    }).catch(g), s.finished.then(g, g), h = window.setTimeout(g, n + Dc), true;
  }
  function Zp(e2, t, n, r) {
    const l = document.querySelector(".layout");
    if (!l) {
      t();
      return;
    }
    const i = Vc(e2), o = document.documentElement;
    o.classList.add(an);
    const a = Kp(), s = Gp(l, a);
    if (!s) {
      o.classList.remove(an), t();
      return;
    }
    document.body.appendChild(s), Xp(l, s), l.style.position = "relative", l.style.zIndex = "9999";
    let u = 0, h = 0, g = false;
    const f = function(y) {
      y.propertyName === "clip-path" && v();
    }, v = function() {
      g || (g = true, u !== 0 && (window.cancelAnimationFrame(u), u = 0), h !== 0 && (window.clearTimeout(h), h = 0), window.removeEventListener("resize", v), l.removeEventListener("transitionend", f), Yp(l), s.parentNode && s.parentNode.removeChild(s), o.classList.remove(an), Je === v && (Je = null));
    };
    Je = v, window.addEventListener("resize", v), t(), l.style.clipPath = "circle(0px at " + i.x + "px " + i.y + "px)", l.style.willChange = "clip-path", l.offsetWidth;
    const m = Zi;
    u = window.requestAnimationFrame(function() {
      u = 0, !(g || m !== Zi) && (l.style.transition = "clip-path " + n + "ms " + r, l.style.clipPath = "circle(" + i.radius + "px at " + i.x + "px " + i.y + "px)");
    }), l.addEventListener("transitionend", f), h = window.setTimeout(v, n + Dc);
  }
  function cs(e2, t) {
    if (typeof document > "u" || !document.body) {
      t();
      return;
    }
    if (Bp()) {
      t();
      return;
    }
    if (Je !== null) {
      const a = Je;
      Je = null, a();
    }
    Zi += 1;
    const n = $p("--dur-4", Hp), r = Qp("--ease-reveal", Up);
    let l = false;
    const i = function() {
      l || (l = true, t());
    };
    Wp() !== "legacy" && typeof document.startViewTransition == "function" && qp(e2, i, n, r) || Zp(e2, i, n, r);
  }
  var Hc = "courseware-theme";
  function Jp() {
    const e2 = document.documentElement.getAttribute("data-theme");
    if (e2 === "dark" || e2 === "light") return e2;
    try {
      const t = localStorage.getItem(Hc);
      if (t === "dark" || t === "light") return t;
    } catch (e3) {
    }
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function ds(e2) {
    document.documentElement.setAttribute("data-theme", e2);
    try {
      localStorage.setItem(Hc, e2);
    } catch (e3) {
    }
    bp(e2);
  }
  function bp(e2) {
    const t = document.querySelector('meta[name="theme-color"]');
    t && t.setAttribute("content", e2 === "dark" ? "#181a1e" : "#ffffff");
  }
  function eh() {
    return document.querySelector("[data-theme-toggle]");
  }
  function th() {
    const [e2, t] = k.useState(Jp), n = k.useRef(e2);
    n.current = e2, k.useEffect(() => {
      ds(e2);
    }, [e2]);
    const r = k.useCallback((o) => {
      n.current = o, ds(o), t(o);
    }, []), l = k.useCallback((o) => {
      o !== "dark" && o !== "light" || o !== n.current && cs(eh(), function() {
        r(o);
      });
    }, [r]), i = k.useCallback((o) => {
      const a = n.current === "dark" ? "light" : "dark";
      cs(o || null, function() {
        r(a);
      });
    }, [r]);
    return { theme: e2, toggle: i, setTheme: l };
  }
  var Uc = "courseware-sidebar-collapsed";
  function nh(e2) {
    if (e2) return true;
    try {
      return localStorage.getItem(Uc) === "1";
    } catch (e3) {
      return false;
    }
  }
  function rh(e2) {
    const [t, n] = k.useState(function() {
      return nh(e2);
    });
    k.useEffect(function() {
      if (!e2) try {
        localStorage.setItem(Uc, t ? "1" : "0");
      } catch (e3) {
      }
    }, [t, e2]), k.useEffect(function() {
      e2 && n(true);
    }, [e2]);
    const r = k.useCallback(() => n(true), []), l = k.useCallback(() => n(false), []);
    return { collapsed: t, collapse: r, expand: l };
  }
  var Bc = "(max-width: 900px)";
  function lh() {
    return window.matchMedia ? window.matchMedia(Bc).matches : false;
  }
  function ih() {
    const [e2, t] = k.useState(lh);
    return k.useEffect(function() {
      if (!window.matchMedia) return;
      const n = window.matchMedia(Bc);
      function r(l) {
        t(l.matches);
      }
      return t(n.matches), typeof n.addEventListener == "function" ? (n.addEventListener("change", r), function() {
        n.removeEventListener("change", r);
      }) : (n.addListener(r), function() {
        n.removeListener(r);
      });
    }, []), e2;
  }
  var Wc = "goodstudy-expanded";
  function oh() {
    try {
      const e2 = localStorage.getItem(Wc);
      if (!e2) return {};
      const t = JSON.parse(e2), n = {};
      for (const r in t) t[r] === true && (n[r] = true);
      return n;
    } catch (e2) {
      return {};
    }
  }
  function fs(e2) {
    let t = 0;
    for (const n in e2) e2[n] === true && (t += 1);
    return t;
  }
  function ni(e2) {
    const t = e2.split("/"), n = [];
    for (let r = 2; r <= t.length; r += 1) n.push(t.slice(0, r).join("/"));
    return n;
  }
  function ah(e2, t) {
    return e2 === t || e2.indexOf(t + "/") === 0;
  }
  function ps(e2, t) {
    if (fs(e2) !== fs(t)) return false;
    for (const n in t) if (t[n] !== true || e2[n] !== true) return false;
    return true;
  }
  function sh() {
    const [e2, t] = k.useState(oh);
    k.useEffect(() => {
      try {
        localStorage.setItem(Wc, JSON.stringify(e2));
      } catch (e3) {
      }
    }, [e2]);
    const n = k.useCallback((a) => {
      t((s) => {
        if (s[a] === true) {
          const h = {};
          for (const g in s) s[g] === true && !ah(g, a) && (h[g] = true);
          return h;
        }
        const u = {};
        for (const h of ni(a)) u[h] = true;
        return u;
      });
    }, []), r = k.useCallback((a) => {
      t((s) => {
        const u = {};
        for (const h of ni(a)) u[h] = true;
        return ps(s, u) ? s : u;
      });
    }, []), l = k.useCallback((a) => {
      t((s) => {
        const u = ni(a), h = {};
        for (let g = 0; g < u.length - 1; g += 1) h[u[g]] = true;
        return ps(s, h) ? s : h;
      });
    }, []), i = k.useCallback((a) => {
      t((s) => {
        if (s[a] === true) return s;
        const u = {};
        for (const h in s) u[h] = s[h];
        return u[a] = true, u;
      });
    }, []), o = k.useCallback(() => t({}), []);
    return { manual: e2, toggle: n, expand: i, expandChain: r, focusLeaf: l, collapseAll: o };
  }
  var Hr = { id: "__home__", title: "首页", src: "", closable: false, isHome: true };
  function uh() {
    const [e2, t] = k.useState([Hr]), [n, r] = k.useState(Hr.id), l = k.useCallback((a) => {
      r(a);
    }, []), i = k.useCallback((a) => {
      e2.some((u) => u.id === a.id) || t(e2.concat([a])), r(a.id);
    }, [e2]), o = k.useCallback((a) => {
      const s = e2.findIndex((h) => h.id === a);
      if (s < 0 || !e2[s].closable) return;
      const u = e2.slice(0, s).concat(e2.slice(s + 1));
      if (t(u), n === a) {
        const h = u[Math.min(s, u.length - 1)];
        r(h ? h.id : Hr.id);
      }
    }, [e2, n]);
    return { tabs: e2, activeId: n, activate: l, open: i, close: o };
  }
  function hs(e2, t) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (zc[Ac(e2)] || "") + "</svg>";
  }
  function ch() {
    const e2 = { get(t, n) {
      return hs(t, typeof n == "number" ? n : 16);
    }, render(t) {
      const r = (t || document).querySelectorAll("[data-lucide]");
      let l = 0;
      for (let i = 0; i < r.length; i += 1) {
        const o = r[i];
        if (o.getAttribute("data-host-icons-done") === "1") continue;
        const a = o.getAttribute("data-lucide") || Rc, s = o.getAttribute("data-lucide-size"), u = s && parseInt(s, 10) || 16;
        o.innerHTML = hs(a, u), o.setAttribute("data-host-icons-done", "1"), l += 1;
      }
      return l;
    }, names: qi.slice() };
    window.HostIcons = e2;
  }
  var dh = [{ slug: "01-computer-basics", name: "计算机基础", description: "从发展史到命令行，建立对一台电脑的整体认知", icon: "Monitor", order: 1, items: [{ slug: "computerhistory", name: "计算机发展史", description: "四代技术演进与三条分类主线", icon: "History", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-overview", name: "总览：先分清第几代", anchor: "01-overview" }, { slug: "02-generations", name: "技术代际：四代演进", description: "点击四代卡片，观察核心器件与集成方式的变化。时期为大致范围，不同教材的分界可能略有差异。图片为图像模型生成的完整写实示意。", anchor: "02-generations" }, { slug: "03-fifth-generation", name: "第五代以后的争议", description: "前四代有公认的核心器件，第四代之后技术继续演进，但“代际边界”不再统一。", anchor: "03-fifth-generation" }, { slug: "04-three-axes", name: "三条分类主线", description: "点击按钮可高亮某一条分类轴。理解这一张图，后面的术语就不容易混淆。", anchor: "04-three-axes" }, { slug: "05-machine-atlas", name: "机器类型图鉴", description: "下面几类机器并非严格的一条“越来越高级”的现代等级链，但它们代表了不同历史定位和使用场景。", anchor: "05-machine-atlas" }, { slug: "06-server-role", name: "服务器是一种角色", anchor: "06-server-role" }, { slug: "07-mainframe-vs-super", name: "大型机 vs 超级计算机", description: "两者都常被叫“大机器”，但一个追求事务稳定，一个追求算力吞吐。点击切换两种视角。", anchor: "07-mainframe-vs-super" }, { slug: "08-misconceptions", name: "易错概念纠正", description: "正面是流传很广的说法，翻到背面看更严谨的表述。", anchor: "08-misconceptions" }, { slug: "09-classification-practice", name: "分类练习", description: "一个术语在本练习中按“最直接的教学归属”放入三条主线之一。", anchor: "09-classification-practice" }, { slug: "10-quiz", name: "课堂小测", description: "答题后立即显示解释。完成后看你的得分。", anchor: "10-quiz" }] }, { slug: "computer_components", name: "计算机组成部件", description: "教材模型到现代整机的三层认知", icon: "Boxes", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "00-overview", name: "三层认知地图", description: "这套课件只沿一条主线前进：先掌握传统教材为了教学而抽象出的结构，再看现代电脑实际如何实现，最后迁移到手机。所有易混淆概念都放在支线，不打断主线。", anchor: "00-overview" }, { slug: "01-textbook-system", name: "传统教材的计算机系统", description: "最经典的第一层抽象：计算机系统由硬件系统和软件系统组成。这个模型非常适合入门，但它是“功能抽象”，不是现代设备的完整物理拆机图。", anchor: "01-textbook-system" }, { slug: "02-four-parts", name: "四大部件与冯·诺依曼", anchor: "02-four-parts" }, { slug: "03-memory-system", name: "存储体系", anchor: "03-memory-system" }, { slug: "04-sram-dram-nand", name: "SRAM / DRAM / NAND", description: "这三种技术不是“谁更高级”的线性关系，而是设计目标不同：SRAM追求低延迟，DRAM追求容量与速度平衡，NAND追求非易失、大容量与低成本。", anchor: "04-sram-dram-nand" }, { slug: "05-modern-pc", name: "现代 PC 实际结构", description: "教材把计算机抽象成几类部件；现代 PC 则由多个处理器、控制器、存储器和高速互连共同工作。下面这个模型更接近真实机器。", anchor: "05-modern-pc" }, { slug: "06-gpu", name: "GPU 与显卡", description: "独立显卡可以粗略理解为“小型专用计算系统”：GPU + 显存 + 控制/供电/接口。它最初服务图形渲染，如今也广泛用于 AI、科学计算和视频处理。", anchor: "06-gpu" }, { slug: "07-dram-family", name: "DDR 家族", description: "DRAM 是存储技术大类；DDR、LPDDR、GDDR、HBM 是面向不同场景的具体组织与接口方案。不要把“DRAM”和“DDR”当成同一层级。", anchor: "07-dram-family" }, { slug: "08-smartphone", name: "手机 SoC", description: "手机不是“另一套计算机原理”，而是把更多部件集成在一颗 SoC 里，并更强调能效、共享内存和高度集成。", anchor: "08-smartphone" }, { slug: "09-synthesis", name: "一张图串起来", description: "如果这张图能在你脑中建立起来，前面大部分概念就不会再混。", anchor: "09-synthesis" }, { slug: "branches", name: "支线：常见混淆点", description: "主线之外的 11 个易混概念。每条都对应主线页面上的「支线」按钮。", anchor: "branches" }, { slug: "glossary", name: "术语速查", description: "搜索主线和支线中出现的核心术语。", anchor: "glossary" }, { slug: "10-selfcheck", name: "知识自测", description: "点击选项即可立即看到反馈。题目只考主线基础知识，不考支线细节。", anchor: "10-selfcheck" }] }, { slug: "hardware", name: "计算机硬件", description: "三维拆解，看清每个部件的作用", icon: "Cpu", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "computer_components_sorting", name: "组成部件重建练习", description: "拖拽重建整机结构", icon: "Gamepad2", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "keyboard", name: "打字小达人", description: "键盘闯关，从字母到汉字", icon: "Keyboard", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "gui", name: "窗口", description: "图形界面与对话框交互探索", icon: "Presentation", order: 6, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "filesystem", name: "Windows 文件系统", description: "盘符、目录与绝对相对路径", icon: "FolderTree", order: 7, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "course-intro", name: "课程导入：文件在哪里", description: "电脑中的文件按结构组织，文件系统负责管理，路径负责定位。", anchor: "course-intro" }, { slug: "fs-structure", name: "Windows 文件系统的基本结构", description: "目录可以包含子目录与文件，形成层级结构。", anchor: "fs-structure" }, { slug: "basic-terms", name: "盘符、根目录、文件夹与文件", description: "四个基本概念，先弄清再学路径。", anchor: "basic-terms" }, { slug: "path-concept", name: "什么是文件路径", description: "路径是描述位置的一串字符，说明如何从起点找到目标。", anchor: "path-concept" }, { slug: "absolute-path", name: "绝对路径：从固定起点开始", description: "Windows 的绝对路径从盘符开始，逐级写出目录。", anchor: "absolute-path" }, { slug: "explorer-practice", name: "跟着资源管理器找文件", description: "点击左侧目录，观察右侧内容变化，找到课程介绍.txt。", anchor: "explorer-practice" }, { slug: "relative-path", name: "相对路径：从当前位置出发", description: "不从盘符开始，而是从当前所在目录出发描述目标。", anchor: "relative-path" }, { slug: "dot-symbols", name: "理解 . 和 ..", description: "点表示当前目录，双点表示上一级目录。", anchor: "dot-symbols" }, { slug: "relative-demo", name: "当前位置不同，路径含义也不同", description: "先选位置，再选相对路径，看它最终指向哪里。", anchor: "relative-demo" }, { slug: "final-challenge", name: "综合挑战", description: "根据当前目录判断相对路径最终指向什么位置。", anchor: "final-challenge" }] }, { slug: "cmdweb", name: "命令行模拟练习", description: "虚拟 Windows 命令行与目录树", icon: "Terminal", order: 8, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "numberbase", name: "数制", description: "二进制、十进制、十六进制互转", icon: "Type", order: 9, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "same-number", name: "同一个数，换种方式看懂", description: "二进制、十进制、十六进制不是三个不同的数，而是同一数值的三种写法。", anchor: "same-number" }, { slug: "counting-rules", name: "进制，是一套计数规则", description: "基数决定有多少种数码，位权决定每个位置值多少。", anchor: "counting-rules" }, { slug: "sync-lab", name: "换一个数，三种表示一起变", description: "在任意一张卡片中输入，另外两张会同步更新。支持 0–65535 的非负整数。", anchor: "sync-lab" }, { slug: "weight-method", name: "权值法：把每一位的价值算清楚", description: "二进制、十六进制与十进制互转，都沿同一条思路：找位权，算贡献，再组合。", anchor: "weight-method" }, { slug: "nibble-bridge", name: "4 位一组，二进制与十六进制直接互译", description: "因为 16 = 2⁴，一个十六进制位恰好对应四个二进制位。组内只看 8、4、2、1。", anchor: "nibble-bridge" }, { slug: "practice", name: "六条路径，各练一次", description: "先想方法，再填答案；答错也会看到完整解析。", anchor: "practice" }] }, { slug: "ascii", name: "ASCII 字符集", description: "字符与编码的双向转换", icon: "Hash", order: 10, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "char-experiment", name: "每个字符都有自己的编号", description: "输入一个字符，看它的十进制、十六进制、八进制与二进制。计算机只认识 0 和 1，字符是靠编号存进去的。", anchor: "char-experiment" }, { slug: "char-map", name: "先建立一幅“字符地图”", description: "ASCII 是一份字符与整数之间的对照表。看见字符时查编号，看见编号时查字符，这就是编码与解码。", anchor: "char-map" }, { slug: "bidirectional", name: "编码与解码，互相验证", description: "左边把字符串拆成字符编号，右边把编号还原为字符串。", anchor: "bidirectional" }, { slug: "chinese-encoding", name: "超出 127，中文怎样存", description: "Unicode 负责给全世界的字符编号；UTF-8、UTF-16 负责把编号变成实际字节。GBK 是另一套常见的中文编码方案。", anchor: "chinese-encoding" }, { slug: "practice", name: "六道题，检查是否真的会了", description: "不用背完整张表。理解字符、码点、编码和字节之间的关系，就掌握了最重要的部分。", anchor: "practice" }] }, { slug: "bytecode", name: "HexView 文件查看器", description: "本地查看任意文件的十六进制", icon: "FileSearch", order: 11, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "mdeditor", name: "Markdown 编辑器", description: "离线 Markdown 实时预览", icon: "FileText", order: 12, hasLocalEntry: true, main: "index.html", mainMissing: false }] }, { slug: "02-tech-power", name: "科技强国", description: "从国防现代化到关键核心技术自主", icon: "Rocket", order: 2, items: [{ slug: "kjqgm", name: "科技强国", description: "国防现代化与核心技术攻关", icon: "Rocket", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "intro", name: "引言：这堂课讲什么", description: "阅兵、福建舰与芯片产业三条线索", anchor: "intro" }, { slug: "parade-2025", name: "2025 胜利日阅兵", description: "战略威慑武器与第五代战机家族", anchor: "parade-2025" }, { slug: "parade-history", name: "国防现代化发展历程", description: "2015、2019、2025 三次阅兵的技术脉络", anchor: "parade-history" }, { slug: "fujian-breakthrough", name: "福建舰：电磁弹射", description: "电磁弹射与阻拦系统的自主研制", anchor: "fujian-breakthrough" }, { slug: "fujian-capability", name: "电磁弹射优势与创新成果", description: "效率、适配性与完全自主知识产权", anchor: "fujian-capability" }, { slug: "fujian-timeline", name: "福建舰发展历程", description: "从下水到三型舰载机完成弹射训练", anchor: "fujian-timeline" }, { slug: "chip-turnaround", name: "芯片产业：转折", description: "2019 年断供触发的全方位封锁与多点突破", anchor: "chip-turnaround" }, { slug: "chip-achievements", name: "芯片产业的主要成就", description: "产业链布局、关键技术、市场份额三条战线", anchor: "chip-achievements" }, { slug: "chip-domains", name: "重点领域与产业数据", description: "CPU、存储、AI、模拟四条战线与四组数据", anchor: "chip-domains" }, { slug: "conclusion", name: "总结与启示", description: "自主创新、制度优势、人才与产业链协同", anchor: "conclusion" }] }, { slug: "chip", name: "芯片产业链", description: "设计、制造、封测到终端应用", icon: "Layers", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "overview", name: "产业链总览", description: "从设计到制造再到应用，六个环节与三条关键数据", anchor: "overview" }, { slug: "equipment", name: "制造设备", description: "光刻、刻蚀、薄膜沉积等精密设备与各自的厂商格局", anchor: "equipment" }, { slug: "materials", name: "材料供应", description: "硅片、光刻胶、靶材与特种气体化学品", anchor: "materials" }, { slug: "design", name: "芯片设计", description: "从需求分析到 GDSII 的九个阶段，以及 EDA 三家", anchor: "design" }, { slug: "manufacturing", name: "芯片制造", description: "六道主要工艺与四家晶圆代工厂", anchor: "manufacturing" }, { slug: "packaging", name: "封装测试", description: "传统封装与先进封装的区别，以及四家封测厂", anchor: "packaging" }, { slug: "applications", name: "终端应用", description: "手机、计算机、汽车电子、物联网与人工智能", anchor: "applications" }, { slug: "companies", name: "代表厂商", description: "六家贯穿产业链的龙头企业", anchor: "companies" }] }] }, { slug: "03-cryptography", name: "密码学基础", description: "从古典密写到国密算法与区块链", icon: "Lock", order: 3, items: [{ slug: "crypto", name: "密码学基础", description: "古典密写到现代密码体制", icon: "Lock", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "basics", name: "基本思想", description: "密码并不神秘：它系统地改变信息的表示方式。", anchor: "basics" }, { slug: "classical", name: "古典密码", description: "从纸笔时代的技巧，观察密钥、规则与弱点。", anchor: "classical" }, { slug: "analysis", name: "密码分析", description: "先自己尝试，再获取提示；每次破译都要说出理由。", anchor: "analysis" }, { slug: "modern", name: "现代密码", description: "比较密钥的角色，理解实际系统如何组合不同算法。", anchor: "modern" }, { slug: "commercial", name: "商用算法", description: "按用途认识 SM2、SM3、SM4 与 ZUC。", anchor: "commercial" }, { slug: "quiz", name: "总结自测", description: "即时反馈，允许重答；重点是说清每一个概念。", anchor: "quiz" }] }, { slug: "cryptoprac", name: "加解密实训指导", description: "CyberChef 逐步操作指引", icon: "BookOpen", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "sm2keygen", name: "SM2 密钥对生成器", description: "国密 sm2p256v1 密钥对生成", icon: "Key", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "CyberChef", name: "CyberChef", description: "离线加解密与编码工具箱", icon: "FlaskConical", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "hashintro", name: "哈希基础", description: "MD5、SHA 与 SM3 的指纹原理", icon: "Hash", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "s1", name: "哈希是什么", description: "一个输入、一个输出、不可逆、长度固定", anchor: "s1" }, { slug: "s2", name: "四大算法", description: "两位已退役，两位现役——选错算法，防线形同虚设", anchor: "s2" }, { slug: "s3", name: "计算流程", description: "填充 → 分块 → 迭代压缩 → 输出，四个算法共用同一副骨架", anchor: "s3" }, { slug: "s4", name: "哈希实验室", description: "四种算法实时计算 · 亲眼看到“雪崩效应”", anchor: "s4" }, { slug: "s5", name: "应用场景", description: "每个场景只以一种算法为例——算法不同，套路相通", anchor: "s5" }, { slug: "s6", name: "彩虹表原理", description: "指纹库里不存明文就安全了吗？——预计算攻击与盐的反击", anchor: "s6" }, { slug: "s7", name: "学完自测", description: "5 道题 · 单选 / 多选 / 排序", anchor: "s7" }] }, { slug: "blockchain", name: "区块链", description: "哈希链与工作量证明模拟", icon: "Blocks", order: 6, hasLocalEntry: true, main: "index.html", mainMissing: false }] }, { slug: "04-assembly", name: "汇编语言", description: "从 8086 实模式到 x64，看清内存与调用约定", icon: "Microchip", order: 4, items: [{ slug: "memlayoutdrag", name: "内存显示布局一", description: "拖拽理解内存分段布局", icon: "Layers", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "memlayout", name: "内存显示布局二", description: "分段的另一种呈现方式", icon: "Blocks", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "8086-basics", name: "8086 基础", description: "实模式寄存器与寻址方式", icon: "Cpu", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "intro", name: "认识 8086", description: "它是什么，为什么先学它", anchor: "intro" }, { slug: "registers", name: "寄存器", description: 'CPU 手边的"便签纸"', anchor: "registers" }, { slug: "addressing", name: "内存寻址", description: "段 × 16 + 偏移（招牌概念）", anchor: "addressing" }, { slug: "segments", name: "逻辑分段", description: '内存按"段"来组织', anchor: "segments" }, { slug: "run", name: "程序如何运行", description: "取指 → 执行 → IP 前进", anchor: "run" }, { slug: "quiz", name: "自测一下", description: "6 道题 · 点选项即看答案与解析", anchor: "quiz" }] }, { slug: "8086-to-x86", name: "x86 基础", description: "32 位寄存器与保护模式", icon: "Code", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "diff", name: "变了什么", description: "8086 实模式 vs x86-32 保护模式", anchor: "diff" }, { slug: "flat", name: "分段 → 平坦", description: "寻址方式怎么变了", anchor: "flat" }, { slug: "vm", name: "虚拟内存与进程", description: "每个进程一个“私有的 4GB”", anchor: "vm" }, { slug: "paging", name: "分页机制", description: "虚拟地址如何变成物理地址", anchor: "paging" }, { slug: "mmap", name: "内存映射", description: "EXE / DLL 怎么“住”进虚拟内存", anchor: "mmap" }, { slug: "quiz", name: "自测一下", description: "6 道题 · 点选项即看答案与解析", anchor: "quiz" }] }, { slug: "8086-to-x64", name: "x64 基础", description: "64 位扩展与新增寄存器", icon: "Microchip", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "generations", name: "三代总览", description: "8086 · x86-32 · x64 一次看清", anchor: "generations" }, { slug: "registers", name: "寄存器之变", description: "更宽，也更多", anchor: "registers" }, { slug: "address-space", name: "地址空间之变", description: "4GB → 天文数字", anchor: "address-space" }, { slug: "calling", name: "调用约定之变", description: "栈传参 → 寄存器传参", anchor: "calling" }, { slug: "compat", name: "兼容与不变", description: "老程序还能跑，老知识还能用", anchor: "compat" }, { slug: "quiz", name: "自测一下", description: "6 道题 · 点选项即看答案与解析", anchor: "quiz" }] }, { slug: "8086game", name: "8086 寓教于乐", description: "用游戏理解指令执行", icon: "Gamepad2", order: 6, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "8086functioncall", name: "8086 函数调用", description: "栈帧与参数传递过程", icon: "Workflow", order: 7, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "theory", name: "8086 函数调用堆栈原理", anchor: "theory" }, { slug: "demo", name: "分步观察栈帧", anchor: "demo" }] }, { slug: "x32functioncall", name: "x86 函数调用", description: "调用约定的差异对比", icon: "GitMerge", order: 8, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "theory", name: "函数调用堆栈原理", anchor: "theory" }, { slug: "demo", name: "分步观察栈帧", anchor: "demo" }] }, { slug: "memory", name: "内存操作", description: "寻址与读写指令演练", icon: "MemoryStick", order: 9, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "basics", name: "基础概念", description: "计算机的内存（RAM）就像是一排排的邮箱，每个邮箱都有一个唯一的编号（地址），并且可以存放一些东西（值）。", anchor: "basics" }, { slug: "memory", name: "变量与内存", description: "当我们在程序中声明变量时，计算机会在内存中分配空间来存储这些变量的值。", anchor: "memory" }, { slug: "lvalue-rvalue", name: "左值与右值", description: "在C语言中，表达式可以分为左值(lvalue)和右值(rvalue)。", anchor: "lvalue-rvalue" }, { slug: "pointers", name: "指针概念", description: "指针是一种特殊的变量，它存储的是另一个变量的内存地址，而不是直接的值。", anchor: "pointers" }, { slug: "assembly", name: "汇编与内存", description: "在汇编语言中，我们直接操作内存地址和寄存器，这与C语言中的指针概念密切相关。", anchor: "assembly" }, { slug: "practice", name: "实践练习", description: "通过实际操作加深对内存地址、值、左值、右值和指针的理解。", anchor: "practice" }] }] }, { slug: "05-malware", name: "恶意代码分析", description: "PE 结构、动态调试与内存对抗", icon: "ShieldAlert", order: 5, items: [{ slug: "PEformat", name: "PE 格式", description: "PE 文件结构与字段布局", icon: "FileCode", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "PE-analyzer", name: "PE 文件查看器", description: "本地解析 PE 头与节表", icon: "FileSearch", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "timestamp", name: "时间戳转换器", description: "Unix 时间戳与可读时间互转", icon: "Clock", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "ce-intro", name: "CheatEngine 入门", description: "CE 内存扫描基础", icon: "Crosshair", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "cepractice", name: "CE 内存搜索与修改实训", description: "数值搜索与改写的完整流程", icon: "Target", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-goal", name: "实训目标与环境准备", anchor: "01-goal" }, { slug: "02-ce-basics", name: "Cheat Engine 基础认知", anchor: "02-ce-basics" }, { slug: "03-scan-concept", name: "内存搜索核心概念：首次扫描与再次扫描", anchor: "03-scan-concept" }, { slug: "04-sunlight", name: "阳光值查找实践", anchor: "04-sunlight" }, { slug: "05-cooldown", name: "冷却值查找原理", anchor: "05-cooldown" }, { slug: "06-algorithm", name: "模拟算法解析", anchor: "06-algorithm" }, { slug: "07-strategies", name: "修改冷却值的两种思路", anchor: "07-strategies" }, { slug: "08-itimer", name: "iTimer 变化规律", anchor: "08-itimer" }, { slug: "09-pitfalls", name: "常见易错点详解", anchor: "09-pitfalls" }, { slug: "10-other-slots", name: "查找其他槽位的冷却值", anchor: "10-other-slots" }, { slug: "11-demo", name: "实战操作演示", anchor: "11-demo" }, { slug: "12-summary", name: "总结与思考", anchor: "12-summary" }] }, { slug: "dynamicallocation", name: "动态内存分配", description: "堆区分配与指针", icon: "Box", order: 6, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-principle", name: "原理讲解", anchor: "01-principle" }, { slug: "02-lab", name: "实验台", description: "32 位教学模型 / 地址单位：字节", anchor: "02-lab" }] }, { slug: "dll-explained", name: "dll 与 exe", description: "模块导出与加载机制", icon: "Package", order: 7, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "s-what", name: "DLL 是什么", description: "先建立一个直觉", anchor: "s-what" }, { slug: "s-why", name: "为什么用 DLL", description: "五个核心理由", anchor: "s-why" }, { slug: "s-load", name: "加载与内存", description: "加载流程 + 内存布局", anchor: "s-load" }, { slug: "s-iat", name: "导入表与 IAT", description: "两个容易混淆的结构", anchor: "s-iat" }, { slug: "s-demo", name: "综合演示：调用 DLL", description: "把全过程串起来", anchor: "s-demo" }, { slug: "s-quiz", name: "自测一下", description: "8 道题 · 对错 / 单选 / 多选 / 排序，即做即判", anchor: "s-quiz" }] }, { slug: "dynamicbasic", name: "动态基础技术实训", description: "调试器与断点基础", icon: "Bug", order: 8, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-goal", name: "实训目标与环境准备", anchor: "01-goal" }, { slug: "02-concept", name: "动态分析基础概念", anchor: "02-concept" }, { slug: "03-vm-snapshot", name: "虚拟机环境配置与快照管理", anchor: "03-vm-snapshot" }, { slug: "04-process-basic", name: "进程与可执行文件基础", anchor: "04-process-basic" }, { slug: "05-procmom", name: "Process Monitor 入门", anchor: "05-procmom" }, { slug: "06-process-create", name: "进程创建行为分析", anchor: "06-process-create" }, { slug: "07-filesystem", name: "文件系统行为分析", anchor: "07-filesystem" }, { slug: "08-registry", name: "Windows 注册表与持久化机制", anchor: "08-registry" }, { slug: "09-regshot", name: "RegShot 注册表快照对比", anchor: "09-regshot" }, { slug: "10-registry-result", name: "注册表行为分析结论", anchor: "10-registry-result" }, { slug: "11-fakenet", name: "FakeNet 网络模拟", anchor: "11-fakenet" }, { slug: "12-network", name: "网络行为分析", anchor: "12-network" }, { slug: "13-summary", name: "实训总结与作业", anchor: "13-summary" }] }, { slug: "dynamicadvanced", name: "动态高级技术实训", description: "反调试与内存断点", icon: "Zap", order: 9, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-goal", name: "实训目标与任务概述", anchor: "01-goal" }, { slug: "02-env", name: "环境准备", anchor: "02-env" }, { slug: "03-sample", name: "初识样本程序", anchor: "03-sample" }, { slug: "04-x32dbg-start", name: "启动 x32dbg 调试工具", anchor: "04-x32dbg-start" }, { slug: "05-asm-basics", name: "x32dbg 基础与汇编指令结构", anchor: "05-asm-basics" }, { slug: "06-login-check", name: "分析登录校验逻辑", anchor: "06-login-check" }, { slug: "07-msgbox", name: "定位弹窗函数", anchor: "07-msgbox" }, { slug: "08-string-patch", name: "修改弹窗字符串参数", anchor: "08-string-patch" }, { slug: "09-credential", name: "获取正确账号密码", anchor: "09-credential" }, { slug: "10-login-handler", name: "动态分析登录处理函数", anchor: "10-login-handler" }, { slug: "11-bypass", name: "修改指令绕过登录校验", anchor: "11-bypass" }, { slug: "12-patch-program", name: "制作补丁程序", anchor: "12-patch-program" }, { slug: "13-summary", name: "成果检查与总结", anchor: "13-summary" }] }, { slug: "staticadvanced", name: "静态高级技术实训", description: "反编译与静态分析进阶", icon: "Search", order: 10, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-goal", name: "实训目标与环境准备", anchor: "01-goal" }, { slug: "02-principle", name: "实训原理：静态高级分析", anchor: "02-principle" }, { slug: "03-ida-load", name: "步骤 1：启动 IDA 并加载样本", anchor: "03-ida-load" }, { slug: "04-ida-analysis", name: "步骤 2：浏览初始分析结果", anchor: "04-ida-analysis" }, { slug: "05-imports", name: "步骤 3：查看导入函数表", anchor: "05-imports" }, { slug: "06-strings", name: "步骤 4：查看字符串窗口", anchor: "06-strings" }, { slug: "07-winmain", name: "步骤 5：定位 WinMain 函数", anchor: "07-winmain" }, { slug: "08-pseudocode", name: "步骤 6：生成伪代码（F5）", anchor: "08-pseudocode" }, { slug: "09-functions", name: "步骤 7：逐个分析关键函数", anchor: "09-functions" }, { slug: "10-callgraph", name: "步骤 8：查看函数调用关系图", anchor: "10-callgraph" }, { slug: "11-flow", name: "步骤 9：得出程序行为流程", anchor: "11-flow" }, { slug: "12-compare", name: "步骤 10：与动态基础分析结果对比", anchor: "12-compare" }] }] }, { slug: "06-cybersec", name: "网络安全", description: "协议栈、常见漏洞与攻防演练", icon: "Network", order: 6, items: [{ slug: "cyberSecurityIntro", name: "网络安全概述", description: "威胁模型与防护体系", icon: "Shield", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "national", name: "国家网络安全挑战", description: "随着数字化进程加速，国家网络空间安全已成为国家安全的重要组成部分", anchor: "national" }, { slug: "personal", name: "个人网络安全威胁", description: "每个人都是网络安全的第一责任人，了解常见威胁是保护自己的第一步", anchor: "personal" }, { slug: "threats", name: "主要网络安全威胁类型", description: "了解常见的网络安全威胁类型，提高安全意识和防范能力", anchor: "threats" }, { slug: "solutions", name: "实用网络安全防护措施", description: "采取有效的防护措施，保护个人和组织的网络安全", anchor: "solutions" }, { slug: "resources", name: "网络安全学习资源", description: "推荐的网络安全学习资源，帮助你提升网络安全知识和技能", anchor: "resources" }] }, { slug: "tcpip", name: "网络协议栈", description: "分层封装与传输过程", icon: "Network", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "price", name: "业务逻辑篡改", description: "价格参数篡改与防护", icon: "Activity", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "sqli", name: "SQL 注入", description: "注入原理与常见绕过", icon: "Database", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "xss", name: "XSS", description: "跨站脚本的注入点与利用", icon: "Code", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "path-traversal", name: "目录遍历", description: "路径穿越与目录限制", icon: "Folder", order: 6, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "wifi", name: "WiFi 安全", description: "无线网络与抓包基础", icon: "Wifi", order: 7, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "honeypot", name: "蜜罐", description: "诱捕、记录与分析", icon: "Siren", order: 8, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "Jailbreak", name: "提示词注入", description: "大模型提示词的越权尝试", icon: "MessageSquare", order: 9, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "msf", name: "渗透原理", description: "侦察、利用与提权流程", icon: "Crosshair", order: 10, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "comm", name: "第一部分：网络程序通信原理", description: "客户端-服务器通信模式与 TCP 握手", anchor: "comm" }, { slug: "exploit", name: "第二部分：漏洞利用与Payload传输", description: "扫描、构造载荷与投递", anchor: "exploit" }, { slug: "shell", name: "第三部分：反向Shell连接原理", description: "被控端主动回连，绕过防火墙", anchor: "shell" }, { slug: "defense", name: "第四部分：防护措施与检测", description: "补丁、防火墙、IDS/EDR 与审计", anchor: "defense" }] }, { slug: "cyberconcept", name: "网络攻防概念详解", description: "术语与攻防模型", icon: "BookOpen", order: 11, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "cyber", name: "攻防演练", description: "红蓝对抗综合场景", icon: "Swords", order: 12, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "apt", name: "APT", description: "高级持续性威胁的攻击链", icon: "Ghost", order: 13, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "cyberResponse", name: "攻防策略演练", description: "应急响应与处置", icon: "Radar", order: 14, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "ics-intro", name: "工控安全", description: "工业控制系统与协议风险", icon: "Factory", order: 15, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "ics", name: "工控模拟", description: "工控环境仿真操作", icon: "Server", order: 16, hasLocalEntry: true, main: "index.html", mainMissing: false }] }, { slug: "07-data-analysis", name: "数据分析", description: "结构化数据、关联合并与函数实战", icon: "Table", order: 7, items: [{ slug: "structuredataintro", name: "结构化数据介绍", description: "表结构与字段类型", icon: "Table", order: 1, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-what", name: "什么是结构化数据", description: "字段、记录、值三个基本单位", anchor: "01-what" }, { slug: "02-vs-table", name: "结构化数据 vs 表格", description: "表格是一种呈现方式，不等于结构化", anchor: "02-vs-table" }, { slug: "03-structured-example", name: "结构化数据示例", description: "一张标准的员工信息表", anchor: "03-structured-example" }, { slug: "04-unstructured-example", name: "非结构化数据示例", description: "看着像表格，其实不是", anchor: "04-unstructured-example" }, { slug: "05-practice", name: "结构化数据练习", description: "用两张表各做三题", anchor: "05-practice" }, { slug: "06-why", name: "为什么需要了解", description: "数据分析的四项基础能力", anchor: "06-why" }] }, { slug: "datajoin", name: "关联合并介绍", description: "多表关联的逻辑", icon: "GitMerge", order: 2, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-scene", name: "问题场景", description: "两张表要靠同一个字段对起来", anchor: "01-scene" }, { slug: "02-attempt", name: "尝试 1：顺序一致时", description: "顺序恰好对齐时，复制粘贴看起来能用", anchor: "02-attempt" }, { slug: "03-order", name: "问题 1：顺序不一致", description: "顺序一变，整列就错位", anchor: "03-order" }, { slug: "04-missing", name: "问题 2：数据不完整", description: "缺一条客户记录，整列跟着错", anchor: "04-missing" }, { slug: "05-duplicate", name: "问题 3：数据有重复", description: "一对多关系，复制粘贴必然出错", anchor: "05-duplicate" }, { slug: "06-join", name: "正确方法：关联", description: "按共同字段匹配，顺序与缺失都不再是问题", anchor: "06-join" }, { slug: "07-compare", name: "方法对比与结论", description: "两种方法各自适用什么场景", anchor: "07-compare" }] }, { slug: "datajoinprac", name: "关联合并演示", description: "逐步演示关联过程", icon: "Play", order: 3, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "dataanalysis", name: "案例练习", description: "完整的数据分析流程", icon: "List", order: 4, hasLocalEntry: true, main: "index.html", mainMissing: false }, { slug: "vlookup", name: "VLOOKUP 函数用法", description: "查找匹配的典型用法", icon: "Search", order: 5, hasLocalEntry: true, main: "index.html", mainMissing: false, children: [{ slug: "01-concept", name: "函数结构与四个参数", description: "先认清公式里四个位置各自要填什么。", anchor: "01-concept" }, { slug: "02-demo", name: "交互演示", description: "选参数、点执行，看它怎么在表里找。", anchor: "02-demo" }, { slug: "03-errors", name: "常见错误与排查", description: "三个报错各自指向哪里出错。", anchor: "03-errors" }, { slug: "04-tips", name: "实用技巧", description: "四条让公式更稳的习惯。", anchor: "04-tips" }] }] }];
  function Ji(e2, t) {
    return "/resources/" + e2 + "/" + t + "/";
  }
  function $c(e2, t, n, r, l, i, o, a) {
    if (!r || r.length === 0) return [];
    const s = Ji(e2, t), u = [];
    for (const h of r) {
      const g = i.concat([h.slug]), f = o + "/" + h.slug, v = h.entry || "", m = h.anchor || "", y = !!h.missingEntry;
      let M = "";
      m ? M = s + n + "#" + m : v !== "" && !y && (M = s + v);
      const d = $c(e2, t, n, h.children, l + 1, g, f, a);
      u.push({ slug: h.slug, name: h.name, description: h.description || "", icon: h.icon || "file-text", id: f, path: g, entry: v, anchor: m, ownerId: a, src: M, depth: l, hasChildren: d.length > 0, openable: M !== "", missingEntry: y, children: d, matched: false });
    }
    return u;
  }
  function qo(e2) {
    for (const t of e2) {
      if (t.openable) return t;
      const n = qo(t.children);
      if (n) return n;
    }
    return null;
  }
  function Qc(e2, t) {
    if (!t) return null;
    for (const n of e2) {
      if (n.anchor === t) return n;
      const r = Qc(n.children, t);
      if (r) return r;
    }
    return null;
  }
  function Kc(e2) {
    let t = 0;
    for (const n of e2) n.openable && (t += 1), t += Kc(n.children);
    return t;
  }
  function fh(e2, t) {
    const n = e2.slug + "/" + t.slug, r = $c(e2.slug, t.slug, t.main || "index.html", t.children, 1, [], n, n), l = ph(e2.slug, t, r), i = Kc(r), o = t.main && !t.mainMissing ? 0 : t.hasLocalEntry ? 1 : 0, a = t.main && !t.mainMissing && i === 0 ? 1 : 0, s = o + a + i;
    return { slug: t.slug, name: t.name, description: t.description, icon: t.icon, order: t.order, url: t.url, main: t.main, children: t.children, hasLocalEntry: t.hasLocalEntry, mainMissing: t.mainMissing, categorySlug: e2.slug, categoryName: e2.name, src: l, id: n, nodes: r, chapters: t.chapters, pageCount: s, matched: false };
  }
  function ph(e2, t, n) {
    if (t.url && t.url.trim()) return t.url.trim();
    if (t.main && !t.mainMissing) return Ji(e2, t.slug) + t.main;
    const r = qo(n);
    return r ? r.src : t.hasLocalEntry ? Ji(e2, t.slug) + "index.html" : "";
  }
  var mn = dh.map((e2) => {
    const t = e2.items.map((n) => fh(e2, n));
    return { slug: e2.slug, name: e2.name, description: e2.description, icon: e2.icon, order: e2.order, items: t };
  });
  var hh = mn.reduce((e2, t) => e2 + t.items.length, 0);
  var mh = mn.reduce((e2, t) => e2 + t.items.reduce((n, r) => n + r.pageCount, 0), 0);
  var Zo = {};
  function Gc(e2) {
    for (const t of e2) Zo[t.id] = t, Gc(t.children);
  }
  for (const e2 of mn) for (const t of e2.items) Zo[t.id] = t, Gc(t.nodes);
  function ms(e2) {
    return Zo[e2] || null;
  }
  function gs(e2) {
    return e2.categorySlug !== void 0;
  }
  function gh(e2, t, n) {
    return { slug: e2.slug, name: e2.name, description: e2.description, icon: e2.icon, id: e2.id, path: e2.path, entry: e2.entry, anchor: e2.anchor, ownerId: e2.ownerId, src: e2.src, depth: e2.depth, hasChildren: t.length > 0, openable: e2.openable, missingEntry: e2.missingEntry, children: t, matched: n };
  }
  function Xc(e2, t) {
    const n = [];
    let r = false;
    for (const l of e2) {
      const i = (l.name + " " + l.description).toLowerCase().indexOf(t) !== -1, o = Xc(l.children, t);
      if (!i && !o.hit) continue;
      const a = o.hit;
      n.push(gh(l, o.nodes, i || a)), r = true;
    }
    return { nodes: n, hit: r };
  }
  function ys(e2, t, n) {
    return { slug: e2.slug, name: e2.name, description: e2.description, icon: e2.icon, order: e2.order, url: e2.url, main: e2.main, children: e2.children, hasLocalEntry: e2.hasLocalEntry, mainMissing: e2.mainMissing, categorySlug: e2.categorySlug, categoryName: e2.categoryName, src: e2.src, id: e2.id, nodes: t, chapters: e2.chapters, pageCount: e2.pageCount, matched: n };
  }
  function yh(e2) {
    const t = e2.trim().toLowerCase();
    if (!t) return mn;
    const n = [];
    for (const r of mn) {
      const l = (r.name + " " + r.description).toLowerCase().indexOf(t) !== -1, i = [];
      for (const o of r.items) {
        if (l) {
          i.push(o);
          continue;
        }
        if ((o.name + " " + o.description).toLowerCase().indexOf(t) !== -1) {
          i.push(ys(o, o.nodes, o.nodes.length > 0));
          continue;
        }
        const s = Xc(o.nodes, t);
        s.hit && i.push(ys(o, s.nodes, true));
      }
      i.length > 0 && n.push({ slug: r.slug, name: r.name, description: r.description, icon: r.icon, order: r.order, items: i });
    }
    return n;
  }
  function Yc(e2) {
    let t = 0;
    for (const n of e2) n.openable && (t += 1), t += Yc(n.children);
    return t;
  }
  function qc(e2, t) {
    for (const n of e2) n.hasChildren && (t.push(n.id), qc(n.children, t));
  }
  function vh(e2) {
    const t = yh(e2);
    if (!e2.trim()) return { categories: t, itemCount: 0, pageCount: 0, expandIds: [] };
    let n = 0, r = 0;
    const l = [];
    for (const i of t) for (const o of i.items) {
      n += 1;
      const a = Yc(o.nodes);
      a > 0 ? r += a : o.src && (r += 1), o.matched && (o.nodes.length > 0 && l.push(o.id), qc(o.nodes, l));
    }
    return { categories: t, itemCount: n, pageCount: r, expandIds: l };
  }
  var wh = 120;
  function xh() {
    const { theme: e2, toggle: t, setTheme: n } = th(), r = ih(), { collapsed: l, collapse: i, expand: o } = rh(r), { tabs: a, activeId: s, activate: u, open: h, close: g } = uh(), { manual: f, toggle: v, expandChain: m, focusLeaf: y } = sh(), [M, d] = k.useState(""), [c, p] = k.useState(""), [w, C] = k.useState({}), T = k.useRef(null);
    k.useEffect(() => {
      ch();
    }, []), k.useEffect(() => {
      const _ = document.querySelectorAll("iframe.stage__frame");
      Array.prototype.forEach.call(_, (P) => {
        const R = P.contentWindow;
        if (R) try {
          R.postMessage({ type: "goodstudy-theme", theme: e2 }, "*");
        } catch (e3) {
        }
      });
    }, [e2]), k.useEffect(() => {
      const _ = (P) => {
        const R = P.data;
        if (!(!R || typeof R != "object")) {
          if (R.type === "goodstudy-theme-change") {
            (R.theme === "dark" || R.theme === "light") && n(R.theme);
            return;
          }
          if (R.type === "goodstudy-chapter" && typeof R.anchor == "string" && R.anchor) {
            const W = P.source, ve = document.querySelectorAll("iframe.stage__frame");
            let Qe = "";
            if (Array.prototype.forEach.call(ve, (we) => {
              we.contentWindow === W && (Qe = we.getAttribute("data-tab-id") || "");
            }), !Qe) return;
            const de = R.anchor;
            C((we) => we[Qe] === de ? we : { ...we, [Qe]: de });
            return;
          }
          if (R.type === "goodstudy-open" && typeof R.id == "string" && R.id) {
            const W = T.current;
            W && W(R.id);
          }
        }
      };
      return window.addEventListener("message", _), () => window.removeEventListener("message", _);
    }, [n]), k.useEffect(() => {
      if (M === "") {
        p("");
        return;
      }
      const _ = window.setTimeout(function() {
        p(M);
      }, wh);
      return function() {
        window.clearTimeout(_);
      };
    }, [M]);
    const E = k.useMemo(() => vh(c), [c]), z = E.categories, V = E.itemCount, A = E.pageCount, ye = k.useMemo(() => {
      const _ = {};
      for (const R in f) f[R] === true && (_[R] = true);
      const P = E.expandIds;
      for (let R = 0; R < P.length; R += 1) _[P[R]] = true;
      return _;
    }, [f, E]), Re = s === Hr.id ? null : s, lt = Re && w[Re] || "", ur = Re && lt ? Re + "/" + lt : null, Nl = k.useCallback((_) => {
      g(_), C((P) => {
        if (!(_ in P)) return P;
        const R = {};
        for (const W in P) W !== _ && (R[W] = P[W]);
        return R;
      });
    }, [g]), it = k.useRef(null), ot = k.useCallback((_, P) => {
      const R = document.querySelector('iframe[data-tab-id="' + _ + '"]'), W = R ? R.contentWindow : null;
      if (W) try {
        W.postMessage({ type: "goodstudy-goto", anchor: P }, "*");
      } catch (e3) {
      }
    }, []), L = k.useCallback((_) => {
      const P = gs(_) && _.nodes.length > 0 && (Qc(_.nodes, w[_.id] || "") || qo(_.nodes)) || _;
      if (!P.src) return;
      const R = gs(P), W = R ? P.id : P.ownerId, ve = R ? "" : P.anchor;
      if (R ? P.nodes.length > 0 ? m(P.id) : y(P.id) : P.children.length > 0 ? m(P.id) : y(P.id), a.some((we) => we.id === W)) {
        u(W), ve && (it.current = { tabId: W, anchor: ve }, ot(W, ve)), r && i();
        return;
      }
      const de = R ? null : ms(W);
      h({ id: W, title: R ? P.name : de && de.name ? de.name : P.name, src: P.src, closable: true, isHome: false }), r && i();
    }, [h, u, a, m, y, ot, w, r, i]);
    k.useEffect(() => (T.current = (_) => {
      const P = ms(_);
      P && L(P);
    }, () => {
      T.current = null;
    }), [L]);
    const I = k.useCallback((_) => {
      const P = it.current;
      !P || P.tabId !== _ || (ot(_, P.anchor), window.setTimeout(() => {
        it.current === P && (it.current = null);
      }, 800));
    }, [ot]);
    return k.useEffect(function() {
      if (!r || l) return;
      function _(P) {
        P.key === "Escape" && i();
      }
      return window.addEventListener("keydown", _), function() {
        window.removeEventListener("keydown", _);
      };
    }, [r, l, i]), S.jsxs("div", { className: "layout", children: [S.jsx(Np, { drawerOpen: r && !l, categories: z, keyword: M, onKeywordChange: d, theme: e2, onToggleTheme: t, collapsed: l, onCollapse: i, activeId: Re, currentNodeId: ur, expandedIds: ye, onToggleNode: v, onOpen: L, totalItems: hh, totalPages: mh, totalCategories: mn.length, matchCount: V, matchPages: A }), S.jsx("div", { className: "sidebar-scrim" + (r && !l ? " sidebar-scrim--on" : ""), onClick: i, "aria-hidden": "true" }), S.jsxs("main", { className: "main", children: [S.jsx(zp, { tabs: a, activeId: s, collapsed: l, narrow: r, onActivate: u, onClose: Nl, onExpand: o }), S.jsx(Fp, { tabs: a, activeId: s, onTabLoad: I, theme: e2 })] })] });
  }
  function bi() {
    return window.__boot || null;
  }
  var vs = bi();
  vs && vs.mark("module");
  function Sh(e2) {
    return k.useEffect(function() {
      const t = bi();
      t && t.mark("commit");
      let n = false;
      function r() {
        if (n) return;
        n = true;
        const l = bi();
        l && (l.mark("paint"), l.finish());
      }
      window.requestAnimationFrame && window.requestAnimationFrame(function() {
        window.requestAnimationFrame(r);
      }), window.setTimeout(r, 260);
    }, []), Hn.createElement(Hn.Fragment, null, e2.children);
  }
  function Jo() {
    const e2 = Math.round(window.innerHeight);
    e2 > 0 && document.documentElement.style.setProperty("--app-h", e2 + "px");
  }
  Jo();
  window.addEventListener("resize", Jo);
  window.addEventListener("orientationchange", Jo);
  ri.createRoot(document.getElementById("root")).render(Hn.createElement(Sh, null, Hn.createElement(xh, null)));
})();
