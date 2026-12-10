/*! goodstudy:chrome60-downgraded */
(function(root) {
  "use strict";
  const WORDS = ["AX", "BX", "CX", "DX", "SI", "DI", "BP", "SP"];
  const BYTES = ["AL", "AH", "BL", "BH", "CL", "CH", "DL", "DH"];
  const OPS = { MOV: 2, ADD: 2, SUB: 2, CMP: 2, AND: 2, OR: 2, XOR: 2, INC: 1, DEC: 1, NOT: 1, PUSH: 1, POP: 1, JMP: 1, JE: 1, JZ: 1, JNE: 1, JNZ: 1, JC: 1, JNC: 1, JA: 1, JB: 1, JG: 1, JL: 1, LOOP: 1, NOP: 0, HLT: 0, XCHG: 2 };
  class Machine {
    constructor(source, initial = {}) {
      this.regs = Object.fromEntries(WORDS.map((r) => [r, 0]));
      this.regs.SP = 65534;
      Object.assign(this.regs, initial.regs || {});
      this.flags = { CF: 0, ZF: 0, SF: 0, OF: 0, PF: 0, AF: 0 };
      this.memory = new Uint8Array(65536);
      for (const [a, v] of Object.entries(initial.memory || {})) this.memory[Number(a) & 65535] = v;
      this.code = [];
      this.labels = {};
      this.ip = 0;
      this.history = [];
      this.halted = false;
      source.split("\n").forEach((raw, i) => {
        let s = raw.split(";")[0].trim().toUpperCase();
        if (!s) return;
        const label = s.match(/^([A-Z_]\w*):/);
        if (label) {
          if (Object.prototype.hasOwnProperty.call(this.labels, label[1])) throw Error(`第 ${i + 1} 行：标签重复`);
          this.labels[label[1]] = this.code.length;
          s = s.slice(label[0].length).trim();
        }
        if (!s) return;
        const match = s.match(/^(\S+)(?:\s+(.*))?$/);
        const op = match[1];
        const args = match[2] ? match[2].split(",").map((x) => x.trim()) : [];
        if (!Object.prototype.hasOwnProperty.call(OPS, op)) throw Error(`第 ${i + 1} 行：不支持 ${op}，请查看指令手册`);
        if (args.length !== OPS[op] || args.some((a) => !a)) throw Error(`第 ${i + 1} 行：${op} 需要 ${OPS[op]} 个操作数`);
        this.code.push({ op, args, line: i + 1, text: s });
      });
      this.halted = this.code.length === 0;
    }
    number(s) {
      if (/^[-+]?\d+$/.test(s)) return Number(s);
      if (/^0X[\dA-F]+$/i.test(s)) return parseInt(s.slice(2), 16);
      if (/^[0-9][\dA-F]*H$/i.test(s)) return parseInt(s.slice(0, -1), 16);
      if (/^[01]+B$/i.test(s)) return parseInt(s.slice(0, -1), 2);
      throw Error(`无法识别操作数 ${s}`);
    }
    operand(s) {
      if (WORDS.includes(s)) return { type: "reg", name: s, width: 16 };
      if (BYTES.includes(s)) return { type: "reg", name: s, width: 8 };
      const m = s.match(/^(?:(BYTE|WORD)\s+PTR\s+)?\[([^\]]+)\]$/);
      if (m) {
        const expr = m[2].replace(/\s/g, "");
        const parts = expr.match(/[+-]?[^+-]+/g) || [];
        if (parts.join("") !== expr) throw Error("内存地址格式错误");
        let address = 0;
        const regs = [];
        for (let p of parts) {
          const sign = p[0] === "-" ? -1 : 1;
          p = p.replace(/^[+-]/, "");
          if (WORDS.includes(p)) {
            if (!["BX", "BP", "SI", "DI"].includes(p) || sign < 0) throw Error("8086 地址仅支持 BX/BP 与 SI/DI 的合法组合");
            regs.push(p);
            address += this.regs[p];
          } else address += sign * this.number(p);
        }
        if (regs.length > 2 || regs.length === 2 && !(["BX", "BP"].includes(regs[0]) && ["SI", "DI"].includes(regs[1]) || ["SI", "DI"].includes(regs[0]) && ["BX", "BP"].includes(regs[1]))) throw Error("非法的 8086 寻址组合");
        return { type: "mem", address: address & 65535, width: m[1] ? m[1] === "BYTE" ? 8 : 16 : null };
      }
      return { type: "imm", value: this.number(s), width: null };
    }
    get(o, width = 16) {
      if (o.type === "imm") return o.value;
      if (o.type === "mem") return this.memory[o.address] + (width === 16 ? this.memory[o.address + 1 & 65535] * 256 : 0);
      if (o.width === 16) return this.regs[o.name];
      const word = this.regs[o.name[0] + "X"];
      return o.name[1] === "H" ? word >>> 8 : word & 255;
    }
    set(o, value, width) {
      const mask = width === 8 ? 255 : 65535;
      value &= mask;
      if (o.type === "imm") throw Error("目的操作数不能是立即数");
      if (o.type === "mem") {
        this.memory[o.address] = value & 255;
        if (width === 16) this.memory[o.address + 1 & 65535] = value >>> 8;
        return;
      }
      if (o.width === 16) this.regs[o.name] = value;
      else {
        const r = o.name[0] + "X";
        this.regs[r] = o.name[1] === "H" ? this.regs[r] & 255 | value << 8 : this.regs[r] & 65280 | value;
      }
    }
    read(s) {
      const o = this.operand(s.toUpperCase());
      return this.get(o, o.width || 16);
    }
    resultFlags(a, b, result, width, sub = false, logic = false) {
      const mask = width === 8 ? 255 : 65535, sign = width === 8 ? 128 : 32768, r = result & mask;
      this.flags.ZF = +(r === 0);
      this.flags.SF = +!!(r & sign);
      this.flags.PF = +((r & 255).toString(2).replace(/0/g, "").length % 2 === 0);
      this.flags.CF = logic ? 0 : +(sub ? a < b : result > mask);
      this.flags.OF = logic ? 0 : +!!((sub ? a ^ b : ~(a ^ b)) & (a ^ r) & sign);
      this.flags.AF = logic ? 0 : +!!((a ^ b ^ r) & 16);
    }
    step() {
      if (this.halted) return null;
      const inst = this.code[this.ip];
      const { op, args } = inst;
      let next = this.ip + 1;
      try {
        if (["JMP", "JE", "JZ", "JNE", "JNZ", "JC", "JNC", "JA", "JB", "JG", "JL", "LOOP"].includes(op)) {
          if (!Object.prototype.hasOwnProperty.call(this.labels, args[0])) throw Error(`找不到标签 ${args[0]}`);
          const f = this.flags;
          if (op === "LOOP") this.regs.CX = this.regs.CX - 1 & 65535;
          const jump = { JMP: true, JE: !!f.ZF, JZ: !!f.ZF, JNE: !f.ZF, JNZ: !f.ZF, JC: !!f.CF, JNC: !f.CF, JA: !f.CF && !f.ZF, JB: !!f.CF, JG: !f.ZF && f.SF === f.OF, JL: f.SF !== f.OF, LOOP: this.regs.CX !== 0 }[op];
          if (jump) next = this.labels[args[0]];
        } else if (op === "HLT") this.halted = true;
        else if (op !== "NOP") {
          const a = this.operand(args[0]), b = args[1] ? this.operand(args[1]) : null;
          const width = a.width || (b == null ? void 0 : b.width) || (op === "PUSH" || op === "POP" ? 16 : null);
          if (!width) throw Error("请用 BYTE PTR 或 WORD PTR 指定内存操作数宽度");
          if (a.type === "imm") throw Error("目的操作数不能是立即数；8086 PUSH 也不支持立即数");
          if (b && a.type === "mem" && b.type === "mem") throw Error("不能直接在两个内存操作数之间操作");
          if ((b == null ? void 0 : b.width) && a.width && b.width !== a.width) throw Error("操作数宽度不一致：8 位和 16 位不能混用");
          if ((b == null ? void 0 : b.type) === "imm" && (b.value < -(2 ** (width - 1)) || b.value >= 2 ** width)) throw Error(`立即数超出 ${width} 位范围`);
          const av = this.get(a, width), bv = b ? this.get(b, width) & (width === 8 ? 255 : 65535) : 0;
          if (op === "MOV") this.set(a, bv, width);
          else if (op === "XCHG") {
            if (b.type === "imm") throw Error("XCHG 不支持立即数");
            this.set(a, bv, width);
            this.set(b, av, width);
          } else if (op === "PUSH" || op === "POP") {
            if (width !== 16) throw Error("8086 堆栈操作必须是 16 位");
            if (op === "PUSH") {
              if (a.name === "SP") throw Error("教学模拟器不支持 PUSH SP");
              this.regs.SP = this.regs.SP - 2 & 65535;
              this.set({ type: "mem", address: this.regs.SP }, av, 16);
            } else {
              const v = this.get({ type: "mem", address: this.regs.SP }, 16);
              this.regs.SP = this.regs.SP + 2 & 65535;
              this.set(a, v, 16);
            }
          } else if (op === "NOT") this.set(a, ~av, width);
          else {
            const sub = ["SUB", "CMP", "DEC"].includes(op), logic = ["AND", "OR", "XOR"].includes(op), unary = ["INC", "DEC"].includes(op), v = unary ? 1 : bv;
            const result = op === "AND" ? av & v : op === "OR" ? av | v : op === "XOR" ? av ^ v : sub ? av - v : av + v;
            const cf = this.flags.CF;
            this.resultFlags(av, v, result, width, sub, logic);
            if (unary) this.flags.CF = cf;
            if (op !== "CMP") this.set(a, result, width);
          }
        }
      } catch (e) {
        throw Error(`第 ${inst.line} 行：${e.message}`);
      }
      this.ip = next;
      this.halted = this.halted || this.ip >= this.code.length;
      this.history.push(inst);
      return inst;
    }
    run(limit = 1e4) {
      let count = 0;
      while (!this.halted) {
        if (count++ >= limit) throw Error(`达到 ${limit} 步执行上限，请检查循环条件`);
        this.step();
      }
      return this;
    }
  }
  root.CPU8086 = { Machine, WORDS, OPS };
  if (typeof module !== "undefined") module.exports = root.CPU8086;
})(typeof window === "undefined" ? globalThis : window);
(function(root) {
  const r = (name, value) => ({ label: `${name} = ${value.toString(16).toUpperCase().padStart(name.length === 2 && /[HL]$/.test(name) ? 2 : 4, "0")}h`, check: (m) => m.read(name) === value });
  const used = (op) => ({ label: `使用 ${op} 指令`, check: (m) => m.history.some((i) => i.op === op) });
  const mem = (a, v) => ({ label: `[${a.toString(16).toUpperCase()}h] = ${v.toString(16).toUpperCase().padStart(4, "0")}h`, check: (m) => m.read(`[${a.toString(16)}h]`) === v });
  const raw = [
    ["初识寄存器", "MOV · 立即数传送", "将第一条指令送入处理器。让 AX 寄存器保存数字 42，点亮你的第一个数据单元。", "寄存器是 CPU 内部的高速存储单元。AX 是一个 16 位通用寄存器，能保存 0000h～FFFFh。MOV 目的, 源 将源数据复制到目的位置，不改变源数据，也不影响标志位。", "MOV AX, 42", "; 将十进制 42 放入 AX\nMOV AX, 0\n\n; 点击「运行代码」检查结果", [r("AX", 42)], "把 MOV AX, 0 中的 0 改成 42。十进制 42 也可以写成 2Ah。", "MOV AX, 42"],
    ["数据接力", "MOV · 寄存器传送", "将 AX 中的 002Ah 复制到 BX，保留 AX 的原值。", "MOV BX, AX 会复制 AX 的内容，而不会清空 AX。两边操作数的位数必须一致。", "MOV BX, AX", "; AX 已初始化为 002Ah\n; 在下方写入数据传送指令\n", [r("AX", 42), r("BX", 42), used("MOV")], "目的操作数写在前面：MOV BX, AX。", "MOV BX, AX", { regs: { AX: 42 } }],
    ["拆分一个字", "AH / AL · 高低字节", "分别设置 AH = 12h、AL = 34h，让 AX 组合成 1234h。", "AX 的高 8 位叫 AH，低 8 位叫 AL。修改其中一个字节不会改变另一个。十六进制数以 h 结尾，A～F 开头时需要前导 0，例如 0FFh。", "MOV AH, 12h", "; 分别设置两个 8 位寄存器\nMOV AH, 0\nMOV AL, 0", [r("AH", 18), r("AL", 52)], "AX = AH × 256 + AL。使用两条 MOV。", "MOV AH, 12h\nMOV AL, 34h"],
    ["交换位置", "XCHG · 数据交换", "交换 AX 与 BX 中的数据。AX 初始为 10，BX 初始为 20。", "XCHG 交换两个同宽操作数，避免用第三个寄存器暂存数据。它不会改变标志位。", "XCHG AX, BX", "; AX = 10，BX = 20\n; 交换两个寄存器\n", [r("AX", 20), r("BX", 10), used("XCHG")], "XCHG AX, BX 一条指令即可完成交换。", "XCHG AX, BX", { regs: { AX: 10, BX: 20 } }],
    ["加法引擎", "ADD · 加法", "计算 25 + 17，将结果保存在 AX 中。", "ADD 目的, 源 把相加后的结果写回目的操作数，并更新标志位。源操作数保持原值。", "ADD AX, 17", "MOV AX, 25\n; 将 17 加到 AX\n", [r("AX", 42), used("ADD")], "先 MOV 初始化 AX，再 ADD AX, 17。", "MOV AX, 25\nADD AX, 17"],
    ["倒计时", "SUB / DEC · 减法", "从 AX = 30 出发，先减 9，再递减 1，得到 20。", "SUB 可以减去任意操作数；DEC 只减 1。DEC 更新 ZF、SF、OF 等标志，但保留 CF。", "SUB AX, 9", "MOV AX, 30\n; 减 9，再减 1\n", [r("AX", 20), used("SUB"), used("DEC")], "依次执行 SUB AX, 9 和 DEC AX。", "MOV AX, 30\nSUB AX, 9\nDEC AX"],
    ["越过边界", "CF / ZF · 无符号溢出", "让 16 位 AX 从 FFFFh 加 1，观察回绕与标志位。", "16 位结果只保留低 16 位。FFFFh + 1 的结果是 0000h，同时 CF = 1 表示产生进位，ZF = 1 表示结果为零。", "ADD AX, 1", "MOV AX, 0FFFFh\n; 再加 1 会发生什么？\n", [r("AX", 0), { label: "CF = 1，ZF = 1", check: (m) => m.flags.CF === 1 && m.flags.ZF === 1 }, used("ADD")], "添加 ADD AX, 1。MOV 不影响标志位，ADD 会更新标志位。", "MOV AX, 0FFFFh\nADD AX, 1"],
    ["位运算工坊", "AND / OR / XOR · 逻辑运算", "AX 初始为 AB12h。保留低字节，再将低 4 位设为 1；最后使用 XOR 清零 BX。", "AND 用掩码保留位；OR 把选定位设为 1；XOR 两个相同数会得到零。逻辑运算会清除 CF 和 OF。", "AND AX, 00FFh", "; AX = AB12h，BX = FFFFh\n; 保留 AX 低字节，并设置低四位\n", [r("AX", 31), r("BX", 0), used("AND"), used("OR"), used("XOR")], "依次使用 AND AX, 00FFh、OR AX, 000Fh、XOR BX, BX。", "AND AX, 00FFh\nOR AX, 000Fh\nXOR BX, BX", { regs: { AX: 43794, BX: 65535 } }],
    ["访问内存", "[地址] · 直接寻址", "将 1234h 写到地址 0100h，再从该地址读回 BX。", "方括号表示访问内存。本实验台提供一个 64 KiB 教学数据段。一个字占两个字节，低字节在低地址。MOV WORD PTR [100h], 1234h 显式指定 16 位宽度。", "MOV BX, [100h]", "MOV AX, 1234h\n; 写入 [100h]，然后读回 BX\n", [mem(256, 4660), r("BX", 4660)], "使用 MOV [100h], AX，再使用 MOV BX, [100h]。", "MOV AX, 1234h\nMOV [100h], AX\nMOV BX, [100h]"],
    ["地址导航", "BX / SI · 间接寻址", "用 BX = 0100h、SI = 2 访问 [BX+SI]，将其中的 002Ah 读入 AX。", "8086 支持 BX/BP 配合 SI/DI 的寻址组合。[BX+SI] 的偏移地址等于两个寄存器之和；AX 不能作为 8086 内存地址寄存器。", "MOV AX, [BX+SI]", "MOV BX, 100h\nMOV SI, 2\n; 从组合地址读取一个字\n", [r("BX", 256), r("SI", 2), r("AX", 42)], "有效偏移为 0100h + 2 = 0102h，使用 MOV AX, [BX+SI]。", "MOV BX, 100h\nMOV SI, 2\nMOV AX, [BX+SI]", { memory: { 258: 42, 259: 0 } }],
    ["做出判断", "CMP / JE · 条件跳转", "比较 AX 与 42，相等时让 BX = 1，否则 BX = 0。AX 已经初始化为 42。", "CMP 只更新减法产生的标志位，不保存减法结果。JE 在 ZF = 1 时跳转，即比较结果相等时。标签后跟冒号。", "CMP AX, 42", "MOV BX, 0\nCMP AX, 42\n; 相等时跳到 equal\nJMP done\nequal:\nMOV BX, 1\ndone:\nNOP", [r("AX", 42), r("BX", 1), used("CMP"), used("JE")], "在 CMP 后增加 JE equal，就能跳过 JMP done。", "MOV BX, 0\nCMP AX, 42\nJE equal\nJMP done\nequal:\nMOV BX, 1\ndone:\nNOP", { regs: { AX: 42 } }],
    ["循环计数器", "LOOP · 重复执行", "让 AX 从 0 开始加 2，重复 5 次，得到 10。", "LOOP 先将 CX 减 1，若 CX 不为 0 就跳转。它不会改变标志位。注意：CX 初始为 0 时，第一次减 1 会变成 FFFFh。", "LOOP again", "MOV AX, 0\nMOV CX, 5\nagain:\nADD AX, 2\n; 回到 again，直到 CX = 0\n", [r("AX", 10), r("CX", 0), used("LOOP")], "在最后加上 LOOP again。", "MOV AX, 0\nMOV CX, 5\nagain:\nADD AX, 2\nLOOP again"],
    ["堆栈收纳箱", "PUSH / POP · 后进先出", "将 AX 中的 1234h 入栈，清零 AX，再将栈顶弹出到 BX。", "PUSH 先将 SP 减 2，再保存一个字；POP 读出栈顶的字，再将 SP 加 2。最后入栈的数据最先出栈。实验台使用同一个教学数据段展示堆栈。", "PUSH AX", "MOV AX, 1234h\n; 保存 AX\n\nXOR AX, AX\n; 恢复到 BX\n", [r("AX", 0), r("BX", 4660), r("SP", 65534), used("PUSH"), used("POP")], "在 XOR 前加 PUSH AX，在 XOR 后加 POP BX。", "MOV AX, 1234h\nPUSH AX\nXOR AX, AX\nPOP BX"],
    ["寻找较大值", "CMP / JA · 无符号比较", "比较 AX = 18 和 BX = 27，将较大值复制到 DX。", "JA 用于无符号“大于”，条件是 CF = 0 且 ZF = 0。JG 则用于有符号“大于”。两者解释数值的方式不同。", "JA ax_larger", "; AX = 18，BX = 27\nCMP AX, BX\n; 编写分支，把较大值放入 DX\n", [r("DX", 27), used("CMP"), used("JA")], "先 JA ax_larger，否则 MOV DX, BX 并跳过较小分支。", "CMP AX, BX\nJA ax_larger\nMOV DX, BX\nJMP done\nax_larger:\nMOV DX, AX\ndone:\nNOP", { regs: { AX: 18, BX: 27 } }],
    ["搬运数据块", "SI / DI · 内存与循环", "将 0100h 开始的三个字（1、2、3）复制到 0200h 开始的内存。", "每个字占 2 字节，所以地址每次前进 2。8086 的 MOV 不允许两个操作数同时是内存，需借助 AX 中转。", "MOV AX, [SI]", "MOV SI, 100h\nMOV DI, 200h\nMOV CX, 3\ncopy_word:\n; 读取、写入，然后更新地址\n", [mem(512, 1), mem(514, 2), mem(516, 3), r("CX", 0), used("LOOP")], "循环内依次 MOV AX, [SI]、MOV [DI], AX、ADD SI, 2、ADD DI, 2，再 LOOP。", "MOV SI, 100h\nMOV DI, 200h\nMOV CX, 3\ncopy_word:\nMOV AX, [SI]\nMOV [DI], AX\nADD SI, 2\nADD DI, 2\nLOOP copy_word", { memory: { 256: 1, 258: 2, 260: 3 } }],
    ["最终任务：累加器", "综合挑战 · 读取 / 循环 / 保存", "计算内存 0100h 中五个字 3、5、7、9、11 的和，保存到 AX 和 [0200h]。", "把前面的能力组合起来：SI 遍历数据，CX 控制循环，AX 保存累计和。每次地址加 2，最后将结果写回内存。", "ADD AX, [SI]", "MOV SI, 100h\nMOV CX, 5\nXOR AX, AX\nsum_loop:\n; 累加当前字，移动指针并循环\n\n; 将结果保存到 [200h]\n", [r("AX", 35), mem(512, 35), r("CX", 0), used("LOOP")], "循环内 ADD AX, [SI]、ADD SI, 2、LOOP sum_loop；循环后 MOV [200h], AX。", "MOV SI, 100h\nMOV CX, 5\nXOR AX, AX\nsum_loop:\nADD AX, [SI]\nADD SI, 2\nLOOP sum_loop\nMOV [200h], AX", { memory: { 256: 3, 258: 5, 260: 7, 262: 9, 264: 11 } }]
  ];
  root.LESSONS = raw.map((a, i) => ({ id: i + 1, title: a[0], subtitle: a[1], mission: a[2], theory: a[3], example: a[4], starter: a[5], goals: a[6], hint: a[7], solution: a[8], initial: a[9] || {}, chapter: Math.floor(i / 4), xp: i < 4 ? 100 : i < 8 ? 150 : i < 12 ? 200 : 250 }));
  if (typeof module !== "undefined") module.exports = root.LESSONS;
})(typeof window === "undefined" ? globalThis : window);
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const chapters = ["基础指令", "算术与逻辑", "内存与控制", "综合挑战"];
  const chapterEnglish = ["FOUNDATIONS", "ARITHMETIC", "MEMORY & FLOW", "CHALLENGES"];
  const { Machine, WORDS } = CPU8086;
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const hex = (n, w = 4) => n.toString(16).toUpperCase().padStart(w, "0");
  let storageOK = true, saved = { completed: [], drafts: {}, last: 1 };
  try {
    const value = JSON.parse(localStorage.getItem("8086-lab-v1") || "null");
    if (value && typeof value === "object") saved = { completed: Array.isArray(value.completed) ? value.completed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 16) : [], drafts: value.drafts && typeof value.drafts === "object" ? value.drafts : {}, last: Number.isInteger(value.last) ? value.last : 1 };
  } catch (e) {
    storageOK = false;
  }
  saved.completed = [...new Set(saved.completed)];
  let current, machine, machineSource = "", executed = false, failed = false, memoryAddress = 256, previousRegs = {}, toastTimer;
  function save() {
    try {
      localStorage.setItem("8086-lab-v1", JSON.stringify(saved));
    } catch (e) {
      storageOK = false;
    }
    if (!storageOK) $("saved-status").textContent = "当前浏览器无法保存进度";
  }
  function notify(text) {
    $("toast").textContent = text;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").hidden = true, 3e3);
  }
  function renderNav() {
    $("lesson-nav").innerHTML = chapters.map((c, index) => `<div class="chapter-heading">${String(index + 1).padStart(2, "0")} / ${c}</div>` + LESSONS.filter((l) => l.chapter === index).map((l) => `<button class="lesson-link ${(current == null ? void 0 : current.id) === l.id ? "active" : ""}" data-level="${l.id}" ${(current == null ? void 0 : current.id) === l.id ? 'aria-current="step"' : ""}><span class="nav-number">${String(l.id).padStart(2, "0")}</span><span>${escape(l.title)}</span>${saved.completed.includes(l.id) ? '<span class="nav-check" aria-label="已完成">✓</span>' : '<span class="nav-circle" aria-hidden="true"></span>'}</button>`).join("")).join("");
    const count = saved.completed.length, percent = Math.round(count / 16 * 100), xp = LESSONS.filter((l) => saved.completed.includes(l.id)).reduce((a, l) => a + l.xp, 0);
    $("complete-count").innerHTML = `${String(count).padStart(2, "0")}<span>/ 16</span>`;
    $("xp-count").innerHTML = `${xp}<span> XP</span>`;
    $("progress-percent").textContent = percent + "%";
    $("progress-fill").style.setProperty("--v", percent + "%");
  }
  function log(message, type = "info") {
    const line = document.createElement("div");
    line.className = "log-entry " + type;
    const stamp = (/* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", { hour12: false });
    line.innerHTML = `<span class="log-time">${escape(stamp)}</span><span class="log-message"><span class="log-prefix">${type === "error" ? "!" : type === "good" ? "✓" : "›"}</span>${escape(message)}</span>`;
    $("console-output").append(line);
    while ($("console-output").children.length > 100) $("console-output").firstChild.remove();
    $("console-output").scrollTop = $("console-output").scrollHeight;
  }
  function highlight() {
    var _a;
    const code = $("code").value;
    const tokens = /(;[^\n]*|\b(?:MOV|ADD|SUB|CMP|AND|OR|XOR|INC|DEC|NOT|PUSH|POP|JMP|JE|JZ|JNE|JNZ|JC|JNC|JA|JB|JG|JL|LOOP|NOP|HLT|XCHG)\b|\b(?:AX|BX|CX|DX|SI|DI|BP|SP|AH|AL|BH|BL|CH|CL|DH|DL)\b|\b(?:0x[\dA-F]+|[0-9][\dA-F]*h|[01]+b|\d+)\b|\b[A-Z_]\w*:)/gi;
    let out = "", last = 0;
    for (const m of code.matchAll(tokens)) {
      out += escape(code.slice(last, m.index));
      const s = m[0];
      const cls = s[0] === ";" ? "comment" : s.endsWith(":") ? "label" : /^(AX|BX|CX|DX|SI|DI|BP|SP|AH|AL|BH|BL|CH|CL|DH|DL)$/i.test(s) ? "reg" : /^\d/.test(s) ? "number" : "op";
      out += `<span class="token-${cls}">${escape(s)}</span>`;
      last = m.index + s.length;
    }
    $("code-highlight").innerHTML = out + escape(code.slice(last)) + "\n";
    const nextLine = executed && !machine.halted ? (_a = machine.code[machine.ip]) == null ? void 0 : _a.line : -1;
    $("line-numbers").innerHTML = code.split("\n").map((_, i) => `<div class="${i + 1 === nextLine ? "current-line" : ""}">${i + 1 === nextLine ? "› " : ""}${i + 1}</div>`).join("");
    syncScroll();
    cursor();
  }
  function syncScroll() {
    $("code-highlight").scrollTop = $("code").scrollTop;
    $("code-highlight").scrollLeft = $("code").scrollLeft;
    $("line-numbers").scrollTop = $("code").scrollTop;
  }
  function cursor() {
    const s = $("code").value.slice(0, $("code").selectionStart).split("\n");
    $("cursor-position").textContent = `行 ${s.length}，列 ${s[s.length - 1].length + 1}`;
  }
  function renderMemory() {
    $("memory-rows").innerHTML = Array.from({ length: 6 }, (_, row) => {
      const addr = memoryAddress + row * 8 & 65535;
      return `<div class="memory-row"><code>${hex(addr)}</code><span>${Array.from({ length: 8 }, (_2, i) => hex(machine.memory[addr + i & 65535], 2)).join(" ")}</span></div>`;
    }).join("");
  }
  function renderCPU() {
    const names = { AX: "累加器", BX: "基址", CX: "计数", DX: "数据", SI: "源索引", DI: "目的索引", BP: "基址指针", SP: "堆栈指针" };
    $("registers").innerHTML = WORDS.map((r) => `<div class="register-row ${previousRegs[r] !== void 0 && previousRegs[r] !== machine.regs[r] ? "changed" : ""}"><span class="reg-name">${r}<span class="reg-description">${names[r]}</span></span><span class="reg-hex">${hex(machine.regs[r])}</span><span class="reg-dec">${machine.regs[r]}</span></div>`).join("");
    const flagNames = { CF: "进位：无符号加法进位或减法借位", ZF: "零：运算结果为零", SF: "符号：结果最高位", OF: "溢出：有符号运算溢出", PF: "奇偶：低字节中 1 的个数为偶数", AF: "辅助进位：低四位产生进位或借位；逻辑运算后值不作判断" };
    $("flags").innerHTML = Object.keys(flagNames).map((f) => `<div class="flag ${machine.flags[f] ? "on" : ""}" title="${flagNames[f]}" aria-label="${flagNames[f]}，${machine.flags[f]}">${f}<b>${machine.flags[f]}</b></div>`).join("");
    $("ah-value").textContent = hex(machine.read("AH"), 2);
    $("al-value").textContent = hex(machine.read("AL"), 2);
    $("instruction-count").textContent = machine.history.length + " 条已执行";
    $("goals").innerHTML = current.goals.map((g) => {
      const done = executed && !failed && g.check(machine);
      return `<div class="goal-item ${done ? "met" : ""}"><span class="goal-box">${done ? "✓" : ""}</span>${escape(g.label)}</div>`;
    }).join("");
    renderMemory();
    highlight();
  }
  function resetCPU() {
    machine = new Machine("", current.initial);
    machineSource = "";
    executed = false;
    failed = false;
    previousRegs = {};
    $("editor-status").textContent = "准备就绪";
    $("console-badge").textContent = "等待运行";
    $("success-banner").hidden = true;
    renderCPU();
  }
  function select(id) {
    id = Math.min(16, Math.max(1, Number(id) || 1));
    current = LESSONS[id - 1];
    saved.last = id;
    save();
    const n = String(id).padStart(2, "0");
    $("code").value = typeof saved.drafts[id] === "string" ? saved.drafts[id] : current.starter;
    $("code").scrollTop = 0;
    $("code").scrollLeft = 0;
    $("level-number").textContent = n;
    $("lesson-title").textContent = current.title;
    $("chapter-label").textContent = `第 ${String(current.chapter + 1).padStart(2, "0")} 章 · ${chapters[current.chapter]}`;
    $("difficulty").textContent = ["入门", "基础", "进阶", "挑战"][current.chapter];
    $("reward").textContent = `+${current.xp} XP`;
    $("lesson-position").textContent = `关卡 ${n} / 16`;
    $("filename").textContent = `level_${n}.asm`;
    $("mission").textContent = current.mission;
    $("theory").textContent = current.theory;
    $("example").textContent = current.example;
    $("knowledge-tag").textContent = current.subtitle.split(" · ")[0];
    $("previous-button").disabled = id === 1;
    $("next-top-button").disabled = id === 16;
    memoryAddress = id >= 15 ? 512 : 256;
    $("memory-address").value = hex(memoryAddress);
    $("console-output").innerHTML = "";
    renderNav();
    resetCPU();
    log(`关卡 ${n} 已载入。${current.subtitle}。`);
    log(saved.completed.includes(id) ? "你已完成本关，可以继续练习或自由选择其他关卡。" : "在编辑器中完成指令，点击运行代码；也可以单步观察每条指令。");
    document.title = `${n} ${current.title} · 8086 实验室`;
  }
  function navigate(id) {
    if (id < 1 || id > 16) return;
    const target = "#level-" + id;
    if (location.hash === target) select(id);
    else location.hash = target;
  }
  function checkCompletion() {
    if (!machine.halted || !machine.history.length) return;
    const pass = current.goals.every((g) => g.check(machine));
    if (pass) {
      const isNew = !saved.completed.includes(current.id);
      if (isNew) {
        saved.completed.push(current.id);
        save();
        renderNav();
      }
      $("console-badge").textContent = "任务完成";
      $("editor-status").textContent = "执行完毕 · 目标达成";
      log(isNew ? `全部目标达成！获得 ${current.xp} XP。` : "全部目标达成！本关已经完成，继续巩固知识。", "good");
      $("success-title").textContent = saved.completed.length === 16 ? "全部 16 关已完成！" : "关卡完成，干得漂亮。";
      $("success-text").textContent = saved.completed.length === 16 ? "你已经掌握这组指令，随时回来尝试不同写法。" : `${current.title} · ${isNew ? `+${current.xp} XP 已收入` : "已完成复习"}，继续探索下一条指令。`;
      $("next-button-label").textContent = current.id === 16 ? "返回第一关" : "下一关";
      $("success-banner").hidden = false;
    } else {
      log("程序已结束，还有目标未达成。对照寄存器和目标，调整代码后再次运行。");
      $("console-badge").textContent = "继续尝试";
    }
  }
  function execute(single) {
    try {
      const source = $("code").value;
      if (!single || !executed || failed || machine.halted || machineSource !== source) {
        machine = new Machine(source, current.initial);
        machineSource = source;
        previousRegs = { ...machine.regs };
        executed = true;
        failed = false;
        $("success-banner").hidden = true;
      } else previousRegs = { ...machine.regs };
      if (!machine.code.length) {
        log("先写一条指令再运行，例如 MOV AX, 42。", "error");
        renderCPU();
        return;
      }
      if (single) {
        if (machine.history.length >= 1e4) throw Error("达到 10000 步执行上限，请调整循环后重新运行");
        const inst = machine.step();
        log(`第 ${inst.line} 行  ${inst.text}`);
      } else {
        machine.run(1e4);
        log(`执行结束，共执行 ${machine.history.length} 条指令。`);
      }
      $("editor-status").textContent = machine.halted ? "执行完毕" : `下一条：第 ${machine.code[machine.ip].line} 行`;
      $("console-badge").textContent = machine.halted ? "执行完毕" : "单步执行";
      renderCPU();
      checkCompletion();
    } catch (e) {
      failed = true;
      executed = true;
      $("success-banner").hidden = true;
      $("editor-status").textContent = "请检查代码";
      $("console-badge").textContent = "执行错误";
      log(e.message, "error");
      renderCPU();
    }
  }
  function showDialog(title, content) {
    $("dialog-title").textContent = title;
    $("dialog-content").innerHTML = content;
    $("lab-scrim").hidden = false;
    if (!$("help-dialog").open) $("help-dialog").showModal();
  }
  function showHint() {
    showDialog("一点提示，向前一步", `<p>${escape(current.hint)}</p><p class="help-note">先尝试自己写出指令。查看答案不会影响选关或进度。</p><div class="dialog-actions"><button type="button" class="cw-btn cw-btn--ghost" id="show-answer">查看参考答案</button><button type="button" class="cw-btn" id="keep-trying">继续尝试</button></div>`);
    $("show-answer").onclick = showAnswer;
    $("keep-trying").onclick = () => $("help-dialog").close();
  }
  function showAnswer() {
    showDialog("参考答案 · " + current.title, `<pre>${escape(current.solution)}</pre><p class="help-note">你也可以使用其他指令组合，只要满足本关所有目标。</p><div class="dialog-actions"><button type="button" class="cw-btn" id="apply-answer">填入编辑器</button><button type="button" class="cw-btn cw-btn--ghost" id="answer-close">返回练习</button></div>`);
    $("apply-answer").onclick = () => {
      $("code").value = current.solution;
      onEdit();
      $("help-dialog").close();
      notify("参考答案已填入，试试单步执行。");
    };
    $("answer-close").onclick = () => $("help-dialog").close();
  }
  function manual() {
    const rows = [["MOV dst, src", "复制数据；不修改标志位。"], ["XCHG a, b", "交换同宽操作数；不支持立即数。"], ["ADD / SUB dst, src", "加法 / 减法，更新算术标志。"], ["INC / DEC dst", "加 1 / 减 1，保留 CF。"], ["CMP a, b", "按减法设置标志，不改变操作数。"], ["AND / OR / XOR dst, src", "逐位逻辑运算，清除 CF 和 OF；AF 未定义。"], ["NOT dst", "逐位取反，不修改标志位。"], ["JMP label", "无条件跳转。"], ["JE / JZ · JNE / JNZ", "相等 / 零时跳转；不相等 / 非零时跳转。"], ["JC / JB · JNC", "有进位 / 无符号小于时跳转；无进位时跳转。"], ["JA · JG · JL", "无符号大于；有符号大于；有符号小于。"], ["LOOP label", "CX 减 1；非零时跳转，不改变标志位。"], ["PUSH src / POP dst", "16 位入栈 / 出栈；不支持立即数或 PUSH SP。"], ["NOP / HLT", "空操作 / 停止执行。"]];
    showDialog("8086 指令手册", `<p>指令格式：<code>操作码 目的操作数, 源操作数</code>。大小写均可，分号后是注释。</p><table><thead><tr><th>指令</th><th>作用</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${escape(r[0])}</td><td>${escape(r[1])}</td></tr>`).join("")}</tbody></table><h3>数字与寻址</h3><p>十进制 <code>42</code>，十六进制 <code>2Ah</code> 或 <code>0x2A</code>，二进制 <code>101010b</code>。A～F 开头的 h 后缀数应加前导 0，例如 <code>0FFh</code>。内存支持直接地址、BX / BP / SI / DI 及合法的基址与变址组合。</p><pre>MOV AX, 42
MOV WORD PTR [100h], 1234h
MOV AL, BYTE PTR [BX+SI+2]</pre><h3>关于教学模拟器</h3><p>仅实现上表指令子集，采用单个 64 KiB 数据段，以小端序展示内存和堆栈。不模拟段寄存器、物理地址、真实 IP、中断、I/O、时序或 DOS。SP 初始为 FFFEh。一次运行最多执行 10,000 条指令。</p><p class="help-note">运行代码会从本关初始状态重新执行；单步执行会保留当前状态，程序结束后再点单步将重新开始。编辑代码会复位处理器。Ctrl / Cmd + Enter 运行，编辑器内 Tab 插入四个空格，Esc 后 Tab 可离开编辑器。进度仅保存在当前浏览器。</p>`);
  }
  function onEdit() {
    saved.drafts[current.id] = $("code").value;
    save();
    resetCPU();
  }
  $("lesson-nav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-level]");
    if (b) navigate(Number(b.dataset.level));
  });
  $("run-button").onclick = () => execute(false);
  $("step-button").onclick = () => execute(true);
  $("code").addEventListener("input", onEdit);
  $("code").addEventListener("scroll", syncScroll);
  $("code").addEventListener("click", cursor);
  $("code").addEventListener("keyup", cursor);
  let tabEscape = false;
  $("code").addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      tabEscape = true;
      return;
    }
    if (e.key === "Tab" && !tabEscape) {
      e.preventDefault();
      const el = $("code"), start = el.selectionStart, end = el.selectionEnd;
      el.setRangeText("    ", start, end, "end");
      onEdit();
    }
    tabEscape = false;
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !$("help-dialog").open) {
      e.preventDefault();
      execute(false);
    }
  });
  $("reset-button").onclick = () => {
    showDialog("重置本关代码", `<p>将恢复本关的初始代码，当前草稿会被替换。已完成的关卡进度保留。</p><div class="dialog-actions"><button type="button" class="cw-btn" id="confirm-reset">重置代码</button><button type="button" class="cw-btn cw-btn--ghost" id="cancel-reset">保留草稿</button></div>`);
    $("confirm-reset").onclick = () => {
      $("code").value = current.starter;
      onEdit();
      $("help-dialog").close();
      log("代码和处理器已恢复到本关初始状态。");
    };
    $("cancel-reset").onclick = () => $("help-dialog").close();
  };
  $("hint-button").onclick = showHint;
  $("manual-button").onclick = manual;
  $("close-dialog").onclick = () => $("help-dialog").close();
  $("help-dialog").addEventListener("close", () => {
    $("lab-scrim").hidden = true;
  });
  $("help-dialog").addEventListener("click", (e) => {
    if (e.target === $("help-dialog")) {
      const r = $("help-dialog").getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $("help-dialog").close();
    }
  });
  $("previous-button").onclick = () => navigate(current.id - 1);
  $("next-top-button").onclick = () => navigate(current.id + 1);
  $("next-button").onclick = () => navigate(current.id === 16 ? 1 : current.id + 1);
  $("clear-console").onclick = () => {
    $("console-output").innerHTML = "";
    log("终端已清空。");
  };
  function switchTab(memory) {
    $("register-tab").setAttribute("aria-selected", String(!memory));
    $("memory-tab").setAttribute("aria-selected", String(memory));
    $("register-tab").tabIndex = memory ? -1 : 0;
    $("memory-tab").tabIndex = memory ? 0 : -1;
    $("register-view").hidden = memory;
    $("memory-view").hidden = !memory;
  }
  $("register-tab").onclick = () => switchTab(false);
  $("memory-tab").onclick = () => switchTab(true);
  for (const id of ["register-tab", "memory-tab"]) $(id).addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const mem = e.key === "End" || e.key !== "Home" && id === "register-tab";
      switchTab(mem);
      $(mem ? "memory-tab" : "register-tab").focus();
    }
  });
  function memoryGo() {
    const val = $("memory-address").value.trim();
    if (!/^[0-9a-f]{1,4}$/i.test(val)) {
      notify("请输入 0000～FFFF 之间的十六进制地址。");
      return;
    }
    memoryAddress = parseInt(val, 16);
    $("memory-address").value = hex(memoryAddress);
    renderMemory();
  }
  $("memory-go").onclick = memoryGo;
  $("memory-address").addEventListener("keydown", (e) => {
    if (e.key === "Enter") memoryGo();
  });
  function fromHash() {
    const match = location.hash.match(/^#level-(\d+)$/);
    select(match ? Number(match[1]) : saved.last);
  }
  window.addEventListener("hashchange", fromHash);
  switchTab(false);
  fromHash();
})();
