/*
 * 数制 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/numberbase 的 converter.js 与 app.js（存档 .cache/originals/numberbase/）。
 * 两个文件原样合并，逻辑一行未改：
 *   - converter.js：纯数值转换（toBase / groupBinary / parseInput），浏览器下挂 window.BaseConverter
 *   - app.js：三卡联动、权值法、8421 法、六条路径练习
 *
 * 本课件没有主题开关，也没有页内导航高亮，因此不需要删任何逻辑。
 */

/* ===== converter.js ===== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BaseConverter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_VALUE = 65535;
  const WEIGHTS_8421 = [8, 4, 2, 1];
  const PATTERNS = {
    2: /^[01]+$/,
    10: /^\d+$/,
    16: /^[0-9a-fA-F]+$/
  };

  function toBase(value, base) {
    if (!Number.isInteger(value) || value < 0 || value > MAX_VALUE) {
      throw new RangeError(`数值必须是 0–${MAX_VALUE} 之间的整数`);
    }
    return value.toString(base).toUpperCase();
  }

  function groupBinary(binary) {
    return binary.replace(/\B(?=(?:[01]{4})+(?![01]))/g, ' ');
  }

  function parseInput(raw, base) {
    const cleaned = String(raw).trim().replace(/[\s_]/g, '').replace(base === 2 ? /^0b/i : base === 16 ? /^0x/i : /$^/, '');
    if (!cleaned) return { ok: false, message: '请输入一个数值' };
    if (!PATTERNS[base].test(cleaned)) {
      const messages = {
        2: '二进制只能包含 0 和 1',
        10: '十进制只能包含数字 0–9',
        16: '十六进制只能包含 0–9 和 A–F'
      };
      return { ok: false, message: messages[base] };
    }
    const value = Number.parseInt(cleaned, base);
    if (!Number.isSafeInteger(value) || value > MAX_VALUE) {
      return { ok: false, message: `为了清晰展示每一步，请输入 0–${MAX_VALUE} 之间的数` };
    }
    return { ok: true, value };
  }

  function toDecimalDetails(value, base) {
    const representation = toBase(value, base);
    const length = representation.length;
    const digits = Array.from(representation, (char, index) => {
      const digit = Number.parseInt(char, base);
      const power = length - index - 1;
      const weight = base ** power;
      return { char, digit, power, weight, product: digit * weight };
    });
    return { value, base, representation, digits, total: digits.reduce((sum, item) => sum + item.product, 0) };
  }

  function fromDecimalDetails(value, base) {
    toBase(value, base);
    let highestWeight = 1;
    while (highestWeight * base <= value) highestWeight *= base;

    const rows = [];
    let remaining = value;
    for (let weight = highestWeight; weight >= 1; weight = Math.floor(weight / base)) {
      const digit = Math.floor(remaining / weight);
      const product = digit * weight;
      const before = remaining;
      remaining -= product;
      rows.push({
        weight,
        power: Math.round(Math.log(weight) / Math.log(base)),
        before,
        digit,
        char: digit.toString(base).toUpperCase(),
        product,
        after: remaining
      });
      if (weight === 1) break;
    }
    return { value, base, highestWeight, rows, representation: rows.map(row => row.char).join('') };
  }

  function binaryToHexDetails(value) {
    const binary = toBase(value, 2);
    const paddedLength = Math.max(4, Math.ceil(binary.length / 4) * 4);
    const padded = binary.padStart(paddedLength, '0');
    const groups = [];
    for (let index = 0; index < padded.length; index += 4) {
      const bits = padded.slice(index, index + 4);
      const bitValues = Array.from(bits, Number);
      const groupValue = bitValues.reduce((sum, bit, bitIndex) => sum + bit * WEIGHTS_8421[bitIndex], 0);
      groups.push({
        bits,
        bitValues,
        value: groupValue,
        hex: groupValue.toString(16).toUpperCase(),
        products: bitValues.map((bit, bitIndex) => `${bit}×${WEIGHTS_8421[bitIndex]}`),
        sumTerms: bitValues.map((bit, bitIndex) => bit ? WEIGHTS_8421[bitIndex] : 0).filter(Number)
      });
    }
    return { value, binary, padded, padding: paddedLength - binary.length, groups, hex: groups.map(group => group.hex).join('') };
  }

  function hexToBinaryDetails(value) {
    const hex = toBase(value, 16);
    const digits = Array.from(hex, char => {
      const digit = Number.parseInt(char, 16);
      let remaining = digit;
      const bitValues = WEIGHTS_8421.map(weight => {
        const bit = remaining >= weight ? 1 : 0;
        if (bit) remaining -= weight;
        return bit;
      });
      return {
        char,
        value: Number.parseInt(char, 16),
        bitValues,
        bits: bitValues.join(''),
        sumTerms: WEIGHTS_8421.filter((weight, index) => bitValues[index])
      };
    });
    return { value, hex, digits, binary: digits.map(digit => digit.bits).join(''), canonicalBinary: toBase(value, 2) };
  }

  function normalizeAnswer(raw, base) {
    const parsed = String(raw).trim().replace(/[\s_]/g, '').replace(base === 2 ? /^0b/i : base === 16 ? /^0x/i : /$^/, '').toUpperCase();
    if (!parsed || !PATTERNS[base].test(parsed)) return null;
    const withoutLeadingZeros = parsed.replace(base === 10 ? /^0+(?=\d)/ : /^0+(?=[0-9A-F])/, '');
    return withoutLeadingZeros || '0';
  }

  return {
    MAX_VALUE,
    WEIGHTS_8421,
    toBase,
    groupBinary,
    parseInput,
    toDecimalDetails,
    fromDecimalDetails,
    binaryToHexDetails,
    hexToBinaryDetails,
    normalizeAnswer
  };
});


/* ===== app.js ===== */
(function () {
  'use strict';

  const C = window.BaseConverter;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const BASE_NAMES = { 2: '二进制', 10: '十进制', 16: '十六进制' };
  const BASE_SUBS = { 2: '₂', 10: '₁₀', 16: '₁₆' };

  const state = {
    value: 173,
    weightMode: 'bin-dec',
    weightStep: 0,
    bridgeMode: 'bin-hex',
    bridgeStep: 0,
    playing: false,
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false,
    quizAnswers: []
  };

  let weightTimer = null;
  let toastTimer = null;

  function representations() {
    const binary = C.toBase(state.value, 2);
    return {
      dec: C.toBase(state.value, 10),
      bin: binary,
      groupedBin: C.groupBinary(binary),
      hex: C.toBase(state.value, 16)
    };
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  function renderValue(sourceBase) {
    const values = representations();
    $$('[data-value]').forEach(element => {
      element.textContent = values[element.dataset.value];
    });

    const inputs = { 2: $('#binaryInput'), 10: $('#decimalInput'), 16: $('#hexInput') };
    Object.entries(inputs).forEach(([base, input]) => {
      if (Number(base) !== sourceBase) input.value = values[{ 2: 'bin', 10: 'dec', 16: 'hex' }[base]];
    });
    $$('.number-card').forEach(card => card.classList.remove('is-invalid'));
    $$('.input-error').forEach(error => { error.textContent = ''; });

    $('#valueRange').value = state.value;
    $('#valueRange').style.setProperty('--range-progress', `${state.value / C.MAX_VALUE * 100}%`);
    $('#rangeReadout').textContent = state.value;
    $$('[data-preset]').forEach(button => {
      button.classList.toggle('active', Number(button.dataset.preset) === state.value);
    });

    const decimal = C.toDecimalDetails(state.value, 10);
    $('#decimalConceptFormula').textContent = `${state.value} = ${decimal.digits.map(item => `${item.digit}×${item.weight}`).join(' + ')}`;
  }

  function resetDemonstrations() {
    stopWeightPlayback();
    state.weightStep = 0;
    state.bridgeStep = 0;
  }

  function setValue(value, sourceBase) {
    state.value = value;
    resetDemonstrations();
    renderValue(sourceBase);
    renderWeight();
    renderBridge();
  }

  function handleNumberInput(base) {
    const cardIds = { 2: '#binaryCard', 10: '#decimalCard', 16: '#hexCard' };
    const inputIds = { 2: '#binaryInput', 10: '#decimalInput', 16: '#hexInput' };
    const errorIds = { 2: '#binaryError', 10: '#decimalError', 16: '#hexError' };
    const input = $(inputIds[base]);
    const result = C.parseInput(input.value, base);
    $(cardIds[base]).classList.toggle('is-invalid', !result.ok);
    $(errorIds[base]).textContent = result.ok ? '' : result.message;
    input.setAttribute('aria-invalid', String(!result.ok));
    if (result.ok) setValue(result.value, base);
  }

  [2, 10, 16].forEach(base => {
    const ids = { 2: '#binaryInput', 10: '#decimalInput', 16: '#hexInput' };
    $(ids[base]).addEventListener('input', () => handleNumberInput(base));
    $(ids[base]).addEventListener('blur', () => {
      const result = C.parseInput($(ids[base]).value, base);
      if (result.ok) {
        const values = representations();
        $(ids[base]).value = values[{ 2: 'bin', 10: 'dec', 16: 'hex' }[base]];
      }
    });
  });

  $$('[data-preset]').forEach(button => {
    button.addEventListener('click', () => setValue(Number(button.dataset.preset)));
  });
  $('#randomValue').addEventListener('click', () => {
    let next = Math.floor(Math.random() * 256);
    if (next === state.value) next = (next + 1) % 256;
    setValue(next);
  });
  $('#valueRange').addEventListener('input', event => setValue(Number(event.target.value)));

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      showToast(`已复制：${text}`);
    } catch (error) {
      showToast('复制失败，请选中数值后手动复制');
    }
  }

  $$('[data-copy]').forEach(button => {
    button.addEventListener('click', () => copyText(representations()[button.dataset.copy]));
  });

  // Weight-method demonstration
  function weightModel() {
    const toDecimal = state.weightMode === 'bin-dec' || state.weightMode === 'hex-dec';
    const base = state.weightMode.includes('hex') ? 16 : 2;
    return toDecimal
      ? { direction: 'toDecimal', base, details: C.toDecimalDetails(state.value, base), length: C.toBase(state.value, base).length }
      : { direction: 'fromDecimal', base, details: C.fromDecimalDetails(state.value, base), length: C.fromDecimalDetails(state.value, base).rows.length };
  }

  function weightStepCopy(model, total) {
    const step = state.weightStep;
    const value = state.value;
    if (model.direction === 'toDecimal') {
      const { base, details } = model;
      const source = details.representation;
      if (step === 0) {
        return {
          count: '准备', title: '第一步：从右往左标出位权',
          text: `${BASE_NAMES[base]}的基数是 ${base}，所以最右边的位权是 ${base}⁰ = 1，往左每一位都乘 ${base}。现在先观察 <code>${source}${BASE_SUBS[base]}</code> 的每一位。`
        };
      }
      if (step === total) {
        return {
          count: '完成', title: '最后一步：把所有乘积相加',
          text: `每一位对数值的贡献都算出来了。相加后得到 <code>${value}${BASE_SUBS[10]}</code>，转换完成。`
        };
      }
      const item = details.digits[step - 1];
      const running = details.digits.slice(0, step).reduce((sum, digit) => sum + digit.product, 0);
      const digitName = base === 16 && item.digit >= 10 ? `（${item.char} 表示 ${item.digit}）` : '';
      return {
        count: `${step} / ${model.length}`, title: `计算第 ${step} 位的贡献`,
        text: `数码 <code>${item.char}</code>${digitName} 的位权是 ${base}<sup>${item.power}</sup> = ${item.weight}，所以 ${item.digit} × ${item.weight} = <code>${item.product}</code>。目前部分和为 ${running}。`
      };
    }

    const { base, details } = model;
    if (step === 0) {
      return {
        count: '准备', title: '第一步：找到最大的可用位权',
        text: `不超过 ${value} 的最大 ${base} 的幂是 <code>${details.highestWeight}</code>。从这里开始，位权依次除以 ${base}，一直处理到 1。`
      };
    }
    if (step === total) {
      return {
        count: '完成', title: '最后一步：按位权从高到低写出数码',
        text: `每一位的商都已经确定，而且最后剩余 0。按顺序拼接，就得到 <code>${details.representation}${BASE_SUBS[base]}</code>。`
      };
    }
    const row = details.rows[step - 1];
    const hexNote = base === 16 && row.digit >= 10 ? `，数码 ${row.digit} 写作 ${row.char}` : '';
    return {
      count: `${step} / ${model.length}`, title: `处理位权 ${row.weight}`,
      text: `当前还剩 ${row.before}。⌊${row.before} ÷ ${row.weight}⌋ = ${row.digit}${hexNote}；减去 ${row.digit} × ${row.weight} = ${row.product}，还剩 <code>${row.after}</code>。`
    };
  }

  function renderWeightTable(model, total) {
    const table = $('#weightTable');
    const step = state.weightStep;
    const revealed = step === total ? model.length : step;
    if (model.direction === 'toDecimal') {
      table.querySelector('thead').innerHTML = `<tr><th>数码</th><th>位权</th><th>相乘</th><th>乘积</th></tr>`;
      table.querySelector('tbody').innerHTML = model.details.digits.map((item, index) => {
        const isRevealed = index < revealed;
        const rowClass = step === index + 1 ? 'current' : isRevealed ? 'done' : 'pending';
        const hexValue = model.base === 16 && item.digit >= 10 ? `<span class="muted-small">= ${item.digit}</span>` : '';
        return `<tr data-weight-row="${index}" class="${rowClass}">
          <td class="digit-cell">${item.char}${hexValue}</td>
          <td><span class="weight-main">${model.base}<sup>${item.power}</sup></span><span class="muted-small">= ${item.weight}</span></td>
          <td class="math-cell">${isRevealed ? `${item.digit} × ${item.weight}` : '待计算'}</td>
          <td class="product-cell">${isRevealed ? item.product : '?'}</td>
        </tr>`;
      }).join('');
    } else {
      table.querySelector('thead').innerHTML = '<tr><th>位权</th><th>当前剩余</th><th>商（该位数码）</th><th>减去</th><th>新剩余</th></tr>';
      table.querySelector('tbody').innerHTML = model.details.rows.map((row, index) => {
        const isRevealed = index < revealed;
        const rowClass = step === index + 1 ? 'current' : isRevealed ? 'done' : 'pending';
        return `<tr data-weight-row="${index}" class="${rowClass}">
          <td><span class="weight-main">${model.base}<sup>${row.power}</sup></span><span class="muted-small">= ${row.weight}</span></td>
          <td class="math-cell">${isRevealed ? row.before : '?'}</td>
          <td class="digit-cell">${isRevealed ? row.char : '?'}${isRevealed ? `<span class="muted-small">商 = ${row.digit}</span>` : ''}</td>
          <td class="math-cell">${isRevealed ? `${row.digit} × ${row.weight} = ${row.product}` : '待计算'}</td>
          <td class="product-cell">${isRevealed ? row.after : '?'}</td>
        </tr>`;
      }).join('');
    }
  }

  function renderWeightFormula(model, total) {
    const formula = $('#weightLiveFormula');
    const step = state.weightStep;
    const revealed = step === total ? model.length : step;
    if (step === 0) {
      formula.innerHTML = '<span class="formula-note">观察表格，然后点击“下一步”，逐行完成计算。</span>';
      return;
    }
    if (model.direction === 'toDecimal') {
      const visible = model.details.digits.slice(0, revealed);
      const sum = visible.reduce((acc, item) => acc + item.product, 0);
      if (step === total) {
        formula.innerHTML = `${model.details.digits.map(item => item.product).join(' + ')} = <strong>${state.value}</strong><sub>10</sub>`;
      } else {
        formula.innerHTML = `${visible.map(item => item.product).join(' + ')} = ${sum}<span class="formula-note">　已完成 ${revealed} 位</span>`;
      }
    } else if (step === total) {
      const contributions = model.details.rows.filter(row => row.product > 0).map(row => row.product);
      formula.innerHTML = `${state.value}<sub>10</sub> = ${contributions.length ? contributions.join(' + ') : '0'} = <strong>${model.details.representation}</strong><sub>${model.base}</sub>`;
    } else {
      const visible = model.details.rows.slice(0, revealed);
      const remaining = visible.length ? visible[visible.length - 1].after : state.value;
      formula.innerHTML = `已写出 <strong>${visible.map(row => row.char).join('') || '—'}</strong><span class="formula-note">　当前还剩 ${remaining}，继续处理更低的位权</span>`;
    }
  }

  function renderWeight() {
    const model = weightModel();
    const total = model.length + 1;
    state.weightStep = Math.min(state.weightStep, total);
    $$('[data-weight-mode]').forEach(button => {
      const active = button.dataset.weightMode === state.weightMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });

    const sourceBase = model.direction === 'toDecimal' ? model.base : 10;
    const targetBase = model.direction === 'toDecimal' ? 10 : model.base;
    const source = C.toBase(state.value, sourceBase);
    const result = state.weightStep === total ? C.toBase(state.value, targetBase) : '?';
    $('#weightDemoTitle').textContent = `${BASE_NAMES[sourceBase]}转${BASE_NAMES[targetBase]}`;
    $('#weightDemoValue').textContent = `${C.groupBinary(source)}${BASE_SUBS[sourceBase]} → ${result}${state.weightStep === total ? BASE_SUBS[targetBase] : ''}`;

    const copy = weightStepCopy(model, total);
    $('#weightStepCount').textContent = copy.count;
    $('#weightStepTitle').textContent = copy.title;
    $('#weightStepText').innerHTML = copy.text;
    renderWeightTable(model, total);
    renderWeightFormula(model, total);

    $('#weightPrev').disabled = state.weightStep === 0;
    $('#weightNext').disabled = state.weightStep === total;
    $('#weightNext').textContent = state.weightStep === total - 1 ? '查看结果 →' : state.weightStep === total ? '已完成' : '下一步 →';
    $('#weightProgress').style.width = `${state.weightStep / total * 100}%`;
    const playButton = $('#weightPlay');
    playButton.classList.toggle('is-playing', state.playing);
    playButton.querySelector('.play-icon').textContent = state.playing ? 'Ⅱ' : '▶';
    playButton.querySelector('span:last-child').textContent = state.playing ? '暂停演示' : '自动演示';

    const explainer = $('.step-explainer');
    explainer.classList.remove('refresh');
    void explainer.offsetWidth;
    explainer.classList.add('refresh');
  }

  function stopWeightPlayback() {
    clearInterval(weightTimer);
    weightTimer = null;
    state.playing = false;
    const playButton = $('#weightPlay');
    if (playButton) {
      playButton.classList.remove('is-playing');
      playButton.querySelector('.play-icon').textContent = '▶';
      playButton.querySelector('span:last-child').textContent = '自动演示';
    }
  }

  function nextWeightStep() {
    const total = weightModel().length + 1;
    if (state.weightStep < total) {
      state.weightStep += 1;
      renderWeight();
    }
    if (state.weightStep === total) stopWeightPlayback();
  }

  $$('[data-weight-mode]').forEach(button => {
    button.addEventListener('click', () => {
      stopWeightPlayback();
      state.weightMode = button.dataset.weightMode;
      state.weightStep = 0;
      renderWeight();
    });
  });
  $('#weightPrev').addEventListener('click', () => {
    stopWeightPlayback();
    state.weightStep = Math.max(0, state.weightStep - 1);
    renderWeight();
  });
  $('#weightNext').addEventListener('click', () => {
    stopWeightPlayback();
    nextWeightStep();
  });
  $('#weightPlay').addEventListener('click', () => {
    if (state.playing) {
      stopWeightPlayback();
      return;
    }
    const total = weightModel().length + 1;
    if (state.weightStep === total) state.weightStep = 0;
    state.playing = true;
    renderWeight();
    weightTimer = setInterval(nextWeightStep, 1400);
  });
  $('#weightTable').addEventListener('click', event => {
    const row = event.target.closest('[data-weight-row]');
    if (!row) return;
    stopWeightPlayback();
    state.weightStep = Number(row.dataset.weightRow) + 1;
    renderWeight();
  });

  // Four-bit grouping and the 8421 method
  function bridgeModel() {
    return state.bridgeMode === 'bin-hex'
      ? { direction: 'bin-hex', details: C.binaryToHexDetails(state.value), items: C.binaryToHexDetails(state.value).groups }
      : { direction: 'hex-bin', details: C.hexToBinaryDetails(state.value), items: C.hexToBinaryDetails(state.value).digits };
  }

  function bridgeStepCopy(model, total) {
    const step = state.bridgeStep;
    if (model.direction === 'bin-hex') {
      const details = model.details;
      if (step === 0) {
        const padding = details.padding
          ? `原数有 ${details.binary.length} 位，最左侧需要补 <code>${details.padding} 个 0</code>，补 0 不改变数值。`
          : `原数有 ${details.binary.length} 位，正好是 4 的倍数，不需要补 0。`;
        return { count: '分组', title: '第一步：从右往左，每 4 位一组', text: `${padding} 得到 <code>${details.groups.map(group => group.bits).join(' ')}</code>。` };
      }
      if (step === total) {
        return { count: '完成', title: '最后一步：把各组结果按顺序拼接', text: `每一组都已经得到一个十六进制位。从左往右写出，就是 <code>${details.hex}${BASE_SUBS[16]}</code>。` };
      }
      const group = details.groups[step - 1];
      return {
        count: `${step} / ${model.items.length}`, title: `第 ${step} 组：${group.bits} → ${group.hex}`,
        text: `组内位权依次是 8、4、2、1：${group.products.join(' + ')} = ${group.value}。${group.value >= 10 ? `${group.value} 在十六进制中写作 <code>${group.hex}</code>。` : `所以这一组写作 <code>${group.hex}</code>。`}`
      };
    }

    const details = model.details;
    if (step === 0) {
      return { count: '拆位', title: '第一步：每个十六进制位独立处理', text: `<code>${details.hex}${BASE_SUBS[16]}</code> 有 ${model.items.length} 位。每一位都展开成 4 个二进制位，即使开头是 0 也要写满。` };
    }
    if (step === total) {
      return { count: '完成', title: '最后一步：把每组 4 位按顺序拼接', text: `得到 <code>${details.digits.map(digit => digit.bits).join(' ')}</code>。最左侧的前导 0 可以省略，但每组内部的 0 不能丢。` };
    }
    const digit = details.digits[step - 1];
    const sum = digit.sumTerms.length ? digit.sumTerms.join(' + ') : '0';
    return {
      count: `${step} / ${model.items.length}`, title: `${digit.char}（${digit.value}）→ ${digit.bits}`,
      text: `用 8、4、2、1 凑出 ${digit.value}：<code>${digit.value} = ${sum}</code>。用到的位权下面写 1，其余写 0，所以是 <code>${digit.bits}</code>。`
    };
  }

  function renderNibbles(model, total) {
    const step = state.bridgeStep;
    const revealed = step === total ? model.items.length : step;
    $('#nibbleGrid').innerHTML = model.items.map((item, index) => {
      const isRevealed = index < revealed;
      const rowClass = step === index + 1 ? 'current' : isRevealed ? 'done' : 'pending';
      if (model.direction === 'bin-hex') {
        return `<article class="nibble-card ${rowClass}" data-bridge-row="${index}" tabindex="0" role="button" aria-label="查看第${index + 1}组 ${item.bits}">
          <div class="nibble-card-head"><span>第 ${index + 1} 组</span><strong>8421 法</strong></div>
          <div class="bit-row">${item.bitValues.map((bit, bitIndex) => `<div class="bit-cell"><span>${C.WEIGHTS_8421[bitIndex]}</span><strong>${bit}</strong></div>`).join('')}</div>
          <div class="nibble-math">${isRevealed ? `${item.products.join(' + ')} = ${item.value}` : '每一位 × 对应位权，再相加'}</div>
          <div class="nibble-output"><span>十六进制位</span><strong>${isRevealed ? item.hex : '?'}</strong></div>
        </article>`;
      }
      const sum = item.sumTerms.length ? item.sumTerms.join(' + ') : '0';
      return `<article class="nibble-card ${rowClass}" data-bridge-row="${index}" tabindex="0" role="button" aria-label="查看十六进制位 ${item.char}">
        <div class="nibble-card-head"><span>第 ${index + 1} 位</span><strong>${item.char} = ${item.value}</strong></div>
        <div class="bit-row">${C.WEIGHTS_8421.map((weight, bitIndex) => `<div class="bit-cell"><span>${weight}</span><strong>${isRevealed ? item.bitValues[bitIndex] : '?'}</strong></div>`).join('')}</div>
        <div class="nibble-math">${isRevealed ? `${item.value} = ${sum}` : `用 8、4、2、1 凑出 ${item.value}`}</div>
        <div class="nibble-output"><span>写满 4 位</span><strong>${isRevealed ? item.bits : '????'}</strong></div>
      </article>`;
    }).join('');
  }

  function renderBridge() {
    const model = bridgeModel();
    const total = model.items.length + 1;
    state.bridgeStep = Math.min(state.bridgeStep, total);
    $$('[data-bridge-mode]').forEach(button => {
      const active = button.dataset.bridgeMode === state.bridgeMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });

    const isBinHex = model.direction === 'bin-hex';
    const sourceBase = isBinHex ? 2 : 16;
    const targetBase = isBinHex ? 16 : 2;
    const source = C.toBase(state.value, sourceBase);
    $('#bridgeDemoTitle').textContent = `${BASE_NAMES[sourceBase]}转${BASE_NAMES[targetBase]}`;
    $('#bridgeDemoValue').textContent = `${isBinHex ? C.groupBinary(source) : source}${BASE_SUBS[sourceBase]} → ${state.bridgeStep === total ? (isBinHex ? model.details.hex : C.groupBinary(model.details.binary)) : '?'}${state.bridgeStep === total ? BASE_SUBS[targetBase] : ''}`;

    $('#groupingNotice').innerHTML = isBinHex
      ? `从右往左，每 4 位一组　→　<strong>${model.details.groups.map(group => group.bits).join('　')}</strong>${model.details.padding ? `　（左侧补 ${model.details.padding} 个 0）` : ''}`
      : `一位拆成四位　→　<strong>${model.details.hex.split('').join('　→　')}</strong>　（每一位都使用 8、4、2、1）`;

    const copy = bridgeStepCopy(model, total);
    $('#bridgeStepCount').textContent = copy.count;
    $('#bridgeStepTitle').textContent = copy.title;
    $('#bridgeStepText').innerHTML = copy.text;
    renderNibbles(model, total);

    if (state.bridgeStep === total) {
      $('#bridgeResult').innerHTML = isBinHex
        ? `${model.details.groups.map(group => group.bits).join(' ')}<sub>2</sub> = ${model.details.groups.map(group => group.hex).join(' · ')} = <span>${model.details.hex}</span><sub>16</sub><small>分组只是帮助计算，最后把十六进制位直接拼接。</small>`
        : `${model.details.hex}<sub>16</sub> = <span>${model.details.digits.map(digit => digit.bits).join(' ')}</span><sub>2</sub><small>完整展开为 ${model.details.binary}；省略最左侧前导 0 后，规范写法是 ${model.details.canonicalBinary}。</small>`;
    } else {
      $('#bridgeResult').innerHTML = '';
    }

    $('#bridgePrev').disabled = state.bridgeStep === 0;
    $('#bridgeNext').disabled = state.bridgeStep === total;
    $('#bridgeNext').textContent = state.bridgeStep === 0 ? '看第一组 →' : state.bridgeStep === total - 1 ? '查看结果 →' : state.bridgeStep === total ? '已完成' : '看下一组 →';
    $('#bridgeProgress').style.width = `${state.bridgeStep / total * 100}%`;
  }

  $$('[data-bridge-mode]').forEach(button => {
    button.addEventListener('click', () => {
      state.bridgeMode = button.dataset.bridgeMode;
      state.bridgeStep = 0;
      renderBridge();
    });
  });
  $('#bridgePrev').addEventListener('click', () => {
    state.bridgeStep = Math.max(0, state.bridgeStep - 1);
    renderBridge();
  });
  $('#bridgeNext').addEventListener('click', () => {
    const total = bridgeModel().items.length + 1;
    state.bridgeStep = Math.min(total, state.bridgeStep + 1);
    renderBridge();
  });
  $('#bridgeReset').addEventListener('click', () => {
    state.bridgeStep = 0;
    renderBridge();
  });
  function selectBridgeCard(element) {
    const card = element.closest('[data-bridge-row]');
    if (!card) return;
    state.bridgeStep = Number(card.dataset.bridgeRow) + 1;
    renderBridge();
  }
  $('#nibbleGrid').addEventListener('click', event => selectBridgeCard(event.target));
  $('#nibbleGrid').addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectBridgeCard(event.target);
    }
  });

  $('#referenceGrid').innerHTML = Array.from({ length: 16 }, (_, value) => {
    const bits = value.toString(2).padStart(4, '0');
    const sumTerms = C.WEIGHTS_8421.filter((weight, index) => bits[index] === '1');
    return `<div class="reference-item"><strong>${value.toString(16).toUpperCase()}</strong><code>${bits}</code><span>${value} = ${sumTerms.join(' + ') || '0'}</span></div>`;
  }).join('');

  // Practice: one question for each of the six conversion paths
  const questions = [
    { from: 2, to: 10, source: '10110', answer: '22', method: '权值法', hint: '从右往左标出 1、2、4、8、16，只把二进制位为 1 的位权相加。', explanation: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 22。' },
    { from: 10, to: 2, source: '45', answer: '101101', method: '权值法', hint: '45 里有一个 32；剩下 13，再拆成 8、4、1。', explanation: '45 = 32 + 8 + 4 + 1。对应位权 32、16、8、4、2、1，各位是 1、0、1、1、0、1。' },
    { from: 16, to: 10, source: '2F', answer: '47', method: '权值法', hint: '2 在 16¹ 位，F 在 16⁰ 位；F 表示 15。', explanation: '2×16 + 15×1 = 32 + 15 = 47。' },
    { from: 10, to: 16, source: '173', answer: 'AD', method: '权值法', hint: '173 里有 10 个 16，还剩 13；10 和 13 分别对应哪个字母？', explanation: '173 = 10×16 + 13×1。10 写作 A，13 写作 D，所以结果是 AD。' },
    { from: 2, to: 16, source: '101111', answer: '2F', method: '4 位分组 + 8421', hint: '从右往左每 4 位一组，左侧补两个 0，得到 0010 1111。', explanation: '0010 = 2；1111 = 8+4+2+1 = 15 = F。拼接得到 2F。' },
    { from: 16, to: 2, source: 'A5', answer: '10100101', method: '逐位拆分 + 8421', hint: 'A = 10 = 8+2；5 = 4+1。每一位都要写满 4 个二进制位。', explanation: 'A = 1010，5 = 0101。按顺序拼接得到 1010 0101，即 10100101。' }
  ];
  const quizMainTemplate = $('#quizMain').innerHTML;

  function renderQuizDots() {
    $('#quizDots').innerHTML = questions.map((question, index) => {
      const answer = state.quizAnswers[index];
      const className = answer === true ? 'correct' : answer === false ? 'wrong' : index === state.quizIndex ? 'current' : '';
      return `<span class="quiz-dot ${className}" aria-label="第${index + 1}题${answer === true ? '正确' : answer === false ? '错误' : index === state.quizIndex ? '进行中' : '未作答'}"></span>`;
    }).join('');
    $('#quizScore').textContent = state.quizScore;
  }

  function renderQuiz() {
    renderQuizDots();
    const main = $('#quizMain');
    if (state.quizIndex >= questions.length) {
      const percentage = Math.round(state.quizScore / questions.length * 100);
      const message = state.quizScore === 6 ? '六条转换路径全部掌握，做得很扎实。' : state.quizScore >= 4 ? '核心方法已经掌握，再回顾一下答错的路径就更稳了。' : '先别急，回到上方跟着分步演示走一遍，再来挑战。';
      main.innerHTML = `<div class="quiz-result"><div class="result-ring">${percentage}%</div><span class="quiz-label">本次完成</span><h3>${state.quizScore} / 6 题正确</h3><p>${message} 记住：与十进制互转用权值法；二进制与十六进制互转先处理 4 位一组，再用 8421。</p><button type="button" class="button button-primary" id="quizRestart">再练一次 ↻</button></div>`;
      return;
    }

    const question = questions[state.quizIndex];
    state.quizAnswered = false;
    $('#quizNumber').textContent = `问题 ${String(state.quizIndex + 1).padStart(2, '0')} / 06`;
    $('#quizMethod').textContent = question.method;
    $('#quizQuestion').textContent = `把 ${question.source}${BASE_SUBS[question.from]} 转成${BASE_NAMES[question.to]}`;
    $('#quizEquation').innerHTML = `${question.source}<sub>${question.from}</sub> = <span>?</span><sub>${question.to}</sub>`;
    const input = $('#quizAnswer');
    input.value = '';
    input.disabled = false;
    input.removeAttribute('aria-invalid');
    $('#quizCheck').disabled = false;
    $('#quizHintText').hidden = true;
    $('#quizHintText').textContent = question.hint;
    $('#quizHint').hidden = false;
    $('#quizFeedback').hidden = true;
    $('#quizFeedback').className = 'quiz-feedback';
    $('#quizNext').hidden = true;
  }

  $('#quizMain').addEventListener('submit', event => {
    if (event.target.id !== 'quizForm') return;
    event.preventDefault();
    if (state.quizAnswered) return;
    const question = questions[state.quizIndex];
    const input = $('#quizAnswer');
    const feedback = $('#quizFeedback');
    const normalized = C.normalizeAnswer(input.value, question.to);
    if (normalized === null) {
      input.setAttribute('aria-invalid', 'true');
      feedback.className = 'quiz-feedback wrong';
      feedback.innerHTML = `<strong>先写一个符合${BASE_NAMES[question.to]}规则的答案</strong>目标进制只能使用对应的数码。`;
      feedback.hidden = false;
      return;
    }

    const correct = normalized === C.normalizeAnswer(question.answer, question.to);
    state.quizAnswered = true;
    state.quizAnswers[state.quizIndex] = correct;
    if (correct) state.quizScore += 1;
    input.disabled = true;
    input.removeAttribute('aria-invalid');
    $('#quizCheck').disabled = true;
    feedback.className = `quiz-feedback ${correct ? 'correct' : 'wrong'}`;
    feedback.innerHTML = `<strong>${correct ? '回答正确，方法用对了。' : `这题的正确答案是 ${question.answer}。`}</strong><code>${question.explanation}</code>`;
    feedback.hidden = false;
    $('#quizNext').hidden = false;
    $('#quizNext').textContent = state.quizIndex === questions.length - 1 ? '查看成绩 →' : '下一题 →';
    renderQuizDots();
  });

  $('#quizMain').addEventListener('click', event => {
    if (event.target.closest('#quizHint')) {
      const hint = $('#quizHintText');
      hint.hidden = !hint.hidden;
    }
    if (event.target.closest('#quizNext')) {
      state.quizIndex += 1;
      renderQuiz();
      const input = $('#quizAnswer');
      if (input) input.focus({ preventScroll: true });
    }
    if (event.target.closest('#quizRestart')) {
      state.quizIndex = 0;
      state.quizScore = 0;
      state.quizAnswers = [];
      $('#quizMain').innerHTML = quizMainTemplate;
      renderQuiz();
    }
  });

  renderValue();
  renderWeight();
  renderBridge();
  renderQuiz();
})();

