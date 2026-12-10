(function initCryptoLab(global) {
  'use strict';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const MAX_VISUAL_TOKENS = 300;
  const MAX_MORSE_PLAYBACK_TOKENS = 300;

// Chrome 80 兼容：Element.replaceChildren 需要 Chrome 86+
  function replaceChildren(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    for (let index = 1; index < arguments.length; index += 1) node.append(arguments[index]);
  }

  function caesarTransform(text, shift) {
    const normalizedShift = ((shift % 26) + 26) % 26;
    return Array.from(text, (char) => {
      const code = char.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + normalizedShift) % 26) + 65);
      }
      if (code >= 97 && code <= 122) {
        return String.fromCharCode(((code - 97 + normalizedShift) % 26) + 97);
      }
      return char;
    }).join('');
  }

  function assertRailCount(railCount) {
    if (!Number.isInteger(railCount) || railCount < 2 || railCount > 8) {
      throw new RangeError('栏数必须是 2 到 8 之间的整数。');
    }
  }

  function railRows(length, railCount) {
    const rows = Array.from({ length: railCount }, () => []);
    const cycle = railCount * 2 - 2;
    for (let index = 0; index < length; index += 1) {
      const position = index % cycle;
      const row = position < railCount ? position : cycle - position;
      rows[row].push(index);
    }
    return rows;
  }

  function railFenceEncrypt(text, railCount) {
    assertRailCount(railCount);
    const chars = Array.from(text);
    const rows = railRows(chars.length, railCount);
    return rows.map((indices) => indices.map((index) => chars[index]).join('')).join('');
  }

  function railFenceDecrypt(text, railCount) {
    assertRailCount(railCount);
    const chars = Array.from(text);
    const rows = railRows(chars.length, railCount);
    const result = new Array(chars.length);
    let offset = 0;
    rows.forEach((indices) => {
      indices.forEach((index, rowIndex) => {
        result[index] = chars[offset + rowIndex];
      });
      offset += indices.length;
    });
    return result.join('');
  }

  function getPigpenTokens(text) {
    return Array.from(text, (char, index) => {
      const upper = char.toUpperCase();
      if (ALPHABET.includes(upper) && upper.length === 1) {
        return { type: 'letter', char, index, symbolId: `pigpen-${upper}` };
      }
      if (/\s/u.test(char)) {
        return { type: 'space', char, index };
      }
      return { type: 'unsupported', char, index };
    });
  }

  function decodePigpenSymbols(symbolIds) {
    return symbolIds.map((symbolId) => {
      if (symbolId === '/') return ' ';
      return symbolId.replace(/^pigpen-/, '');
    }).join('');
  }

  function xorBytes(bytes, keyBytes) {
    if (bytes.length !== keyBytes.length) {
      throw new RangeError(`需要 ${bytes.length} 字节密钥，当前为 ${keyBytes.length} 字节。`);
    }
    return Uint8Array.from(bytes, (byte, index) => byte ^ keyBytes[index]);
  }

  function hexToBytes(hex) {
    const normalized = hex.replace(/\s/g, '');
    if (!normalized) throw new Error('请输入十六进制内容。');
    if (normalized.length % 2 !== 0) throw new Error('十六进制内容必须包含偶数位字符。');
    if (!/^[0-9a-fA-F]+$/.test(normalized)) throw new Error('只能使用 0–9 和 a–f 表示十六进制。');
    const bytes = new Uint8Array(normalized.length / 2);
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Number.parseInt(normalized.slice(index * 2, index * 2 + 2), 16);
    }
    return bytes;
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function xorTextWithHexKey(text, hexKey) {
    const plainBytes = new TextEncoder().encode(text);
    if (!plainBytes.length) throw new Error('请输入要加密的文本。');
    const keyBytes = hexToBytes(hexKey);
    return bytesToHex(xorBytes(plainBytes, keyBytes));
  }

  function decryptHexWithHexKey(cipherHex, keyHex) {
    const plainBytes = xorBytes(hexToBytes(cipherHex), hexToBytes(keyHex));
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(plainBytes);
    } catch (error) {
      throw new Error('解密结果不是有效的 UTF-8 文本，请检查密文和密钥。', { cause: error });
    }
  }

  function generateDemoKey(length) {
    if (!Number.isInteger(length) || length < 1) {
      throw new RangeError('随机密钥长度必须是正整数。');
    }
    if (!global.crypto || !global.crypto.getRandomValues) {
      throw new Error('当前浏览器无法生成演示随机密钥，请手动输入等长密钥。');
    }
    return global.crypto.getRandomValues(new Uint8Array(length));
  }

  const SUBSTITUTION_ALPHABET = 'QWERTYUIOPASDFGHJKLZXCVBNM';
  const SUBSTITUTION_PLAINTEXT = 'THE MEETING AT THE OLD LIBRARY WILL BEGIN AT NOON';
  const REUSE_DEMO_KEY = '5aa1c3097f42e1b0d46c8f932f11';

  function substitutionEncrypt(text) {
    return Array.from(text, (char) => {
      const index = ALPHABET.indexOf(char);
      return index === -1 ? char : SUBSTITUTION_ALPHABET[index];
    }).join('');
  }

  function applySubstitutionMapping(ciphertext, mapping) {
    return Array.from(ciphertext, (char) => {
      const upper = char.toUpperCase();
      if (!ALPHABET.includes(upper) || upper.length !== 1) return char;
      return mapping[upper] || '·';
    }).join('');
  }

  function validateSubstitutionMapping(mapping) {
    const errors = [];
    const seen = new Map();
    Object.entries(mapping).forEach(([cipher, plain]) => {
      if (!/^[A-Z]$/.test(cipher)) errors.push(`密文键 ${cipher} 不是 A–Z 字母。`);
      if (plain && !/^[A-Z]$/.test(plain)) errors.push(`${cipher} 的映射值不是 A–Z 字母。`);
      if (!plain || !/^[A-Z]$/.test(plain)) return;
      if (seen.has(plain)) {
        errors.push(`明文字母 ${plain} 被重复分配给 ${seen.get(plain)} 和 ${cipher}。`);
      } else seen.set(plain, cipher);
    });
    return errors;
  }

  function letterFrequencies(text) {
    const counts = Object.fromEntries(Array.from(ALPHABET, (letter) => [letter, 0]));
    let total = 0;
    Array.from(text.toUpperCase()).forEach((char) => {
      if (!Object.prototype.hasOwnProperty.call(counts, char)) return;
      counts[char] += 1;
      total += 1;
    });
    return Array.from(ALPHABET, (letter) => ({
      letter,
      count: counts[letter],
      percent: total ? counts[letter] / total * 100 : 0,
    }));
  }

  function cribDrag(cipherAHex, cipherBHex, crib, offset) {
    const cipherA = hexToBytes(cipherAHex);
    const cipherB = hexToBytes(cipherBHex);
    if (cipherA.length !== cipherB.length) throw new RangeError('两条密文必须等长。');
    if (!/^[\x20-\x7E]+$/u.test(crib)) throw new Error('crib 必须是非空的可打印 ASCII 文本。');
    if (!Number.isInteger(offset) || offset < 0 || offset + crib.length > cipherA.length) {
      throw new RangeError('crib 与偏移必须完整落在密文范围内。');
    }
    const relation = xorBytes(cipherA, cipherB);
    const cribBytes = new TextEncoder().encode(crib);
    const fragment = xorBytes(relation.slice(offset, offset + cribBytes.length), cribBytes);
    return String.fromCharCode(...fragment);
  }

  const CHALLENGE_PROGRESS_KEY = 'crypto-lab:challenge-progress:v1';
  const CHALLENGE_DATA = Object.freeze({
    'caesar-shift': {
      id: 'caesar-shift',
      number: '01',
      title: '凯撒位移推断',
      family: '单表代换',
      ciphertext: 'TLLA HA AOL VSK SPIYHYF HA UVVU',
      answer: 'MEET AT THE OLD LIBRARY AT NOON',
      parameterLabel: '尝试向前解密的位移',
      parameterMin: 1,
      parameterMax: 25,
      parameterDefault: 1,
      parameterUnit: '位',
      answerHelp: '保留明文中的单词空格；大小写和连续空格不影响验证。',
      hints: [
        '先观察单词长度和重复词，不要急着看答案。尝试一个位移，读一读预览是否出现常见英文单词。',
        '密文 HA 出现了两次。把它与常见英文双字母词对照，再检查这个猜测能否让其他单词也变得可读。',
        '锚点：密文 TLLA 对应明文 MEET。比较 T 与 M 的字母位置，反推其余文本使用的位移。',
      ],
      explanation: '凯撒加密把每个字母移动相同距离。T 到 M 需要向前移动 7 位，因此用 −7 解密；得到 MEET 后，同一规则还原文本为 MEET AT THE OLD LIBRARY AT NOON。25 种非零位移可以在完成挑战后逐一比较。',
    },
    'rail-fence': {
      id: 'rail-fence',
      number: '02',
      title: '栅栏栏数推断',
      family: '位置置换',
      ciphertext: 'WECRLTEERDSOEEFEAOCAIVDEN',
      answer: 'WEAREDISCOVEREDFLEEATONCE',
      parameterLabel: '尝试还原的栏数',
      parameterMin: 2,
      parameterMax: 8,
      parameterDefault: 2,
      parameterUnit: '栏',
      answerHelp: '本题沿用经典向量，提交不含空格的 25 个英文字母。',
      hints: [
        '先回想之字形路径：解密不是简单倒序。选择少量栏数，观察预览开头是否像英文，而不是先枚举所有结果。',
        '密文按栏分段。若尝试 3 栏，第一栏取自之字形的顶端位置，第二栏包含上下折返经过的位置。',
        '锚点：正确明文以 WEAREDISCOVERED 开头。利用这个片段检查你当前选择的栏数，再继续还原文本。',
      ],
      explanation: '3 栏之字形会先写顶端一栏，再写中间折返一栏，最后写底端一栏。将密文按各栏应有的字符数切开并沿原路径读回，就得到 WEAREDISCOVEREDFLEEATONCE。字母本身没有改变，只有位置发生变化。',
    },
    substitution: {
      id: 'substitution',
      kind: 'substitution',
      number: '03',
      title: '单表代换映射',
      family: '统计分析',
      ciphertext: substitutionEncrypt(SUBSTITUTION_PLAINTEXT),
      answer: SUBSTITUTION_PLAINTEXT,
      hints: [
        '先比较密文字母频率和常见英文词型。保留尚未确定的映射为占位符，每次只提出自己能解释的假设。',
        '密文 ZIT 出现了两次，三个不同字母的短词值得优先猜测。也可先尝试把高频密文字母与 E、T 等常见明文字母对应。',
        '锚点：密文字母 Z 对应明文字母 T。把这个映射填入后，观察哪些词型变得更清楚。',
      ],
      explanation: '本题使用固定字母表 QWERTYUIOPASDFGHJKLZXCVBNM 作为明文 A–Z 的密文替换表。解密时使用它的逆映射。频率和重复词型能帮助提出候选，但最终仍要检查所有映射是否一对一，以及还原句是否连贯。',
    },
    reuse: {
      id: 'reuse',
      kind: 'reuse',
      number: '04',
      title: '弗纳姆密钥复用',
      family: '已知明文猜测',
      cipherA: xorTextWithHexKey('ATTACK AT DAWN', REUSE_DEMO_KEY),
      cipherB: xorTextWithHexKey('DEFEND AT NOON', REUSE_DEMO_KEY),
      answer: 'DEFEND AT NOON',
      hints: [
        '先计算 C₁ ⊕ C₂。相同密钥流被消去后，结果等于 P₁ ⊕ P₂；这就是拖入已知明文猜测的基础。',
        '尝试常见英文词及其位置。若猜测正确，另一条消息在相同位置应出现可读片段；若不正确，片段通常缺乏意义。',
        '锚点：第一条消息从 ATTACK 开始。把它放在偏移 0，观察第二条消息的前六个字母。',
      ],
      explanation: '两条等长消息复用同一密钥时，C₁ ⊕ C₂ = P₁ ⊕ P₂。把第一条消息的已知片段与这个关系异或，就能得到第二条消息对应位置的内容。本样本可恢复 DEFEND AT NOON，但这不表示任何复用样本都能轻易被完整还原。',
    },
    keyspace: {
      id: 'keyspace',
      kind: 'keyspace',
      number: '05',
      title: '现代密钥空间判断',
      family: '数量级与场景',
      answer: '128 位密钥不能按凯撒方式现实穷举，但安全性不只由长度决定',
      hints: [
        '先比较候选数量，而不是比较名称。凯撒只有 25 种非零位移，128 位密钥则有 2¹²⁸ 种可能。',
        '把数量级与每秒尝试次数联系起来。即使尝试速度非常快，2¹²⁸ 仍与几十次尝试不在同一个现实尺度。',
        '锚点：2¹⁰ 约为一千，2²⁰ 约为一百万；继续翻倍可以帮助你理解 2¹²⁸ 的巨大数量级。',
      ],
      explanation: '128 位密钥有 2¹²⁸ 个候选，不能像凯撒的 25 种位移那样现实地逐一尝试。但密钥长只是安全条件之一，算法弱点、错误工作模式、随机数和密钥管理仍可能破坏安全性，不能推出“绝对安全”。',
    },
  });

  const QUIZ_QUESTIONS = Object.freeze([
    {
      id: 'transposition',
      prompt: '关于置换与代换，哪一种变化只重新安排字符的位置，而不把字符换成别的符号？',
      choices: [
        { id: 'caesar', text: '凯撒位移' },
        { id: 'rail', text: '栅栏密码的置换路径' },
        { id: 'pigpen', text: '猪圈图形代换' },
      ],
      answer: 'rail',
      explanation: '置换改变位置，字符本身不变；凯撒和猪圈都把原字符替换为其他字母或图形。',
    },
    {
      id: 'encoding',
      prompt: '关于摩斯电码，哪项说法正确？',
      choices: [
        { id: 'secret', text: '只要别人不熟悉点划，就能提供可靠机密性' },
        { id: 'encoding', text: '它是公开规则的编码，不等于加密' },
        { id: 'hash', text: '它是一种不可逆的杂凑算法' },
      ],
      answer: 'encoding',
      explanation: '编码解决信息表示问题，规则可以公开；摩斯点划不需要秘密密钥，因此不提供密码学意义上的机密性。',
    },
    {
      id: 'otp',
      prompt: '一次一密要具有理论上的完善保密性，必须满足哪组条件？',
      choices: [
        { id: 'short', text: '密钥比明文短一些，并重复循环使用' },
        { id: 'memorable', text: '使用容易记忆的固定口令作为密钥' },
        { id: 'random', text: '密钥真正随机、与明文等长、保持秘密且绝不复用' },
      ],
      answer: 'random',
      explanation: '随机、等长、保密和绝不复用缺一不可；循环密钥、固定口令或复用都会破坏一次一密的前提。',
    },
    {
      id: 'reuse',
      prompt: '两条等长消息复用同一弗纳姆密钥流时，密文异或会泄露什么关系？',
      choices: [
        { id: 'relation', text: 'C₁ ⊕ C₂ = P₁ ⊕ P₂，密钥流被消去' },
        { id: 'key', text: '直接得到唯一密钥，不需要任何其他线索' },
        { id: 'nothing', text: '密钥流仍然存在，因此不会产生任何可利用关系' },
      ],
      answer: 'relation',
      explanation: '相同密钥流在异或中抵消，留下两条明文的异或。已知明文猜测可借此推导另一消息片段，但不等于无条件恢复唯一密钥。',
    },
    {
      id: 'symmetric',
      prompt: '对称密码体制中，通信双方如何使用密钥？',
      choices: [
        { id: 'same', text: '使用同一秘密密钥加密和解密，并需安全分发密钥' },
        { id: 'public', text: '加密密钥必须公开，解密密钥可以写在密文旁边' },
        { id: 'none', text: '不需要密钥，只要保密算法名称即可' },
      ],
      answer: 'same',
      explanation: '对称加密和解密使用同一密钥，通常适合大量数据；密钥分发和保管是实际系统必须解决的问题。',
    },
    {
      id: 'asymmetric',
      prompt: '关于公钥与私钥的角色，哪项同时正确描述了机密性和数字签名？',
      choices: [
        { id: 'reversed', text: '机密性用发送者私钥加密，签名用接收者公钥生成' },
        { id: 'correct', text: '机密性用接收者公钥加密、接收者私钥解密；签名用签名者私钥生成、签名者公钥验证' },
        { id: 'same', text: '所有操作都使用同一把公开密钥，私钥不再重要' },
      ],
      answer: 'correct',
      explanation: '公钥可以公开，私钥必须保密。加密面向接收者，签名归属于签名者；签名通常对消息摘要进行标准规定的签名运算，不是笼统地加密整个消息。',
    },
    {
      id: 'sm3-sm4',
      prompt: '关于 SM3 与 SM4 的用途和参数，哪项正确？',
      choices: [
        { id: 'reversible', text: 'SM3 是可逆加密，SM4 只能生成数字签名' },
        { id: 'correct', text: 'SM3 输出 256 位杂凑摘要；SM4 的分组长度和密钥长度均为 128 位' },
        { id: 'same', text: '二者都是公钥算法，可以互相替代完成签名' },
      ],
      answer: 'correct',
      explanation: 'SM3 是密码杂凑算法，不是加密，也不能从摘要逆推出原文；SM4 是对称分组密码，用于数据加密。',
    },
    {
      id: 'sm2',
      prompt: '哪组用途属于 SM2 椭圆曲线公钥密码？',
      choices: [
        { id: 'hash', text: '只生成固定长度摘要，而且不需要密钥' },
        { id: 'stream', text: '只生成与明文异或的序列密钥流' },
        { id: 'public-key', text: '数字签名、密钥交换和公钥加密等公钥密码功能' },
      ],
      answer: 'public-key',
      explanation: 'SM2 可支持数字签名、密钥交换和公钥加密，但不同模式有各自的流程与标准，不能把它们混为一谈。',
    },
  ]);

  function checkQuizAnswer(questionId, choiceId) {
    const question = QUIZ_QUESTIONS.find((item) => item.id === questionId);
    if (!question || !question.choices.some((choice) => choice.id === choiceId)) return false;
    return question.answer === choiceId;
  }

  const COMMERCIAL_SCENARIOS = Object.freeze([
    {
      id: 'data-encryption',
      prompt: '教学系统要演示大量文件的对称加密，明确要求分组长度和密钥长度均为 128 位。应选择哪种算法？',
      answer: 'sm4',
      explanations: {
        sm2: 'SM2 是公钥密码，不是题目要求的分组密码。',
        sm3: 'SM3 只生成摘要，不能解密还原文件。',
        sm4: 'SM4 是分组密码，分组长度和密钥长度均为 128 位；实际系统还需选择正确工作模式并管理密钥。',
        zuc: 'ZUC 是序列密码，不符合题目指定的分组密码条件。',
      },
    },
    {
      id: 'integrity',
      prompt: '需要为文件生成 256 位摘要，用于后续完整性比对，不要求从摘要还原文件。应选择哪种算法？',
      answer: 'sm3',
      explanations: {
        sm2: 'SM2 的签名流程会用到杂凑，但 SM2 本身不是这个固定摘要函数。',
        sm3: 'SM3 输出 256 位杂凑摘要，适合此处的完整性场景；摘要比对仍需可信的基准值。',
        sm4: 'SM4 用于可逆的数据加密，不是杂凑算法。',
        zuc: 'ZUC 生成密钥流，不是固定长度杂凑算法。',
      },
    },
    {
      id: 'signing',
      prompt: '签名者要用自己的私钥生成数字签名，并让验证者用对应公钥验证。哪种算法提供这类公钥密码功能？',
      answer: 'sm2',
      explanations: {
        sm2: 'SM2 支持数字签名。签名者保管私钥，验证者使用签名者公钥，并遵循相应标准流程。',
        sm3: 'SM3 可承担签名流程中的杂凑步骤，但不能单独生成或验证公钥签名。',
        sm4: 'SM4 使用同一秘密密钥加解密，不提供这种公钥验证关系。',
        zuc: 'ZUC 是序列密码，不提供公钥数字签名。',
      },
    },
    {
      id: 'mobile-stream',
      prompt: '移动通信教学案例需要展示序列密码生成密钥流，并强调初始向量的正确使用。应查阅哪种算法？',
      answer: 'zuc',
      explanations: {
        sm2: 'SM2 是椭圆曲线公钥密码，不是序列密码。',
        sm3: 'SM3 是密码杂凑算法，不生成用于逐字节异或的序列密钥流。',
        sm4: 'SM4 是分组密码，不符合这个序列密码案例。',
        zuc: 'ZUC 是序列密码，常与移动通信场景联系；实际使用必须正确管理密钥与初始向量。',
      },
    },
  ]);

  function normalizeChallengeAnswer(text) {
    return text.trim().replace(/\s+/gu, ' ').toUpperCase();
  }

  function checkChallengeAnswer(id, guess) {
    const challenge = CHALLENGE_DATA[id];
    if (!challenge) throw new Error(`未知挑战：${id}`);
    return normalizeChallengeAnswer(guess) === normalizeChallengeAnswer(challenge.answer);
  }

  function emptyChallengeProgress() {
    return { version: 1, challenges: {} };
  }

  function loadProgress(storage) {
    const serialized = storage.getItem(CHALLENGE_PROGRESS_KEY);
    if (!serialized) return emptyChallengeProgress();
    let parsed;
    try { parsed = JSON.parse(serialized); } catch (error) { return emptyChallengeProgress(); }
    if (!parsed || parsed.version !== 1 || !parsed.challenges || typeof parsed.challenges !== 'object') {
      return emptyChallengeProgress();
    }
    const progress = emptyChallengeProgress();
    Object.keys(CHALLENGE_DATA).forEach((id) => {
      const record = parsed.challenges[id];
      if (!record || !Number.isInteger(record.attempts) || record.attempts < 0
        || !Number.isInteger(record.hintLevel) || record.hintLevel < 0 || record.hintLevel > 3
        || typeof record.completed !== 'boolean') return;
      progress.challenges[id] = {
        attempts: record.attempts,
        hintLevel: record.hintLevel,
        completed: record.completed,
      };
    });
    return progress;
  }

  function saveProgress(storage, progress) {
    storage.setItem(CHALLENGE_PROGRESS_KEY, JSON.stringify(progress));
  }

  const MORSE_CODES = Object.freeze({
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
    G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
    M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
    S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
    5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.',
    '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
    '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
    '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.',
    '$': '...-..-', '@': '.--.-.',
  });
  const MORSE_CHARACTERS = Object.freeze(
    Object.fromEntries(Object.entries(MORSE_CODES).map(([char, code]) => [code, char]))
  );

  function textToMorseTokens(text) {
    return Array.from(text, (char, index) => {
      if (/\s/u.test(char)) return { char, index, code: '/', supported: true };
      const upper = char.toUpperCase();
      const code = MORSE_CODES[upper];
      return code
        ? { char: upper, index, code, supported: true }
        : { char, index, supported: false };
    });
  }

  function morseToText(input) {
    const errors = [];
    if (!input.trim()) return { text: '', errors };
    const tokens = input.trim().split(/\s+/u);
    const text = tokens.map((token, index) => {
      if (token === '/') return ' ';
      const char = MORSE_CHARACTERS[token];
      if (char) return char;
      errors.push({ index, token, message: '无法识别的摩斯符号序列。' });
      return '?';
    }).join('');
    return { text, errors };
  }

  function assertMorseWpm(wpm) {
    if (!Number.isFinite(wpm) || wpm < 5 || wpm > 30) {
      throw new RangeError('速度必须是 5 到 30 WPM。');
    }
  }

  function buildMorseTimeline(text, wpm) {
    assertMorseWpm(wpm);
    const tokens = textToMorseTokens(text);
    if (tokens.length > MAX_MORSE_PLAYBACK_TOKENS) {
      throw new RangeError(`播放内容较长，请将文字控制在 ${MAX_MORSE_PLAYBACK_TOKENS} 个字符以内后再播放。`);
    }
    const unsupported = tokens.find((token) => !token.supported);
    if (unsupported) {
      throw new Error(`位置 ${unsupported.index + 1} 的“${unsupported.char}”超出国际摩斯电码的直接表示范围。`);
    }
    if (!tokens.some((token) => token.code && token.code !== '/')) {
      throw new Error('请输入至少一个可转换的字母、数字或标点。');
    }
    const unit = 1.2 / wpm;
    const events = [];
    let cursor = 0;
    let previousLetter = null;
    let crossedWord = false;

    function addEvent(type, duration, charIndex, symbolIndex, gapKind = null, symbol = null) {
      events.push({ type, start: cursor, duration, charIndex, symbolIndex, gapKind, symbol });
      cursor += duration;
    }

    tokens.forEach((token) => {
      if (token.code === '/') {
        crossedWord = previousLetter !== null;
        return;
      }
      if (previousLetter) {
        addEvent(
          'gap',
          (crossedWord ? 7 : 3) * unit,
          previousLetter.index,
          previousLetter.code.length - 1,
          crossedWord ? 'word' : 'letter'
        );
      }
      Array.from(token.code).forEach((symbol, symbolIndex) => {
        if (symbolIndex > 0) {
          addEvent('gap', unit, token.index, symbolIndex - 1, 'intra-character');
        }
        addEvent('tone', (symbol === '.' ? 1 : 3) * unit, token.index, symbolIndex, null, symbol);
      });
      previousLetter = token;
      crossedWord = false;
    });
    return events;
  }

  function createMorsePlayer(callbacks = {}) {
    let audioContext = null;
    let masterGain = null;
    let activeAudio = null;
    let events = [];
    let eventIndex = 0;
    let remainingMs = null;
    let eventStartedAt = 0;
    let timer = null;
    let state = 'stopped';
    let wpm = 15;
    let volume = 0.55;
    let generation = 0;
    let destroyed = false;
    let audioErrorShown = false;
    const now = () => global.performance ? global.performance.now() : Date.now();

    function notifyState(next) {
      state = next;
      if (callbacks.onStateChange) callbacks.onStateChange(state);
    }

    function clearTimer() {
      if (timer !== null) global.clearTimeout(timer);
      timer = null;
    }

    function stopAudio() {
      if (!activeAudio) return;
      const { oscillator, gain } = activeAudio;
      activeAudio = null;
      try { oscillator.stop(); } catch (error) { /* It may already have ended. */ }
      try { oscillator.disconnect(); } catch (error) { /* Optional cleanup. */ }
      try { gain.disconnect(); } catch (error) { /* Optional cleanup. */ }
    }

    function reportAudioError(message) {
      if (audioErrorShown) return;
      audioErrorShown = true;
      if (callbacks.onAudioError) callbacks.onAudioError(message);
    }

    async function ensureAudio() {
      const AudioContextClass = global.AudioContext || global.webkitAudioContext;
      if (!AudioContextClass) {
        reportAudioError('当前浏览器无法播放声音，仍可观看点划节拍。');
        return;
      }
      try {
        if (!audioContext) {
          audioContext = new AudioContextClass();
          masterGain = audioContext.createGain();
          masterGain.gain.setValueAtTime(volume, audioContext.currentTime);
          masterGain.connect(audioContext.destination);
        }
        if (audioContext.state === 'suspended') await audioContext.resume();
      } catch (error) {
        reportAudioError('声音播放未能启动，仍可观看点划节拍。');
      }
    }

    function startTone(durationMs) {
      if (!audioContext || audioContext.state !== 'running') return;
      const start = audioContext.currentTime;
      const duration = Math.max(durationMs / 1000, 0.01);
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(600, start);
      const fade = Math.min(0.006, duration / 4);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(1, start + fade);
      gain.gain.setValueAtTime(1, Math.max(start + fade, start + duration - fade));
      gain.gain.linearRampToValueAtTime(0, start + duration);
      oscillator.connect(gain);
      gain.connect(masterGain || audioContext.destination);
      activeAudio = { oscillator, gain };
      oscillator.start(start);
      oscillator.stop(start + duration);
    }

    function finish() {
      clearTimer();
      stopAudio();
      eventIndex = 0;
      remainingMs = null;
      notifyState('stopped');
      if (callbacks.onEvent) callbacks.onEvent(null, -1);
      if (callbacks.onComplete) callbacks.onComplete();
    }

    function scheduleCurrent(runGeneration) {
      if (destroyed || state !== 'playing' || runGeneration !== generation) return;
      if (eventIndex >= events.length) {
        finish();
        return;
      }
      const event = events[eventIndex];
      if (remainingMs === null) remainingMs = event.duration * 1000;
      if (callbacks.onEvent) callbacks.onEvent(event, eventIndex);
      if (event.type === 'tone') startTone(remainingMs);
      eventStartedAt = now();
      timer = global.setTimeout(() => {
        timer = null;
        stopAudio();
        eventIndex += 1;
        remainingMs = null;
        scheduleCurrent(runGeneration);
      }, Math.max(0, remainingMs));
    }

    async function play(text, requestedWpm = wpm) {
      if (destroyed) return;
      assertMorseWpm(requestedWpm);
      const nextEvents = buildMorseTimeline(text, requestedWpm);
      generation += 1;
      const runGeneration = generation;
      clearTimer();
      stopAudio();
      wpm = requestedWpm;
      events = nextEvents;
      eventIndex = 0;
      remainingMs = null;
      notifyState('preparing');
      await ensureAudio();
      if (destroyed || runGeneration !== generation || state !== 'preparing') return;
      notifyState('playing');
      scheduleCurrent(runGeneration);
    }

    function pause() {
      if (state === 'preparing') {
        generation += 1;
        notifyState('paused');
        return;
      }
      if (state !== 'playing') return;
      remainingMs = Math.max(0, remainingMs - (now() - eventStartedAt));
      clearTimer();
      stopAudio();
      notifyState('paused');
    }

    async function resume() {
      if (destroyed || state !== 'paused') return;
      generation += 1;
      const runGeneration = generation;
      notifyState('preparing-resume');
      await ensureAudio();
      if (destroyed || runGeneration !== generation || state !== 'preparing-resume') return;
      notifyState('playing');
      scheduleCurrent(runGeneration);
    }

    function stop() {
      generation += 1;
      clearTimer();
      stopAudio();
      eventIndex = 0;
      remainingMs = null;
      notifyState('stopped');
      if (callbacks.onEvent) callbacks.onEvent(null, -1);
    }

    function setWpm(nextWpm) {
      assertMorseWpm(nextWpm);
      if (nextWpm === wpm) return;
      const ratio = wpm / nextWpm;
      for (let index = eventIndex + 1; index < events.length; index += 1) {
        events[index].duration *= ratio;
      }
      let cursor = events[eventIndex]
        ? events[eventIndex].start + events[eventIndex].duration
        : 0;
      for (let index = eventIndex + 1; index < events.length; index += 1) {
        events[index].start = cursor;
        cursor += events[index].duration;
      }
      wpm = nextWpm;
    }

    function setVolume(nextVolume) {
      if (!Number.isFinite(nextVolume) || nextVolume < 0 || nextVolume > 1) {
        throw new RangeError('音量必须在 0 到 1 之间。');
      }
      volume = nextVolume;
      if (masterGain && audioContext) {
        masterGain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.005);
      }
    }

    function destroy() {
      destroyed = true;
      stop();
      if (audioContext && audioContext.state !== 'closed') {
        try {
          const closing = audioContext.close();
          if (closing && closing.catch) closing.catch(() => {});
        } catch (error) { /* Closing audio is best-effort cleanup. */ }
      }
      audioContext = null;
      masterGain = null;
    }

    return { play, pause, resume, stop, setWpm, setVolume, destroy };
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function setModeButtons(selected, other, isSelected) {
    selected.classList.toggle('selected', isSelected);
    selected.setAttribute('aria-pressed', String(isSelected));
    other.classList.toggle('selected', !isSelected);
    other.setAttribute('aria-pressed', String(!isSelected));
  }

  

  function initPrinciplesLab() {
    const input = $('#principle-input');
    const transposition = $('#transposition-demo');
    const substitution = $('#substitution-demo');
    const status = $('#principle-status');
    const playButton = $('#principle-play');
    let step = 0;
    let timer = null;
    const messages = [
      '步骤 1：先观察原始字符及其位置。',
      '步骤 2：高亮第一个字符，注意它接下来是移动还是替换。',
      '步骤 3：左侧只改变顺序；右侧保留顺序但把字母后移三位。',
    ];

    function renderChars(container, text, transformed) {
      replaceChildren(container);
      const chars = Array.from(text);
      if (!chars.length) {
        container.textContent = '请输入文字后开始观察。';
        return;
      }
      chars.forEach((char, index) => {
        const chip = document.createElement('span');
        chip.className = 'char-chip';
        if (step === 1 && index === 0) chip.classList.add('active');
        const value = transformed ? caesarTransform(char, 3) : char;
        chip.append(document.createTextNode(value));
        const position = document.createElement('small');
        position.textContent = String(index + 1);
        chip.append(position);
        container.append(chip);
      });
    }

    function render() {
      const original = input.value;
      const reversed = Array.from(original).reverse().join('');
      renderChars(transposition, step === 2 ? reversed : original, false);
      renderChars(substitution, original, step === 2);
      status.textContent = messages[step];
      $('#principle-step').disabled = step === messages.length - 1;
    }

    function stopPlayback() {
      if (timer !== null) global.clearInterval(timer);
      timer = null;
      playButton.textContent = '逐步播放';
    }

    playButton.addEventListener('click', () => {
      if (timer !== null) {
        stopPlayback();
        return;
      }
      if (step === messages.length - 1) step = 0;
      render();
      playButton.textContent = '暂停播放';
      timer = global.setInterval(() => {
        if (step < messages.length - 1) {
          step += 1;
          render();
        } else {
          stopPlayback();
        }
      }, 1100);
    });
    $('#principle-step').addEventListener('click', () => {
      stopPlayback();
      if (step < messages.length - 1) step += 1;
      render();
    });
    $('#principle-reset').addEventListener('click', () => {
      stopPlayback();
      step = 0;
      render();
    });
    input.addEventListener('input', () => {
      stopPlayback();
      step = 0;
      render();
    });
    render();
  }

  function initCaesarLab() {
    const input = $('#caesar-input');
    const shift = $('#caesar-shift');
    const output = $('#caesar-output');
    const status = $('#caesar-status');
    let direction = 1;

    function render() {
      const amount = Number(shift.value);
      $('#caesar-shift-value').textContent = String(amount);
      const result = caesarTransform(input.value, amount * direction);
      output.textContent = result || '等待输入文本';
      output.dataset.empty = String(!result);
      status.className = 'status';
      status.textContent = direction === 1
        ? `加密：每个字母向后移动 ${amount} 位。`
        : `解密：每个字母向前移动 ${amount} 位。`;
      const plainRow = document.createElement('div');
      const cipherRow = document.createElement('div');
      plainRow.className = 'alphabet-row';
      cipherRow.className = 'alphabet-row';
      Array.from(ALPHABET).forEach((letter) => {
        const plain = document.createElement('span');
        plain.textContent = letter;
        plainRow.append(plain);
        const cipher = document.createElement('span');
        cipher.textContent = caesarTransform(letter, amount * direction);
        cipherRow.append(cipher);
      });
      replaceChildren($('#caesar-alphabet'), plainRow, cipherRow);
    }

    $('#caesar-encrypt').addEventListener('click', () => {
      direction = 1;
      setModeButtons($('#caesar-encrypt'), $('#caesar-decrypt'), true);
      render();
    });
    $('#caesar-decrypt').addEventListener('click', () => {
      direction = -1;
      setModeButtons($('#caesar-decrypt'), $('#caesar-encrypt'), true);
      render();
    });
    input.addEventListener('input', render);
    shift.addEventListener('input', render);
    render();
  }

  function initRailFenceLab() {
    const input = $('#rail-input');
    const count = $('#rail-count');
    const output = $('#rail-output');
    const visual = $('#rail-visual');
    const status = $('#rail-status');
    let direction = 1;

    function renderVisual(text, railCount) {
      const allChars = Array.from(text);
      const chars = allChars.slice(0, 36);
      replaceChildren(visual);
      visual.style.gridTemplateColumns = `repeat(${Math.max(chars.length, 1)}, 30px)`;
      if (!chars.length) {
        visual.textContent = '输入文字后显示路径。';
        return;
      }
      const rows = railRows(chars.length, railCount);
      rows.forEach((indices) => {
        for (let column = 0; column < chars.length; column += 1) {
          const cell = document.createElement('span');
          cell.className = 'rail-cell';
          const position = indices.indexOf(column);
          if (position !== -1) {
            cell.classList.add('filled');
            cell.textContent = chars[column] === ' ' ? '␣' : chars[column];
            cell.title = `原位置 ${column + 1}`;
          } else {
            cell.textContent = '·';
          }
          visual.append(cell);
        }
      });
      return allChars.length > chars.length;
    }

    function render() {
      const railCount = Number(count.value);
      $('#rail-count-value').textContent = String(railCount);
      const source = input.value;
      const result = direction === 1
        ? railFenceEncrypt(source, railCount)
        : railFenceDecrypt(source, railCount);
      output.textContent = result || '等待输入文本';
      output.dataset.empty = String(!result);
      const truncated = renderVisual(direction === 1 ? source : result, railCount);
      status.className = 'status';
      status.textContent = truncated
        ? '结果已完整计算；路径图仅展示前 36 个字符。'
        : `路径使用 ${railCount} 栏，按栏读取得到结果。`;
    }

    $('#rail-encrypt').addEventListener('click', () => {
      direction = 1;
      setModeButtons($('#rail-encrypt'), $('#rail-decrypt'), true);
      render();
    });
    $('#rail-decrypt').addEventListener('click', () => {
      direction = -1;
      setModeButtons($('#rail-decrypt'), $('#rail-encrypt'), true);
      render();
    });
    input.addEventListener('input', render);
    count.addEventListener('input', render);
    render();
  }

  function initVernamLab() {
    const input = $('#vernam-input');
    const keyInput = $('#vernam-key');
    const output = $('#vernam-output');
    const status = $('#vernam-status');
    const table = $('#vernam-bit-table');
    let direction = 1;

    function renderTable(source, key, result) {
      replaceChildren(table);
      const caption = document.createElement('caption');
      caption.textContent = '前 8 个字节的异或过程；结果始终计算全部字节';
      table.append(caption);
      const head = table.createTHead().insertRow();
      ['字节', '输入（hex）', '密钥（hex）', '结果（hex）', '二进制异或'].forEach((label) => {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = label;
        head.append(cell);
      });
      const body = table.createTBody();
      const length = Math.min(source.length, 8);
      for (let index = 0; index < length; index += 1) {
        const row = body.insertRow();
        const values = [
          String(index + 1),
          source[index].toString(16).padStart(2, '0'),
          key[index].toString(16).padStart(2, '0'),
          result[index].toString(16).padStart(2, '0'),
          `${source[index].toString(2).padStart(8, '0')} ⊕ ${key[index].toString(2).padStart(8, '0')} = ${result[index].toString(2).padStart(8, '0')}`,
        ];
        values.forEach((value) => row.insertCell().textContent = value);
      }
    }

    function render() {
      $('#vernam-input-label').textContent = direction === 1 ? '明文文本' : '密文（十六进制）';
      $('#vernam-output-label').textContent = direction === 1 ? '密文（十六进制）' : '解密文本';
      try {
        let sourceBytes;
        let resultBytes;
        let resultText;
        if (direction === 1) {
          sourceBytes = new TextEncoder().encode(input.value);
          if (!sourceBytes.length) throw new Error('请输入要加密的文本。');
          const keyBytes = hexToBytes(keyInput.value);
          resultBytes = xorBytes(sourceBytes, keyBytes);
          resultText = bytesToHex(resultBytes);
          $('#vernam-key-help').textContent = `明文 ${sourceBytes.length} 字节，密钥 ${keyBytes.length} 字节；两者必须等长。`;
          renderTable(sourceBytes, keyBytes, resultBytes);
        } else {
          resultText = decryptHexWithHexKey(input.value, keyInput.value);
          sourceBytes = hexToBytes(input.value);
          const keyBytes = hexToBytes(keyInput.value);
          resultBytes = xorBytes(sourceBytes, keyBytes);
          $('#vernam-key-help').textContent = `密文 ${sourceBytes.length} 字节，密钥 ${keyBytes.length} 字节；两者必须等长。`;
          renderTable(sourceBytes, keyBytes, resultBytes);
        }
        output.textContent = resultText;
        output.dataset.empty = 'false';
        status.className = 'status success';
        status.textContent = direction === 1 ? '加密完成：每个字节都与对应密钥字节异或。' : '解密完成：同一密钥把密文恢复为 UTF-8 文本。';
      } catch (error) {
        output.textContent = '等待有效输入';
        output.dataset.empty = 'true';
        replaceChildren(table);
        status.className = 'status error';
        status.textContent = error.message;
        $('#vernam-key-help').textContent = '每两个十六进制字符表示一个字节，不会自动重复短密钥。';
      }
    }

    $('#vernam-encrypt').addEventListener('click', () => {
      direction = 1;
      setModeButtons($('#vernam-encrypt'), $('#vernam-decrypt'), true);
      render();
    });
    $('#vernam-decrypt').addEventListener('click', () => {
      direction = -1;
      setModeButtons($('#vernam-decrypt'), $('#vernam-encrypt'), true);
      render();
    });
    input.addEventListener('input', render);
    keyInput.addEventListener('input', render);
    render();
  }

  function initOtpLab() {
    const messageA = $('#otp-message-a');
    const messageB = $('#otp-message-b');
    const keyInput = $('#otp-key');
    const status = $('#otp-status');

    function render() {
      try {
        const plainA = new TextEncoder().encode(messageA.value);
        const plainB = new TextEncoder().encode(messageB.value);
        if (!plainA.length || !plainB.length) throw new Error('请输入两条用于比较的消息。');
        if (plainA.length !== plainB.length) {
          throw new RangeError(`复用对照要求两条消息等长：当前分别为 ${plainA.length} 和 ${plainB.length} 字节。`);
        }
        const key = hexToBytes(keyInput.value);
        const cipherA = xorBytes(plainA, key);
        const cipherB = xorBytes(plainB, key);
        $('#otp-cipher-a').textContent = bytesToHex(cipherA);
        $('#otp-cipher-b').textContent = bytesToHex(cipherB);
        $('#otp-xor-ciphers').textContent = bytesToHex(xorBytes(cipherA, cipherB));
        $('#otp-xor-plaintexts').textContent = bytesToHex(xorBytes(plainA, plainB));
        $('#otp-key-help').textContent = `消息各 ${plainA.length} 字节，密钥 ${key.length} 字节。`;
        status.className = 'status';
        status.textContent = '上下两个异或结果完全相同：复用密钥后，密钥流确实被消去了。';
      } catch (error) {
        ['#otp-cipher-a', '#otp-cipher-b', '#otp-xor-ciphers', '#otp-xor-plaintexts'].forEach((selector) => {
          $(selector).textContent = '—';
        });
        status.className = 'status error';
        status.textContent = error.message;
      }
    }

    $('#otp-generate').addEventListener('click', () => {
      try {
        const lengthA = new TextEncoder().encode(messageA.value).length;
        const lengthB = new TextEncoder().encode(messageB.value).length;
        if (lengthA !== lengthB || !lengthA) throw new RangeError('请先把两条消息调整为非空且字节等长。');
        keyInput.value = bytesToHex(generateDemoKey(lengthA));
        render();
      } catch (error) {
        status.className = 'status error';
        status.textContent = error.message;
      }
    });
    [messageA, messageB, keyInput].forEach((element) => element.addEventListener('input', render));
    render();
  }

  function createPigpenSvg(letter) {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('viewBox', '0 0 30 30');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const index = ALPHABET.indexOf(letter);
    const lines = [];
    let dotted = false;
    if (index < 18) {
      const cell = index % 9;
      const row = Math.floor(cell / 3);
      const column = cell % 3;
      const x = [3, 11, 19, 27];
      const y = [3, 11, 19, 27];
      if (row > 0) lines.push([x[column], y[row], x[column + 1], y[row]]);
      if (row < 2) lines.push([x[column], y[row + 1], x[column + 1], y[row + 1]]);
      if (column > 0) lines.push([x[column], y[row], x[column], y[row + 1]]);
      if (column < 2) lines.push([x[column + 1], y[row], x[column + 1], y[row + 1]]);
      dotted = index >= 9;
    } else {
      const sector = (index - 18) % 4;
      const shapes = [
        [[3, 3], [15, 15], [27, 3]],
        [[27, 3], [15, 15], [27, 27]],
        [[27, 27], [15, 15], [3, 27]],
        [[3, 27], [15, 15], [3, 3]],
      ];
      const points = shapes[sector];
      lines.push([...points[0], ...points[1]], [...points[1], ...points[2]]);
      dotted = index >= 22;
    }
    lines.forEach(([x1, y1, x2, y2]) => {
      const line = document.createElementNS(namespace, 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-width', '2.2');
      line.setAttribute('stroke-linecap', 'square');
      svg.append(line);
    });
    if (dotted) {
      const dot = document.createElementNS(namespace, 'circle');
      dot.setAttribute('cx', '15');
      dot.setAttribute('cy', '15');
      dot.setAttribute('r', '2.2');
      dot.setAttribute('fill', 'currentColor');
      svg.append(dot);
    }
    return svg;
  }

  function initPigpenLab() {
    const input = $('#pigpen-input');
    const output = $('#pigpen-output');
    const decoded = $('#pigpen-decoded');
    const status = $('#pigpen-status');
    const selectedSymbols = [];

    function makeSymbolItem(letter, withLabel) {
      const wrapper = document.createElement('span');
      wrapper.className = 'pig-token';
      wrapper.append(createPigpenSvg(letter));
      if (withLabel) {
        const label = document.createElement('span');
        label.textContent = letter;
        wrapper.append(label);
      } else {
        wrapper.setAttribute('role', 'img');
        wrapper.setAttribute('aria-label', `字母 ${letter} 的猪圈符号`);
      }
      return wrapper;
    }

    function renderDecoded() {
      const result = decodePigpenSymbols(selectedSymbols);
      decoded.textContent = result || '等待输入符号';
      decoded.dataset.empty = String(!result);
    }

    function renderEncoding() {
      const tokens = getPigpenTokens(input.value);
      const unsupported = tokens.filter((token) => token.type === 'unsupported').length;
      replaceChildren(output);
      tokens.slice(0, MAX_VISUAL_TOKENS).forEach((token) => {
        if (token.type === 'letter') {
          const item = makeSymbolItem(token.char.toUpperCase(), false);
          item.title = token.char.toUpperCase();
          output.append(item);
        } else if (token.type === 'space') {
          const separator = document.createElement('span');
          separator.className = 'word-gap';
          separator.textContent = '/';
          separator.setAttribute('role', 'img');
          separator.setAttribute('aria-label', '单词分隔');
          output.append(separator);
        } else {
          const item = document.createElement('span');
          item.className = 'pig-token unsupported';
          item.textContent = token.char;
          item.title = `位置 ${token.index + 1}：暂不支持`;
          output.append(item);
        }
      });
      if (!tokens.length) output.textContent = '等待输入英文';
      status.className = unsupported ? 'status error' : 'status';
      const messages = [];
      if (unsupported) messages.push(`有 ${unsupported} 个字符无法直接转换，已保留并标出。`);
      if (tokens.length > MAX_VISUAL_TOKENS) {
        messages.push(`输入较长，图形区仅显示前 ${MAX_VISUAL_TOKENS} 个字符；请分段输入以查看其余符号。`);
      }
      if (!messages.length) messages.push('图形与字母一一对应，斜线表示单词分隔。');
      status.textContent = messages.join(' ');
    }

    Array.from(ALPHABET).forEach((letter) => {
      const reference = makeSymbolItem(letter, true);
      reference.className = 'pigpen-item';
      $('#pigpen-reference').append(reference);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pigpen-key';
      button.dataset.symbolId = `pigpen-${letter}`;
      button.setAttribute('aria-label', `加入 ${letter} 对应的图形`);
      button.append(createPigpenSvg(letter));
      button.addEventListener('click', () => {
        selectedSymbols.push(`pigpen-${letter}`);
        renderDecoded();
      });
      $('#pigpen-palette').append(button);
    });
    $('#pigpen-space').addEventListener('click', () => {
      selectedSymbols.push('/');
      renderDecoded();
    });
    $('#pigpen-backspace').addEventListener('click', () => {
      selectedSymbols.pop();
      renderDecoded();
    });
    $('#pigpen-clear').addEventListener('click', () => {
      selectedSymbols.length = 0;
      renderDecoded();
    });
    input.addEventListener('input', renderEncoding);
    renderEncoding();
    renderDecoded();
  }

  function initMorseLab() {
    const lab = $('#morse-lab');
    const input = $('#morse-input');
    const decodeInput = $('#morse-decode-input');
    const encoded = $('#morse-encoded');
    const decoded = $('#morse-decoded');
    const board = $('#morse-board');
    const status = $('#morse-status');
    const decodeStatus = $('#morse-decode-status');
    const audioStatus = $('#morse-audio-status');
    const toneIndicator = $('#morse-tone');
    let audioError = '';

    function setAudioMessage(message, isError = false) {
      audioStatus.className = isError ? 'status error' : 'status';
      audioStatus.textContent = audioError || message;
    }

    const player = createMorsePlayer({
      onStateChange(state) {
        lab.dataset.playbackState = state;
        $('#morse-play').disabled = state === 'playing' || state.startsWith('preparing');
        $('#morse-pause').disabled = state !== 'playing';
        $('#morse-resume').disabled = state !== 'paused';
        $('#morse-stop').disabled = !['playing', 'paused', 'preparing', 'preparing-resume'].includes(state);
        const messages = {
          preparing: '正在启动声音与视觉节拍…',
          'preparing-resume': '正在从暂停位置恢复…',
          playing: '正在播放：当前字符与点划同步高亮。',
          paused: '已暂停，将从当前节拍继续。',
          stopped: '已停止，再次播放将从开头开始。',
        };
        setAudioMessage(messages[state] || '');
      },
      onEvent(event) {
        $$('.active', board).forEach((element) => element.classList.remove('active'));
        toneIndicator.classList.remove('sounding');
        if (!event) {
          $('strong', toneIndicator).textContent = '等待播放';
          return;
        }
        const char = $(`[data-char-index="${event.charIndex}"]`, board);
        if (char) char.classList.add('active');
        const symbol = char && $(`[data-symbol-index="${event.symbolIndex}"]`, char);
        if (symbol) symbol.classList.add('active');
        let description = '节拍间隔';
        if (event.type === 'tone') {
          toneIndicator.classList.add('sounding');
          description = event.symbol === '-' ? '正在发声 · 划' : '正在发声 · 点';
        } else if (event.gapKind === 'word') description = '单词间隔 · 7 单位';
        else if (event.gapKind === 'letter') description = '字母间隔 · 3 单位';
        else description = '字符内间隔 · 1 单位';
        $('strong', toneIndicator).textContent = description;
      },
      onComplete() {
        setAudioMessage('播放完成。可以调整文本或速度后再试一次。');
      },
      onAudioError(message) {
        audioError = message;
        setAudioMessage(message, true);
      },
    });

    function renderEncoding() {
      const tokens = textToMorseTokens(input.value);
      const unsupported = tokens.filter((token) => !token.supported);
      encoded.textContent = tokens.length
        ? tokens.map((token) => token.supported ? token.code : `〔位置 ${token.index + 1}〕`).join(' ')
        : '等待输入文字';
      encoded.dataset.empty = String(!tokens.length || unsupported.length > 0);
      replaceChildren(board);
      tokens.slice(0, MAX_VISUAL_TOKENS).forEach((token) => {
        if (token.code === '/') {
          const separator = document.createElement('span');
          separator.className = 'morse-word';
          separator.textContent = '/';
          separator.setAttribute('aria-label', '单词分隔');
          board.append(separator);
          return;
        }
        const char = document.createElement('span');
        char.className = token.supported ? 'morse-char' : 'morse-char unsupported';
        char.dataset.charIndex = String(token.index);
        const letter = document.createElement('span');
        letter.className = 'morse-letter';
        letter.textContent = token.char;
        char.append(letter);
        const symbols = document.createElement('span');
        symbols.className = 'morse-symbols';
        if (token.supported) {
          Array.from(token.code).forEach((symbol, symbolIndex) => {
            const item = document.createElement('span');
            item.className = 'morse-symbol';
            item.dataset.symbolIndex = String(symbolIndex);
            item.textContent = symbol;
            symbols.append(item);
          });
        } else {
          symbols.textContent = '不支持';
        }
        char.append(symbols);
        board.append(char);
      });
      if (!tokens.length) board.textContent = '输入文字后显示点划。';
      status.className = unsupported.length ? 'status error' : 'status';
      const messages = [];
      if (unsupported.length) {
        const locations = unsupported.slice(0, 12).map((token) => token.index + 1).join('、');
        messages.push(`位置 ${locations}${unsupported.length > 12 ? ' 等' : ''} 超出国际摩斯电码的直接表示范围。`);
      }
      if (tokens.length > MAX_VISUAL_TOKENS) {
        messages.push(`输入较长，图形区仅显示前 ${MAX_VISUAL_TOKENS} 个字符；完整点划文本仍保留在上方。`);
      }
      if (!messages.length) messages.push('转换完成；斜线表示单词分隔。');
      status.textContent = messages.join(' ');
    }

    function renderDecoding() {
      const result = morseToText(decodeInput.value);
      decoded.textContent = result.text || '等待输入点划';
      decoded.dataset.empty = String(!result.text);
      decodeStatus.className = result.errors.length ? 'status error' : 'status';
      decodeStatus.textContent = result.errors.length
        ? result.errors.map((error) => `第 ${error.index + 1} 组“${error.token}”无法识别，已用 ? 标出。`).join(' ')
        : '解码完成；请检查单词分隔是否符合原意。';
    }

    Object.entries(MORSE_CODES).forEach(([char, code]) => {
      const item = document.createElement('span');
      item.className = 'morse-reference-item';
      const letter = document.createElement('strong');
      letter.textContent = char;
      const value = document.createElement('span');
      value.textContent = code;
      item.append(letter, value);
      $('#morse-reference').append(item);
    });

    $('#morse-play').addEventListener('click', async () => {
      try {
        await player.play(input.value, Number($('#morse-wpm').value));
      } catch (error) {
        setAudioMessage(error.message, true);
      }
    });
    $('#morse-pause').addEventListener('click', () => player.pause());
    $('#morse-resume').addEventListener('click', async () => {
      try { await player.resume(); } catch (error) { setAudioMessage(error.message, true); }
    });
    $('#morse-stop').addEventListener('click', () => player.stop());
    $('#morse-wpm').addEventListener('input', (event) => {
      const value = Number(event.target.value);
      $('#morse-wpm-value').textContent = String(value);
      player.setWpm(value);
      if (lab.dataset.playbackState === 'playing') {
        setAudioMessage(`已调整为 ${value} WPM，将从下一节拍使用新速度。`);
      }
    });
    $('#morse-volume').addEventListener('input', (event) => {
      const value = Number(event.target.value);
      $('#morse-volume-value').textContent = `${value}%`;
      player.setVolume(value / 100);
    });
    input.addEventListener('input', () => {
      player.stop();
      renderEncoding();
    });
    decodeInput.addEventListener('input', renderDecoding);
    $$('.nav-item').forEach((item) => {
      item.addEventListener('click', () => {
        if (item.dataset.target !== 'classical') player.stop();
      });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) player.stop();
    });
    global.addEventListener('pagehide', () => player.stop());
    renderEncoding();
    renderDecoding();
  }

  function initChallengeLab() {
    const list = $('#challenge-list');
    const dialog = $('#challenge-reset-dialog');
    const controllers = new Map();
    let progress;
    let storage = null;
    let storageFailed = false;
    try {
      storage = global.localStorage;
      progress = loadProgress(storage);
    } catch (error) {
      progress = emptyChallengeProgress();
      storageFailed = true;
    }

    function updateStorageStatus() {
      $('#challenge-storage-status').className = storageFailed ? 'status error' : 'status';
      $('#challenge-storage-status').textContent = storageFailed
        ? '浏览器无法保存挑战进度；本次页面内仍可正常完成。'
        : '进度仅记录尝试、提示和完成状态，不保存你的答案文本。';
    }

    function persist() {
      if (storageFailed) return;
      try { saveProgress(storage, progress); } catch (error) {
        storageFailed = true;
        updateStorageStatus();
      }
    }

    function getRecord(id) {
      if (!progress.challenges[id]) {
        progress.challenges[id] = { attempts: 0, hintLevel: 0, completed: false };
      }
      return progress.challenges[id];
    }

    function updateSummary() {
      const total = Object.keys(CHALLENGE_DATA).length;
      const completed = Object.values(progress.challenges).filter((record) => record.completed).length;
      $('#challenge-progress-summary').textContent = `已完成 ${completed} / ${total} · 不评分，也不排名`;
    }

    function previewFor(challenge, parameter) {
      return challenge.id === 'caesar-shift'
        ? caesarTransform(challenge.ciphertext, -parameter)
        : railFenceDecrypt(challenge.ciphertext, parameter);
    }

    function buildBruteForce(challenge, container) {
      if (container.dataset.built === 'true') return;
      container.dataset.built = 'true';
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      const table = document.createElement('table');
      table.className = 'brute-table';
      const head = table.createTHead().insertRow();
      ['候选参数', '还原结果'].forEach((label) => {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = label;
        head.append(cell);
      });
      const body = table.createTBody();
      for (let parameter = challenge.parameterMin; parameter <= challenge.parameterMax; parameter += 1) {
        const row = body.insertRow();
        row.insertCell().textContent = `${parameter} ${challenge.parameterUnit}`;
        row.insertCell().textContent = previewFor(challenge, parameter);
      }
      wrapper.append(table);
      container.append(wrapper);
    }

    function createController(challenge) {
      const card = document.createElement('article');
      card.className = 'panel striped challenge-card';
      card.dataset.challengeId = challenge.id;
      card.innerHTML = `
        <div class="challenge-head">
          <div><span class="lab-tag">CHALLENGE ${challenge.number} · ${challenge.family}</span><h3>${challenge.title}</h3></div>
          <span class="challenge-state" id="challenge-${challenge.id}-state">挑战中</span>
        </div>
        <p>你只有下面这条密文。先选择参数并阅读预览，再提交自己的明文猜测。</p>
        <div class="challenge-cipher" tabindex="0">${challenge.ciphertext}</div>
        <div class="challenge-workspace">
          <div>
            <label for="challenge-${challenge.id}-parameter">${challenge.parameterLabel}</label>
            <select id="challenge-${challenge.id}-parameter"></select>
            <button class="text-button" id="challenge-${challenge.id}-use-preview" type="button">把当前预览填为候选</button>
          </div>
          <div><span class="output-label">解密预览</span><div class="challenge-preview" id="challenge-${challenge.id}-preview" tabindex="0"></div></div>
        </div>
        <label for="challenge-${challenge.id}-guess">你的明文猜测</label>
        <textarea id="challenge-${challenge.id}-guess" rows="2" spellcheck="false"></textarea>
        <p class="field-help">${challenge.answerHelp}</p>
        <div class="btn-row">
          <button class="btn" id="challenge-${challenge.id}-submit" type="button">提交猜测</button>
          <button class="btn ghost" id="challenge-${challenge.id}-hint" type="button">获取第 1 级提示</button>
          <button class="btn ghost" id="challenge-${challenge.id}-reveal" type="button" disabled>查看答案与推理</button>
          <span class="challenge-attempts">已尝试 <strong id="challenge-${challenge.id}-attempts">0</strong> 次</span>
        </div>
        <p class="status" id="challenge-${challenge.id}-feedback" role="status"></p>
        <ol class="challenge-hints" id="challenge-${challenge.id}-hints"></ol>
        <details class="challenge-solution" id="challenge-${challenge.id}-solution" hidden>
          <summary>答案与完整推理</summary><div id="challenge-${challenge.id}-solution-body"></div>
        </details>
        <details class="challenge-brute" id="challenge-${challenge.id}-brute" hidden>
          <summary>完成后的候选参数对照</summary>
        </details>`;
      list.append(card);
      const parameter = $(`#challenge-${challenge.id}-parameter`);
      for (let value = challenge.parameterMin; value <= challenge.parameterMax; value += 1) {
        const option = document.createElement('option');
        option.value = String(value);
        option.textContent = `${value} ${challenge.parameterUnit}`;
        parameter.append(option);
      }
      parameter.value = String(challenge.parameterDefault);
      let showSolution = false;

      function element(suffix) { return $(`#challenge-${challenge.id}-${suffix}`); }

      function render() {
        const record = getRecord(challenge.id);
        const state = element('state');
        state.textContent = record.completed ? '已完成' : '挑战中';
        state.classList.toggle('completed', record.completed);
        element('attempts').textContent = String(record.attempts);
        element('preview').textContent = previewFor(challenge, Number(parameter.value));
        const hints = element('hints');
        replaceChildren(hints);
        challenge.hints.slice(0, record.hintLevel).forEach((hint) => {
          const item = document.createElement('li');
          item.textContent = hint;
          hints.append(item);
        });
        element('hint').disabled = record.hintLevel >= 3;
        element('hint').textContent = record.hintLevel >= 3
          ? '三级提示已全部显示'
          : `获取第 ${record.hintLevel + 1} 级提示`;
        element('reveal').disabled = record.hintLevel < 3 && !record.completed;
        const solution = element('solution');
        solution.hidden = !(record.completed || showSolution);
        if (!solution.hidden && !element('solution-body').hasChildNodes()) {
          const answer = document.createElement('div');
          answer.className = 'answer';
          answer.textContent = challenge.answer;
          const explanation = document.createElement('p');
          explanation.textContent = challenge.explanation;
          element('solution-body').append(answer, explanation);
        }
        const brute = element('brute');
        brute.hidden = !record.completed;
        if (record.completed) buildBruteForce(challenge, brute);
        updateSummary();
      }

      parameter.addEventListener('input', () => {
        render();
        element('feedback').className = 'status';
        element('feedback').textContent = '预览已更新；先判断是否出现可读文字，再决定是否提交。';
      });
      element('use-preview').addEventListener('click', () => {
        element('guess').value = element('preview').textContent;
        element('guess').focus();
        element('feedback').className = 'status';
        element('feedback').textContent = '已填入当前预览，请检查后主动提交。';
      });
      element('submit').addEventListener('click', () => {
        const record = getRecord(challenge.id);
        record.attempts += 1;
        const correct = checkChallengeAnswer(challenge.id, element('guess').value);
        if (correct) record.completed = true;
        persist();
        render();
        element('feedback').className = correct ? 'status success' : 'status error';
        element('feedback').textContent = correct
          ? '验证通过：你的猜测与固定明文一致。现在可以查看推理和全部候选参数。'
          : '尚未匹配。请检查参数、单词边界和预览是否可读，也可以先获取一级方法提示。';
      });
      element('hint').addEventListener('click', () => {
        const record = getRecord(challenge.id);
        record.hintLevel = Math.min(3, record.hintLevel + 1);
        persist();
        render();
      });
      element('reveal').addEventListener('click', () => {
        showSolution = true;
        render();
        element('solution').open = true;
      });
      render();
      return {
        reset() {
          showSolution = false;
          parameter.value = String(challenge.parameterDefault);
          element('guess').value = '';
          element('feedback').textContent = '';
          element('solution').open = false;
          render();
        },
      };
    }

    function createExplorationController(challenge) {
      const card = document.createElement('article');
      card.className = 'panel striped challenge-card';
      card.dataset.challengeId = challenge.id;
      let body = '';
      if (challenge.kind === 'substitution') {
        body = `
          <p>为每个密文字母选择一个明文字母。未确定的位置保留为 ·，重复分配会被明确标出。</p>
          <div class="challenge-cipher" tabindex="0">${challenge.ciphertext}</div>
          <details class="frequency-panel english-frequency-panel" id="challenge-substitution-english-frequency" open>
            <summary>英文高频字母参考</summary>
            <p>一般英文文本中，E、T、A、O、I、N 通常较常见。观察密文高频字母，从这些常见字母中选择候选并手动填写映射。</p>
            <ul class="english-frequency-list" aria-label="英文字母常见参考频率">
              <li><strong>E</strong><span>约 12.7%</span></li>
              <li><strong>T</strong><span>约 9.1%</span></li>
              <li><strong>A</strong><span>约 8.2%</span></li>
              <li><strong>O</strong><span>约 7.5%</span></li>
              <li><strong>I</strong><span>约 7.0%</span></li>
              <li><strong>N</strong><span>约 6.7%</span></li>
            </ul>
            <p class="field-help">接下来可关注 S、H、R、D、L、U。百分比是近似参考，不是本段密文的答案；短文本的频率顺序可能明显不同。代入候选后，请用重复短词和当前部分明文验证。</p>
          </details>
          <div class="mapping-grid" id="challenge-substitution-mapping"></div>
          <p class="status" id="challenge-substitution-mapping-status" role="alert"></p>
          <span class="output-label">当前部分明文</span>
          <div class="challenge-preview substitution-partial" id="challenge-substitution-partial" tabindex="0"></div>
          <button class="btn" id="challenge-substitution-submit" type="button">提交当前映射</button>
          <details class="frequency-panel" open>
            <summary>观察密文字母频率</summary>
            <p class="field-help">条形长度表示该字母在全部密文字母中的占比。聚焦或悬停任一条形即可读取次数和占比。</p>
            <div class="frequency-chart" id="challenge-substitution-frequency" role="group" aria-label="A 到 Z 密文字母频率条形图"></div>
            <div class="frequency-tooltip" id="frequency-tooltip" role="status">聚焦一个条形以读取频率。</div>
          </details>`;
      } else if (challenge.kind === 'reuse') {
        body = `
          <p>两条 14 字节消息使用了同一密钥。先操作异或，再把已知明文猜测拖到不同偏移；工具只显示对应片段。</p>
          <div class="reuse-ciphers"><div><span class="output-label">密文 C₁</span><code>${challenge.cipherA}</code></div><div><span class="output-label">密文 C₂</span><code>${challenge.cipherB}</code></div></div>
          <button class="btn ghost" id="challenge-reuse-xor-button" type="button">计算 C₁ ⊕ C₂</button>
          <code class="reuse-xor-output" id="challenge-reuse-xor" tabindex="0">尚未计算</code>
          <div class="crib-controls">
            <div><label for="challenge-reuse-crib">选择第一条消息中的猜测片段</label><select id="challenge-reuse-crib"><option value="">请选择 crib</option><option>ATTACK</option><option>AT</option><option>DAWN</option></select></div>
            <div><label for="challenge-reuse-offset">起始偏移（0–13 字节）</label><input type="number" id="challenge-reuse-offset" min="0" max="13" step="1" value="0"></div>
            <button class="btn ghost" id="challenge-reuse-drag" type="button">在这个位置尝试</button>
          </div>
          <span class="output-label">推导出的第二条消息片段</span>
          <div class="challenge-preview" id="challenge-reuse-fragment" tabindex="0">等待拖动猜测</div>
          <p class="status" id="challenge-reuse-operation-status" role="alert"></p>
          <label for="challenge-reuse-guess">你恢复出的第二条完整消息</label>
          <textarea id="challenge-reuse-guess" rows="2" spellcheck="false"></textarea>
          <button class="btn" id="challenge-reuse-submit" type="button">提交恢复结果</button>`;
      } else {
        body = `
          <p>凯撒只有 25 种非零位移；128 位密钥有 2¹²⁸ 个候选。请根据数量级与安全条件作出判断。</p>
          <div class="keyspace-compare"><div><span>凯撒非零位移</span><strong>25</strong><small>可以逐一列出</small></div><div><span>128 位密钥候选</span><strong>2¹²⁸</strong><small>约 3.40 × 10³⁸</small></div></div>
          <fieldset class="scenario-options"><legend>面对使用 128 位密钥的现代算法，哪种结论最合理？</legend>
            <label><input type="radio" name="keyspace-choice" id="challenge-keyspace-choice-brute" value="brute">仍然只需像凯撒一样逐一尝试，区别不大</label>
            <label><input type="radio" name="keyspace-choice" id="challenge-keyspace-choice-bounded" value="bounded">无法现实地穷举 2¹²⁸ 个候选，但还需评估算法、实现与密钥管理</label>
            <label><input type="radio" name="keyspace-choice" id="challenge-keyspace-choice-guaranteed" value="guaranteed">密钥达到 128 位就能保证绝对安全</label>
          </fieldset>
          <button class="btn" id="challenge-keyspace-submit" type="button">提交判断</button>`;
      }
      card.innerHTML = `
        <div class="challenge-head"><div><span class="lab-tag">CHALLENGE ${challenge.number} · ${challenge.family}</span><h3>${challenge.title}</h3></div><span class="challenge-state" id="challenge-${challenge.id}-state">挑战中</span></div>
        ${body}
        <div class="btn-row">
          <button class="btn ghost" id="challenge-${challenge.id}-hint" type="button">获取第 1 级提示</button>
          <button class="btn ghost" id="challenge-${challenge.id}-reveal" type="button" disabled>查看答案与推理</button>
          <span class="challenge-attempts">已尝试 <strong id="challenge-${challenge.id}-attempts">0</strong> 次</span>
        </div>
        <p class="status" id="challenge-${challenge.id}-feedback" role="status"></p>
        <ol class="challenge-hints" id="challenge-${challenge.id}-hints"></ol>
        <details class="challenge-solution" id="challenge-${challenge.id}-solution" hidden><summary>答案与完整推理</summary><div id="challenge-${challenge.id}-solution-body"></div></details>`;
      list.append(card);
      let showSolution = false;
      let resetCustom = () => {};
      function element(suffix) { return $(`#challenge-${challenge.id}-${suffix}`); }

      function render() {
        const record = getRecord(challenge.id);
        const state = element('state');
        state.textContent = record.completed ? '已完成' : '挑战中';
        state.classList.toggle('completed', record.completed);
        element('attempts').textContent = String(record.attempts);
        const hints = element('hints');
        replaceChildren(hints);
        challenge.hints.slice(0, record.hintLevel).forEach((hint) => {
          const item = document.createElement('li');
          item.textContent = hint;
          hints.append(item);
        });
        element('hint').disabled = record.hintLevel >= 3;
        element('hint').textContent = record.hintLevel >= 3 ? '三级提示已全部显示' : `获取第 ${record.hintLevel + 1} 级提示`;
        element('reveal').disabled = record.hintLevel < 3 && !record.completed;
        const solution = element('solution');
        solution.hidden = !(record.completed || showSolution);
        if (!solution.hidden && !element('solution-body').hasChildNodes()) {
          const answer = document.createElement('div');
          answer.className = 'answer';
          answer.textContent = challenge.answer;
          const explanation = document.createElement('p');
          explanation.textContent = challenge.explanation;
          element('solution-body').append(answer, explanation);
        }
        updateSummary();
      }

      if (challenge.kind === 'substitution') {
        const mapping = {};
        Array.from(ALPHABET).forEach((cipher) => {
          const item = document.createElement('div');
          item.className = 'mapping-item';
          const label = document.createElement('label');
          label.htmlFor = `challenge-substitution-map-${cipher}`;
          label.textContent = `${cipher} →`;
          const select = document.createElement('select');
          select.id = label.htmlFor;
          select.setAttribute('aria-label', `密文字母 ${cipher} 对应的明文字母`);
          const unknown = document.createElement('option');
          unknown.value = '';
          unknown.textContent = '？';
          select.append(unknown);
          Array.from(ALPHABET).forEach((plain) => {
            const option = document.createElement('option');
            option.value = plain;
            option.textContent = plain;
            select.append(option);
          });
          select.addEventListener('input', () => {
            if (select.value) mapping[cipher] = select.value;
            else delete mapping[cipher];
            renderMapping();
          });
          item.append(label, select);
          element('mapping').append(item);
        });
        function renderMapping() {
          const errors = validateSubstitutionMapping(mapping);
          element('mapping-status').className = errors.length ? 'status error' : 'status';
          element('mapping-status').textContent = errors.length ? errors.join(' ') : '当前没有重复映射；未确定的位置仍以 · 保留。';
          element('partial').textContent = applySubstitutionMapping(challenge.ciphertext, mapping);
        }
        const frequencies = letterFrequencies(challenge.ciphertext);
        const maximum = Math.max(...frequencies.map((entry) => entry.percent), 1);
        const axis = document.createElement('div');
        axis.className = 'frequency-axis';
        [0, maximum / 2, maximum].forEach((value) => {
          const tick = document.createElement('span');
          tick.textContent = `${value.toFixed(1)}%`;
          axis.append(tick);
        });
        element('frequency').append(axis);
        frequencies.forEach((entry) => {
          const row = document.createElement('div');
          row.className = 'frequency-row';
          const label = document.createElement('span');
          label.className = 'frequency-letter';
          label.textContent = entry.letter;
          const bar = document.createElement('button');
          bar.type = 'button';
          bar.className = 'frequency-bar';
          bar.dataset.letter = entry.letter;
          bar.setAttribute('aria-label', `${entry.letter}：${entry.count} 次，占 ${entry.percent.toFixed(1)}%`);
          const fill = document.createElement('span');
          fill.className = 'frequency-fill';
          fill.style.width = `${entry.percent / maximum * 100}%`;
          bar.append(fill);
          const showValue = () => {
            $('#frequency-tooltip').textContent = `${entry.letter}：${entry.count} 次，占全部密文字母的 ${entry.percent.toFixed(1)}%。`;
          };
          bar.addEventListener('focus', showValue);
          bar.addEventListener('pointerenter', showValue);
          row.append(label, bar);
          element('frequency').append(row);
        });
        element('submit').addEventListener('click', () => {
          const record = getRecord(challenge.id);
          record.attempts += 1;
          const errors = validateSubstitutionMapping(mapping);
          const correct = errors.length === 0 && checkChallengeAnswer(challenge.id, element('partial').textContent);
          if (correct) record.completed = true;
          persist();
          render();
          element('feedback').className = correct ? 'status success' : 'status error';
          element('feedback').textContent = correct
            ? '验证通过：映射是一对一的，完整明文也与固定答案一致。'
            : errors.length ? '映射还有冲突，请先修正重复或非法字母，再检查部分明文。' : '尚未匹配。保留有依据的映射，利用频率和词型继续修正其余位置。';
        });
        resetCustom = () => {
          Object.keys(mapping).forEach((key) => delete mapping[key]);
          $$('select', element('mapping')).forEach((select) => { select.value = ''; });
          renderMapping();
        };
        renderMapping();
      } else if (challenge.kind === 'reuse') {
        element('xor-button').addEventListener('click', () => {
          const relation = xorBytes(hexToBytes(challenge.cipherA), hexToBytes(challenge.cipherB));
          element('xor').textContent = bytesToHex(relation);
          element('operation-status').className = 'status';
          element('operation-status').textContent = '已消去相同密钥流：这个结果也等于两条明文的异或。';
        });
        element('drag').addEventListener('click', () => {
          try {
            const fragment = cribDrag(challenge.cipherA, challenge.cipherB, element('crib').value, Number(element('offset').value));
            element('fragment').textContent = Array.from(fragment, (char) => {
              const code = char.charCodeAt(0);
              return code >= 32 && code <= 126 ? char : '·';
            }).join('');
            element('operation-status').className = 'status';
            element('operation-status').textContent = '已按当前位置推导片段；可读性只是线索，还需要结合其他位置验证。';
          } catch (error) {
            element('fragment').textContent = '等待有效猜测';
            element('operation-status').className = 'status error';
            element('operation-status').textContent = error.message;
          }
        });
        element('submit').addEventListener('click', () => {
          const record = getRecord(challenge.id);
          record.attempts += 1;
          const correct = checkChallengeAnswer(challenge.id, element('guess').value);
          if (correct) record.completed = true;
          persist();
          render();
          element('feedback').className = correct ? 'status success' : 'status error';
          element('feedback').textContent = correct
            ? '验证通过：你恢复了第二条目标消息。复用泄露关系，但不同样本的恢复难度并不相同。'
            : '尚未匹配。检查 crib 的位置、另一消息的可读片段，以及完整消息的单词边界。';
        });
        resetCustom = () => {
          element('xor').textContent = '尚未计算';
          element('fragment').textContent = '等待拖动猜测';
          element('crib').value = '';
          element('offset').value = '0';
          element('guess').value = '';
          element('operation-status').textContent = '';
        };
      } else {
        element('submit').addEventListener('click', () => {
          const record = getRecord(challenge.id);
          record.attempts += 1;
          const selected = $('input[name="keyspace-choice"]:checked', card);
          const correct = selected && selected.value === 'bounded';
          if (correct) record.completed = true;
          persist();
          render();
          element('feedback').className = correct ? 'status success' : 'status error';
          element('feedback').textContent = correct
            ? '判断正确：2¹²⁸ 无法按凯撒方式现实穷举，但安全性不只由长度决定。'
            : '判断需要修正：先比较 25 与 2¹²⁸ 的数量级，再考虑“密钥很长”是否足以排除所有实现与管理问题。';
        });
        resetCustom = () => {
          $$('input[name="keyspace-choice"]', card).forEach((input) => { input.checked = false; });
        };
      }

      element('hint').addEventListener('click', () => {
        const record = getRecord(challenge.id);
        record.hintLevel = Math.min(3, record.hintLevel + 1);
        persist();
        render();
      });
      element('reveal').addEventListener('click', () => {
        showSolution = true;
        render();
        element('solution').open = true;
      });
      render();
      resetCustom();
      return {
        reset() {
          showSolution = false;
          element('solution').open = false;
          element('feedback').textContent = '';
          resetCustom();
          render();
        },
      };
    }

    Object.values(CHALLENGE_DATA).forEach((challenge) => {
      controllers.set(challenge.id, challenge.kind ? createExplorationController(challenge) : createController(challenge));
    });
    updateStorageStatus();
    updateSummary();

    function resetProgress() {
      progress = emptyChallengeProgress();
      if (!storageFailed) {
        try { storage.removeItem(CHALLENGE_PROGRESS_KEY); } catch (error) {
          storageFailed = true;
        }
      }
      controllers.forEach((controller) => controller.reset());
      updateStorageStatus();
      updateSummary();
    }

    $('#challenge-reset').addEventListener('click', () => {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else if (global.confirm('确认重置本页的挑战进度？')) resetProgress();
    });
    $('#challenge-reset-cancel').addEventListener('click', () => dialog.close());
    $('#challenge-reset-confirm').addEventListener('click', () => {
      resetProgress();
      if (dialog.open) dialog.close();
    });
  }

  function initAnalysisLab() {
    let sideChannelStep = 0;
    const statuses = [
      '步骤 1：比较器从左到右逐字符比较，遇到不同字符便提前返回。这里使用固定虚构样本，不输入真实秘密。',
      '步骤 2：以下均为示意比较次数，不是实测时间。A???：1 次；M???：2 次；MO??：3 次；MOO?：4 次。',
      '步骤 3：匹配前缀越长，提前返回前完成的比较越多。真实测量通常需要重复观察与统计分析，单次差异不是证明。',
      '步骤 4：针对这种时间差异，可让每个候选都完成全部比较，再统一返回结果，采用恒定时间比较并避免秘密相关分支。仅观察计时通常属于被动攻击，故障注入等主动扰动也可形成侧信道；恒定时间比较不能消除功耗、电磁等其他泄漏。',
    ];

    function renderSideChannel() {
      $$('[data-side-channel-step]', $('#analysis-side-channel-flow')).forEach((node) => {
        const active = Number(node.dataset.sideChannelStep) === sideChannelStep;
        node.classList.toggle('active', active);
        if (active) node.setAttribute('aria-current', 'step');
        else node.removeAttribute('aria-current');
      });
      $('#analysis-side-channel-status').textContent = statuses[sideChannelStep];
      $('#analysis-side-channel-prev').disabled = sideChannelStep === 0;
      $('#analysis-side-channel-next').disabled = sideChannelStep === statuses.length - 1;
    }

    $('#analysis-side-channel-next').addEventListener('click', () => {
      sideChannelStep = Math.min(sideChannelStep + 1, statuses.length - 1);
      renderSideChannel();
    });
    $('#analysis-side-channel-prev').addEventListener('click', () => {
      sideChannelStep = Math.max(sideChannelStep - 1, 0);
      renderSideChannel();
    });
    $('#analysis-side-channel-reset').addEventListener('click', () => {
      sideChannelStep = 0;
      renderSideChannel();
    });
    renderSideChannel();
  }

  function initModernLab() {
    const modes = {
      confidentiality: {
        title: '机密性：公钥加密，私钥解密',
        steps: [
          ['明文', '发送者'], ['接收者公钥加密', '公钥可以公开'], ['密文', '发送给接收者'],
          ['接收者私钥解密', '私钥必须保密'], ['明文', '只有接收者恢复'],
        ],
        description: '发送者针对接收者加密：任何人都能取得接收者公钥，但只有持有对应私钥的接收者应当能够解密。',
        note: '接收者公钥用于加密，接收者私钥用于解密。不要把密钥归属反转为发送者，也不要把公开公钥误认为公开私钥。',
      },
      signature: {
        title: '数字签名：私钥签名，公钥验证',
        steps: [
          ['消息', '签名者'], ['计算消息摘要', '固定输入完整性'], ['签名者私钥签名', '生成数字签名'],
          ['消息与签名', '一起交给验证者'], ['签名者公钥验证', '确认签名与完整性'],
        ],
        description: '签名者使用自己的私钥生成签名，验证者使用签名者公钥验证消息与签名是否匹配。',
        note: '签名算法对消息摘要与私钥执行标准规定的签名运算，不是“用私钥加密整个消息”的笼统过程。签名提供身份与完整性证据，不自动提供正文机密性。',
      },
    };
    let hybridStep = 0;
    const hybridStatuses = [
      '步骤 1：生成随机会话密钥，并使用接收者公钥保护会话密钥。',
      '步骤 2：使用会话密钥，通过对称算法加密正文。',
      '步骤 3：发送受保护的会话密钥与密文。',
      '步骤 4：接收者用接收者私钥恢复会话密钥，再使用对称算法解密正文。',
    ];

    function renderMode(mode) {
      const data = modes[mode];
      $('#modern-mode-title').textContent = data.title;
      ['confidentiality', 'signature'].forEach((name) => {
        const button = $(`#modern-mode-${name}`);
        const selected = name === mode;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      const flow = $('#modern-mode-flow');
      replaceChildren(flow);
      data.steps.forEach(([title, subtitle], index) => {
        if (index) {
          const arrow = document.createElement('span');
          arrow.className = 'flow-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '→';
          flow.append(arrow);
        }
        const node = document.createElement('div');
        node.className = `flow-node${index === 1 || index === 3 ? ' key' : ''}`;
        const strong = document.createElement('strong');
        strong.textContent = title;
        const span = document.createElement('span');
        span.textContent = subtitle;
        node.append(strong, span);
        flow.append(node);
      });
      $('#modern-mode-description').textContent = data.description;
      $('#modern-mode-note p').textContent = data.note;
    }

    function renderHybrid() {
      $$('[data-hybrid-step]').forEach((node) => {
        const active = Number(node.dataset.hybridStep) === hybridStep;
        node.classList.toggle('active', active);
        if (active) node.setAttribute('aria-current', 'step');
        else node.removeAttribute('aria-current');
      });
      $('#modern-hybrid-status').textContent = hybridStatuses[hybridStep];
      $('#modern-hybrid-prev').disabled = hybridStep === 0;
      $('#modern-hybrid-next').disabled = hybridStep === hybridStatuses.length - 1;
    }

    $('#modern-mode-confidentiality').addEventListener('click', () => renderMode('confidentiality'));
    $('#modern-mode-signature').addEventListener('click', () => renderMode('signature'));
    $('#modern-hybrid-next').addEventListener('click', () => {
      hybridStep = Math.min(hybridStatuses.length - 1, hybridStep + 1);
      renderHybrid();
    });
    $('#modern-hybrid-prev').addEventListener('click', () => {
      hybridStep = Math.max(0, hybridStep - 1);
      renderHybrid();
    });
    $('#modern-hybrid-reset').addEventListener('click', () => {
      hybridStep = 0;
      renderHybrid();
    });
    renderMode('confidentiality');
    renderHybrid();
  }

  function initCommercialLab() {
    const container = $('#commercial-scenarios');
    const algorithms = [
      ['sm2', 'SM2 · 公钥密码'], ['sm3', 'SM3 · 密码杂凑'],
      ['sm4', 'SM4 · 分组密码'], ['zuc', 'ZUC · 序列密码'],
    ];
    COMMERCIAL_SCENARIOS.forEach((scenario, index) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'scenario-card';
      fieldset.id = `commercial-scenario-${scenario.id}`;
      const legend = document.createElement('legend');
      legend.textContent = `${String(index + 1).padStart(2, '0')} · ${scenario.prompt}`;
      fieldset.append(legend);
      const choices = document.createElement('div');
      choices.className = 'commercial-choices';
      algorithms.forEach(([id, label]) => {
        const wrapper = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `commercial-scenario-${scenario.id}`;
        input.value = id;
        input.id = `commercial-scenario-${scenario.id}-choice-${id}`;
        const text = document.createElement('span');
        text.textContent = label;
        wrapper.append(input, text);
        choices.append(wrapper);
        input.addEventListener('change', () => {
          const correct = scenario.answer === id;
          const feedback = $(`#commercial-scenario-${scenario.id}-feedback`);
          feedback.className = correct ? 'status success' : 'status error';
          feedback.textContent = `${correct ? '选择合适' : '再想一想'}：${scenario.explanations[id]}`;
          fieldset.dataset.state = correct ? 'correct' : 'retry';
        });
      });
      const feedback = document.createElement('p');
      feedback.className = 'status';
      feedback.id = `commercial-scenario-${scenario.id}-feedback`;
      feedback.setAttribute('role', 'status');
      feedback.textContent = '请选择一个算法。';
      fieldset.append(choices, feedback);
      container.append(fieldset);
    });
  }

  function initQuiz() {
    const list = $('#quiz-list');
    const answered = new Set();
    QUIZ_QUESTIONS.forEach((question, index) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'quiz-question';
      fieldset.id = `quiz-question-${question.id}`;
      const legend = document.createElement('legend');
      legend.textContent = `${String(index + 1).padStart(2, '0')} · ${question.prompt}`;
      fieldset.append(legend);
      const choices = document.createElement('div');
      choices.className = 'quiz-choices';
      question.choices.forEach((choice) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `quiz-${question.id}`;
        input.value = choice.id;
        input.id = `quiz-choice-${question.id}-${choice.id}`;
        const text = document.createElement('span');
        text.textContent = choice.text;
        label.append(input, text);
        choices.append(label);
        input.addEventListener('change', () => {
          answered.add(question.id);
          const correct = checkQuizAnswer(question.id, choice.id);
          const feedback = $(`#quiz-feedback-${question.id}`);
          feedback.className = correct ? 'status success' : 'status error';
          feedback.textContent = `${correct ? '理解正确' : '再想一想'}：${question.explanation}`;
          fieldset.dataset.state = correct ? 'correct' : 'retry';
          $('#quiz-progress').textContent = `已作答 ${answered.size} / ${QUIZ_QUESTIONS.length} · 可继续修改答案`;
        });
      });
      const feedback = document.createElement('p');
      feedback.className = 'status';
      feedback.id = `quiz-feedback-${question.id}`;
      feedback.setAttribute('role', 'status');
      feedback.textContent = '选择一个答案后立即查看解释。';
      fieldset.append(choices, feedback);
      list.append(fieldset);
    });
  }

  async function copyText(text) {
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      try {
        await global.navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // Continue to the selection-based fallback.
      }
    }
    const temporary = document.createElement('textarea');
    temporary.value = text;
    temporary.setAttribute('readonly', '');
    temporary.style.position = 'fixed';
    temporary.style.opacity = '0';
    document.body.append(temporary);
    temporary.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    temporary.remove();
    return copied;
  }

  function initCopyButtons() {
    $$('.copy-button').forEach((button) => {
      const feedback = document.createElement('span');
      feedback.className = 'status copy-status';
      feedback.setAttribute('role', 'status');
      button.insertAdjacentElement('afterend', feedback);
      button.addEventListener('click', async () => {
        const target = document.getElementById(button.dataset.copyTarget);
        if (!target || target.dataset.empty === 'true') {
          feedback.textContent = '暂无可复制的结果。';
          return;
        }
        const copied = await copyText(target.textContent);
        feedback.textContent = copied ? '已复制。' : '自动复制不可用，请手动选择结果。';
      });
    });
  }

  function initPage() {
    initPrinciplesLab();
    initCaesarLab();
    initRailFenceLab();
    initPigpenLab();
    initVernamLab();
    initOtpLab();
    initMorseLab();
    initAnalysisLab();
    initChallengeLab();
    initModernLab();
    initCommercialLab();
    initQuiz();
    initCopyButtons();
  }

  const api = {
    caesarTransform,
    railFenceEncrypt,
    railFenceDecrypt,
    getPigpenTokens,
    decodePigpenSymbols,
    xorBytes,
    hexToBytes,
    bytesToHex,
    xorTextWithHexKey,
    decryptHexWithHexKey,
    generateDemoKey,
    textToMorseTokens,
    morseToText,
    buildMorseTimeline,
    createMorsePlayer,
    normalizeChallengeAnswer,
    CHALLENGE_DATA,
    checkChallengeAnswer,
    loadProgress,
    saveProgress,
    applySubstitutionMapping,
    validateSubstitutionMapping,
    letterFrequencies,
    cribDrag,
    SUBSTITUTION_ALPHABET,
    QUIZ_QUESTIONS,
    checkQuizAnswer,
    COMMERCIAL_SCENARIOS,
    initCaesarLab,
    initRailFenceLab,
    initPigpenLab,
    initVernamLab,
    initOtpLab,
    initMorseLab,
    initAnalysisLab,
    initChallengeLab,
    initModernLab,
    initCommercialLab,
    initQuiz,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof document !== 'undefined') {
    global.CryptoLab = api;
    document.addEventListener('DOMContentLoaded', initPage, { once: true });
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
