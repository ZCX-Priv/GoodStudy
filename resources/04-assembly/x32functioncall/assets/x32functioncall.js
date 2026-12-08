/* x86（32 位）函数调用堆栈演示 · 步进状态机
   执行步骤、步序、地址计算与 reg-<寄存器> 的 id 约定沿用源页
   .cache/originals/x32functioncall.html；本文件只改显示层：
   语义 token 类、堆栈槽结构、进度条联动与槽位变更高亮。 */

const executionSteps = [
    {
        cLine: 5, asmLine: 0,
        description: "程序开始执行main函数",
        stackChanges: [],
        registerChanges: { eip: '0x08048400' }
    },
    {
        cLine: 5, asmLine: 1,
        description: "即将执行: push ebp - 将调用者的栈帧基址压入堆栈",
        stackChanges: [{ action: 'push', value: 'EBP (0x7fff0000)', address: '0x7fff1000' }],
        registerChanges: { esp: '0x7fff1000' }
    },
    {
        cLine: 5, asmLine: 2,
        description: "即将执行: mov ebp, esp - 建立新栈帧基址",
        stackChanges: [],
        registerChanges: { ebp: '0x7fff1000' }
    },
    {
        cLine: 5, asmLine: 3,
        description: "即将执行: sub esp, 16 - 为局部变量分配栈空间（16字节对齐）",
        stackChanges: [
            { action: 'alloc', value: '', address: '0x7fff0ffc' },
            { action: 'alloc', value: '', address: '0x7fff0ff8' },
            { action: 'alloc', value: '', address: '0x7fff0ff4' },
            { action: 'alloc', value: '', address: '0x7fff0ff0' }
        ],
        registerChanges: { esp: '0x7fff0ff0' }
    },
    {
        cLine: 6, asmLine: 4,
        description: "将常数10存储到[ebp-4]位置 (x变量)",
        stackChanges: [
            { action: 'store', value: 'x = 10', address: '0x7fff0ffc' }
        ],
        registerChanges: {}
    },
    {
        cLine: 7, asmLine: 5,
        description: "将常数20存储到[ebp-8]位置 (y变量)",
        stackChanges: [
            { action: 'store', value: 'y = 20', address: '0x7fff0ff8' }
        ],
        registerChanges: {}
    },
    {
        cLine: 8, asmLine: 6,
        description: "将y的值加载到EAX寄存器",
        stackChanges: [],
        registerChanges: { eax: '20' }
    },
    {
        cLine: 8, asmLine: 7,
        description: "将y作为第二个参数压入堆栈",
        stackChanges: [
            { action: 'push', value: '参数2: 20', address: '0x7fff0fec' }
        ],
        registerChanges: { esp: '0x7fff0fec' }
    },
    {
        cLine: 8, asmLine: 8,
        description: "将x的值加载到EAX寄存器",
        stackChanges: [],
        registerChanges: { eax: '10' }
    },
    {
        cLine: 8, asmLine: 9,
        description: "将x作为第一个参数压入堆栈",
        stackChanges: [
            { action: 'push', value: '参数1: 10', address: '0x7fff0fe8' }
        ],
        registerChanges: { esp: '0x7fff0fe8' }
    },
    {
        cLine: 8, asmLine: 10,
        description: "即将执行: call add - 调用add函数并压入返回地址",
        stackChanges: [
            { action: 'push', value: '返回地址: 0x08048421', address: '0x7fff0fe4' }
        ],
        registerChanges: { esp: '0x7fff0fe4', eip: '0x08048450' }
    },
    {
        cLine: 0, asmLine: 17,
        description: "进入add函数",
        stackChanges: [],
        registerChanges: {}
    },
    {
        cLine: 0, asmLine: 18,
        description: "保存main函数的栈帧基址",
        stackChanges: [
            { action: 'push', value: 'main的EBP', address: '0x7fff0fe0' }
        ],
        registerChanges: { esp: '0x7fff0fe0' }
    },
    {
        cLine: 0, asmLine: 19,
        description: "建立add函数的栈帧",
        stackChanges: [],
        registerChanges: { ebp: '0x7fff0fe0' }
    },
    {
        cLine: 0, asmLine: 20,
        description: "为add函数的局部变量分配空间",
        stackChanges: [
            { action: 'alloc', value: 'result变量空间', address: '0x7fff0fdc' }
        ],
        registerChanges: { esp: '0x7fff0fdc' }
    },
    {
        cLine: 1, asmLine: 21,
        description: "读取参数a的值到EAX",
        stackChanges: [],
        registerChanges: { eax: '10' }
    },
    {
        cLine: 1, asmLine: 22,
        description: "计算a + b，结果存入EAX",
        stackChanges: [],
        registerChanges: { eax: '30' }
    },
    {
        cLine: 1, asmLine: 23,
        description: "将结果存储到局部变量result",
        stackChanges: [
            { action: 'store', value: 'result = 30', address: '0x7fff0fdc' }
        ],
        registerChanges: {}
    },
    {
        cLine: 2, asmLine: 24,
        description: "将返回值加载到EAX寄存器",
        stackChanges: [],
        registerChanges: { eax: '30' }
    },
    {
        cLine: 2, asmLine: 25,
        description: "恢复调用者栈帧并释放局部变量",
        stackChanges: [
            { action: 'pop', value: 'result变量空间', address: '0x7fff0fdc' },
            { action: 'pop', value: 'main的EBP', address: '0x7fff0fe0' }
        ],
        registerChanges: { esp: '0x7fff0fe4', ebp: '0x7fff1000' }
    },
    {
        cLine: 2, asmLine: 26,
        description: "返回到main函数",
        stackChanges: [
            { action: 'pop', value: '返回地址: 0x08048421', address: '0x7fff0fe4' }
        ],
        registerChanges: { esp: '0x7fff0fe8', eip: '0x08048421' }
    },
    {
        cLine: 8, asmLine: 11,
        description: "清理函数参数（8字节）",
        stackChanges: [
            { action: 'pop', value: '参数1: 10', address: '0x7fff0fe8' },
            { action: 'pop', value: '参数2: 20', address: '0x7fff0fec' }
        ],
        registerChanges: { esp: '0x7fff0ff0' }
    },
    {
        cLine: 8, asmLine: 12,
        description: "将返回值存储到局部变量sum",
        stackChanges: [
            { action: 'store', value: 'sum = 30', address: '0x7fff0ff4' }
        ],
        registerChanges: {}
    },
    {
        cLine: 9, asmLine: 13,
        description: "设置main函数返回值为0",
        stackChanges: [],
        registerChanges: { eax: '0' }
    },
    {
        cLine: 9, asmLine: 14,
        description: "恢复调用者栈帧并释放局部变量",
        stackChanges: [
            { action: 'pop', value: '', address: '0x7fff0ff0' },
            { action: 'pop', value: '', address: '0x7fff0ff4' },
            { action: 'pop', value: '', address: '0x7fff0ff8' },
            { action: 'pop', value: '', address: '0x7fff0ffc' },
            { action: 'pop', value: 'EBP (0x7fff0000)', address: '0x7fff1000' }
        ],
        registerChanges: { esp: '0x7fff1004', ebp: '0x7fff0000' }
    },
    {
        cLine: 9, asmLine: 15,
        description: "程序执行完毕，返回操作系统",
        stackChanges: [],
        registerChanges: { eip: '操作系统' }
    }
];

let currentStep = -1;
let stackContent = [];
let lastStackValues = {};
let registers = {
    eax: '0x00000000',
    ebx: '0x00000000',
    ecx: '0x00000000',
    edx: '0x00000000',
    esp: '0x7fff1004',
    ebp: '0x7fff0000',
    esi: '0x00000000',
    edi: '0x00000000',
    eip: '0x08048400',
    eflags: '0x00000000'
};

function updateRegistersDisplay() {
    ['eax', 'ebx', 'ecx', 'edx'].forEach(reg => {
        const element = document.getElementById(`reg-${reg}`);
        if (element) {
            const valueSpan = element.querySelector('.register-value');
            if (valueSpan) {
                valueSpan.textContent = registers[reg];
            }
        }
    });

    ['esp', 'ebp', 'esi', 'edi', 'eip', 'eflags'].forEach(reg => {
        const element = document.getElementById(`reg-${reg}`);
        if (element) {
            const valueSpan = element.querySelector('.register-value');
            if (valueSpan) {
                valueSpan.textContent = registers[reg];
            }
        }
    });
}

function updateStackDisplay() {
    const stackContainer = document.getElementById('stack-content');
    if (!stackContainer) return;

    if (stackContent.length === 0) {
        stackContainer.innerHTML = '<div class="stack-empty">堆栈为空</div>';
        lastStackValues = {};
        return;
    }

    // 按地址排序（高地址在上，低地址在下）
    const sortedStack = [...stackContent].sort((a, b) => {
        const addrA = parseInt(a.address, 16);
        const addrB = parseInt(b.address, 16);
        return addrB - addrA;
    });

    stackContainer.innerHTML = sortedStack.map(item => {
        const isEmpty = !item.value || item.value === '';
        const isNew = !(item.address in lastStackValues);
        const isChanged = !isNew && lastStackValues[item.address] !== item.value;
        const classes = 'stack-slot'
            + (isEmpty ? ' stack-slot--empty' : '')
            + (isNew ? ' stack-slot--new' : '')
            + (isChanged ? ' stack-slot--changed' : '');
        return `<div class="${classes}" data-address="${item.address}">
            <span class="stack-slot__value">${isEmpty ? '(未使用)' : item.value}</span>
            <span class="stack-slot__addr">${item.address}</span>
        </div>`;
    }).join('');

    lastStackValues = {};
    stackContent.forEach(item => {
        lastStackValues[item.address] = item.value;
    });
}

function updateStepInfo() {
    const stepInfo = document.getElementById('step-info');
    if (!stepInfo) return;

    if (currentStep >= 0 && currentStep < executionSteps.length) {
        stepInfo.textContent = `步骤 ${currentStep + 1}/${executionSteps.length}: ${executionSteps[currentStep].description}`;
    } else if (currentStep === -1) {
        stepInfo.textContent = "点击下一步开始执行演示程序";
    } else {
        stepInfo.textContent = "程序执行完毕";
    }

    // 进度条联动：只读 currentStep，不参与状态计算
    const meterBar = document.getElementById('step-meter-bar');
    const meterValue = document.getElementById('step-meter-value');
    const done = currentStep < 0 ? 0 : currentStep + 1;
    if (meterValue) {
        meterValue.textContent = `${done} / ${executionSteps.length}`;
    }
    if (meterBar) {
        meterBar.style.setProperty('--v', `${Math.round(done / executionSteps.length * 100)}%`);
    }
}

function nextStep() {
    if (currentStep >= executionSteps.length - 1) return;

    // 先应用当前步骤的状态变化（如果不是第一次）
    if (currentStep >= 0) {
        const currentStepData = executionSteps[currentStep];

        // 更新堆栈
        currentStepData.stackChanges.forEach(change => {
            if (change.action === 'push') {
                stackContent.push({ value: change.value, address: change.address });
            } else if (change.action === 'pop') {
                // 根据地址移除特定元素
                const index = stackContent.findIndex(item => item.address === change.address);
                if (index !== -1) {
                    stackContent.splice(index, 1);
                }
            } else if (change.action === 'alloc') {
                stackContent.push({ value: change.value, address: change.address });
            } else if (change.action === 'store') {
                const existingIndex = stackContent.findIndex(item => item.address === change.address);
                if (existingIndex !== -1) {
                    stackContent[existingIndex].value = change.value;
                } else {
                    stackContent.push({ value: change.value, address: change.address });
                }
            }
        });

        // 更新寄存器
        Object.keys(currentStepData.registerChanges).forEach(reg => {
            if (registers[reg] !== currentStepData.registerChanges[reg]) {
                registers[reg] = currentStepData.registerChanges[reg];
            }
        });
    }

    currentStep++;
    const step = executionSteps[currentStep];

    // 清除之前的高亮
    document.querySelectorAll('.line.current').forEach(el => {
        el.classList.remove('current');
        el.classList.add('executed');
    });

    // 高亮当前行（即将执行的指令）
    const cLine = document.querySelector(`#c-code .line[data-line="${step.cLine}"]`);
    const asmLine = document.querySelector(`#asm-code .line[data-line="${step.asmLine}"]`);

    if (cLine && step.cLine !== -1) cLine.classList.add('current');
    if (asmLine) asmLine.classList.add('current');

    // 清除寄存器高亮，并高亮将要改变的寄存器
    document.querySelectorAll('.register-item.changed').forEach(el => {
        el.classList.remove('changed');
    });

    Object.keys(step.registerChanges).forEach(reg => {
        const regElement = document.getElementById(`reg-${reg}`);
        if (regElement) regElement.classList.add('changed');
    });

    updateRegistersDisplay();
    updateStackDisplay();
    updateStepInfo();

    // 更新按钮状态
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    if (prevBtn) prevBtn.disabled = currentStep <= 0;
    if (nextBtn) nextBtn.disabled = currentStep >= executionSteps.length - 1;
}

function previousStep() {
    if (currentStep <= 0) return;

    // 移除当前高亮
    document.querySelectorAll('.line.current').forEach(el => {
        el.classList.remove('current');
    });

    currentStep--;

    // 重置到初始状态然后重新执行到当前步骤
    resetToInitialState();
    for (let i = 0; i <= currentStep; i++) {
        executeStepSilently(i);
    }

    // 设置当前行高亮
    const step = executionSteps[currentStep];
    const cLine = document.querySelector(`#c-code .line[data-line="${step.cLine}"]`);
    const asmLine = document.querySelector(`#asm-code .line[data-line="${step.asmLine}"]`);

    if (cLine && step.cLine !== -1) cLine.classList.add('current');
    if (asmLine) asmLine.classList.add('current');

    updateRegistersDisplay();
    updateStackDisplay();
    updateStepInfo();

    // 更新按钮状态
    const prevBtn2 = document.getElementById('prev-btn');
    const nextBtn2 = document.getElementById('next-btn');
    if (prevBtn2) prevBtn2.disabled = currentStep <= 0;
    if (nextBtn2) nextBtn2.disabled = currentStep >= executionSteps.length - 1;
}

function executeStepSilently(stepIndex) {
    const step = executionSteps[stepIndex];

    // 更新堆栈
    step.stackChanges.forEach(change => {
        if (change.action === 'push') {
            stackContent.push({ value: change.value, address: change.address });
        } else if (change.action === 'pop') {
            // 根据地址移除特定元素
            const index = stackContent.findIndex(item => item.address === change.address);
            if (index !== -1) {
                stackContent.splice(index, 1);
            }
        } else if (change.action === 'alloc') {
            stackContent.push({ value: change.value, address: change.address });
        } else if (change.action === 'store') {
            const existingIndex = stackContent.findIndex(item => item.address === change.address);
            if (existingIndex !== -1) {
                stackContent[existingIndex].value = change.value;
            } else {
                stackContent.push({ value: change.value, address: change.address });
            }
        }
    });

    // 更新寄存器
    Object.keys(step.registerChanges).forEach(reg => {
        registers[reg] = step.registerChanges[reg];
    });
}

function resetToInitialState() {
    stackContent = [];
    registers = {
        eax: '0x00000000',
        ebx: '0x00000000',
        ecx: '0x00000000',
        edx: '0x00000000',
        esp: '0x7fff1004',
        ebp: '0x7fff0000',
        esi: '0x00000000',
        edi: '0x00000000',
        eip: '0x08048400',
        eflags: '0x00000000'
    };
}

function resetDemo() {
    currentStep = -1;
    resetToInitialState();

    // 清除所有高亮
    document.querySelectorAll('.line').forEach(el => {
        el.classList.remove('current', 'executed');
    });

    document.querySelectorAll('.register-item.changed').forEach(el => {
        el.classList.remove('changed');
    });

    updateRegistersDisplay();
    updateStackDisplay();
    updateStepInfo();

    // 重置按钮状态
    const prevBtn3 = document.getElementById('prev-btn');
    const nextBtn3 = document.getElementById('next-btn');
    if (prevBtn3) prevBtn3.disabled = true;
    if (nextBtn3) nextBtn3.disabled = false;
}

// 绑定按钮事件
function bindEvents() {
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const resetBtn = document.getElementById('reset-btn');

    if (nextBtn) {
        nextBtn.addEventListener('click', nextStep);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', previousStep);
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetDemo);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    bindEvents();
    resetDemo();
});

// 如果DOMContentLoaded已经触发过，立即执行
if (document.readyState === 'loading') {
    // 还在加载中，等待DOMContentLoaded事件
} else {
    // DOM已经加载完成
    bindEvents();
    resetDemo();
}
