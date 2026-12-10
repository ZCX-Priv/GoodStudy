/* ==========================================================================
   memory.js —— 内存操作（汇编语言）页面交互
   源页内联脚本整体搬入，行为保持不变；仅做了三处必要修复：
     1. 指针演示的 var-value 重命名为 ptr-var-value（原页 id 与 memory 章重复）
     2. 8 处 alert 弹窗改为页内提示，文案不变
     3. addVariable 的用户输入先转义再进 innerHTML
   导航与选项卡交给 courseware-kit，脚本用 IIFE 包裹避免全局污染。
   ========================================================================== */
(function () {
'use strict';

// 全局变量
        let memoryVariables = [];
        let currentMemoryAddress = 0x2000;
        let quizQuestions = [
            {
                question: "以下哪个是左值？",
                options: ["42", "x + y", "x", "func()"],
                correct: 2,
                explanation: "变量名'x'是左值，因为它有明确的内存地址，可以被赋值。"
            },
            {
                question: "指针变量存储的是什么？",
                options: ["变量的值", "变量的地址", "变量的大小", "变量的类型"],
                correct: 1,
                explanation: "指针变量存储的是另一个变量的内存地址，而不是变量的值。"
            },
            {
                question: "表达式 '&amp;num' 的值是什么？",
                options: ["num的值", "num的地址", "num的大小", "num的类型"],
                correct: 1,
                explanation: "'&amp;'是取地址运算符，所以'&amp;num'获取的是变量num的内存地址。"
            },
            {
                question: "以下哪个操作是非法的？",
                options: ["int *p = &amp;x;", "*p = 10;", "p = &amp;x;", "&amp;(x+y) = z;"],
                correct: 3,
                explanation: "不能对临时表达式(x+y)取地址，因为它没有固定的内存位置。"
            },
            {
                question: "如果 int *p = &amp;x; 那么 *p 表示什么？",
                options: ["p的地址", "p的值", "x的地址", "x的值"],
                correct: 3,
                explanation: "'*'是解引用运算符，所以'*p'获取指针p指向地址处的值，也就是x的值。"
            }
        ];
        let currentQuestionIndex = 0;
        let arrayDemo = [];
        let currentPointerIndex = 0;

        // 页内反馈：替代 alert 弹窗，文案与原来一致
        function setMessage(id, text) {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = text || '';
            el.hidden = !text;
        }

        // 用户输入进入 innerHTML 前先转义
        function escapeHtml(text) {
            return String(text)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        // 页面加载完成后初始化
        document.addEventListener('DOMContentLoaded', function() {
            initializeMemoryInteraction();
            initializeVariableCreator();
            initializeLValueRValueDemo();
            initializePointerDemo();
            initializePointerOperations();
            initializeArrayDemo();
            initializeQuiz();
            initializePointerExercise();
            initializeChallenges();
            initializeAssemblyInteraction();
            initializeAssemblyExercises();
        });

        // 页内导航与选项卡改由 courseware-kit 接管（KitSpy 观察 cw-chapter，data-kit-tabs 接管面板）

        // 内存交互功能
        function initializeMemoryInteraction() {
            const memoryValues = document.querySelectorAll('#interactive-memory .mem-val');
            
            memoryValues.forEach(value => {
                value.addEventListener('click', function() {
                    const address = this.getAttribute('data-address');
                    const val = this.getAttribute('data-value');
                    
                    document.getElementById('clicked-address').textContent = address;
                    document.getElementById('clicked-value').textContent = val;
                    document.getElementById('memory-info').hidden = false;
                    // 高亮效果（颜色走 .is-hit，JS 不写色值）
                    this.classList.add('is-hit');

                    setTimeout(() => {
                        this.classList.remove('is-hit');
                    }, 1000);
                });
            });
        }

        // 变量创建器功能
        function initializeVariableCreator() {
            const addBtn = document.getElementById('add-variable');
            const clearBtn = document.getElementById('clear-memory');
            
            if (addBtn) {
                addBtn.addEventListener('click', addVariable);
            }
            
            if (clearBtn) {
                clearBtn.addEventListener('click', clearMemory);
            }
            
            // 显示对齐内存按钮
            const showAlignedBtn = document.getElementById('show-aligned');
            if (showAlignedBtn) {
                showAlignedBtn.addEventListener('click', showAlignedMemory);
            }
            
            // 显示紧凑内存按钮
            const showPackedBtn = document.getElementById('show-packed');
            if (showPackedBtn) {
                showPackedBtn.addEventListener('click', showPackedMemory);
            }
        }

        function addVariable() {
            const type = document.getElementById('var-type').value;
            const name = document.getElementById('var-name').value;
            const value = document.getElementById('var-value').value;
            
            if (!name || !value) {
                setMessage('var-msg', '请输入变量名和变量值');
                return;
            }
            setMessage('var-msg', '');
            
            let size = 4; // 默认大小
            switch(type) {
                case 'char': size = 1; break;
                case 'int': size = 4; break;
                case 'float': size = 4; break;
                case 'double': size = 8; break;
            }
            
            const variable = {
                name: name,
                type: type,
                value: value,
                address: '0x' + currentMemoryAddress.toString(16).toUpperCase(),
                size: size
            };
            
            memoryVariables.push(variable);
            currentMemoryAddress += size;
            
            renderMemoryVisualization();
            
            // 清空输入
            document.getElementById('var-name').value = '';
            document.getElementById('var-value').value = '';
        }

        function clearMemory() {
            memoryVariables = [];
            currentMemoryAddress = 0x2000;
            renderMemoryVisualization();
        }

        function renderMemoryVisualization() {
            const container = document.getElementById('memory-visualization');
            container.innerHTML = '';
            
            if (memoryVariables.length === 0) {
                container.innerHTML = '<p>暂无变量，请添加变量以查看内存布局</p>';
                return;
            }
            
            const memoryBlock = document.createElement('div');
            memoryBlock.className = 'mem-block';
            memoryBlock.style.width = '100%';
            
            const title = document.createElement('h3');
            title.textContent = '内存布局';
            memoryBlock.appendChild(title);
            
            memoryVariables.forEach(variable => {
                const cell = document.createElement('div');
                cell.className = 'mem-cell';
                
                const address = document.createElement('div');
                address.className = 'mem-addr';
                address.textContent = variable.address;
                
                const value = document.createElement('div');
                value.className = 'mem-val';
                value.innerHTML = `<strong>${escapeHtml(variable.name)}</strong> (${escapeHtml(variable.type)})<br>${escapeHtml(variable.value)}`;
                
                cell.appendChild(address);
                cell.appendChild(value);
                memoryBlock.appendChild(cell);
            });
            
            container.appendChild(memoryBlock);
        }

        function showAlignedMemory() {
            const demoContainer = document.getElementById('alignment-demo');
            demoContainer.innerHTML = '';
            
            // 创建示例变量
            const variables = [
                { name: 'char c', type: 'char', value: "'A'", size: 1 },
                { name: 'int i', type: 'int', value: '42', size: 4 },
                { name: 'double d', type: 'double', value: '3.14', size: 8 },
                { name: 'char c2', type: 'char', value: "'B'", size: 1 }
            ];
            
            let address = 0x1000;
            
            const memoryBlock = document.createElement('div');
            memoryBlock.className = 'mem-block';
            memoryBlock.style.width = '100%';
            
            const title = document.createElement('h3');
            title.textContent = '内存对齐布局';
            memoryBlock.appendChild(title);
            
            variables.forEach(variable => {
                // 计算对齐地址
                if (variable.type === 'int' && address % 4 !== 0) {
                    address = (address + 4 - 1) & ~(4 - 1);
                } else if (variable.type === 'double' && address % 8 !== 0) {
                    address = (address + 8 - 1) & ~(8 - 1);
                }
                
                const cell = document.createElement('div');
                cell.className = 'mem-cell';
                
                const addrDiv = document.createElement('div');
                addrDiv.className = 'mem-addr';
                addrDiv.textContent = '0x' + address.toString(16).toUpperCase();
                
                const valueDiv = document.createElement('div');
                valueDiv.className = 'mem-val';
                valueDiv.innerHTML = `<strong>${variable.name}</strong> (${variable.size}字节)<br>${variable.value}`;
                
                cell.appendChild(addrDiv);
                cell.appendChild(valueDiv);
                memoryBlock.appendChild(cell);
                
                address += variable.size;
            });
            
            demoContainer.appendChild(memoryBlock);
            
            // 添加说明
            const explanation = document.createElement('div');
            explanation.className = 'cw-callout cw-callout--info';
            explanation.innerHTML = `
                <p>注意：为了提高访问效率，int类型变量从4字节对齐的地址开始，double类型变量从8字节对齐的地址开始。</p>
                <p>这就是为什么char c2虽然只有1字节，但它的地址不是紧接着前面的变量。</p>
            `;
            demoContainer.appendChild(explanation);
        }

        function showPackedMemory() {
            const demoContainer = document.getElementById('alignment-demo');
            demoContainer.innerHTML = '';
            
            // 创建示例变量
            const variables = [
                { name: 'char c', type: 'char', value: "'A'", size: 1 },
                { name: 'int i', type: 'int', value: '42', size: 4 },
                { name: 'double d', type: 'double', value: '3.14', size: 8 },
                { name: 'char c2', type: 'char', value: "'B'", size: 1 }
            ];
            
            let address = 0x1000;
            
            const memoryBlock = document.createElement('div');
            memoryBlock.className = 'mem-block';
            memoryBlock.style.width = '100%';
            
            const title = document.createElement('h3');
            title.textContent = '紧凑内存布局';
            memoryBlock.appendChild(title);
            
            variables.forEach(variable => {
                const cell = document.createElement('div');
                cell.className = 'mem-cell';
                
                const addrDiv = document.createElement('div');
                addrDiv.className = 'mem-addr';
                addrDiv.textContent = '0x' + address.toString(16).toUpperCase();
                
                const valueDiv = document.createElement('div');
                valueDiv.className = 'mem-val';
                valueDiv.innerHTML = `<strong>${variable.name}</strong> (${variable.size}字节)<br>${variable.value}`;
                
                cell.appendChild(addrDiv);
                cell.appendChild(valueDiv);
                memoryBlock.appendChild(cell);
                
                address += variable.size;
            });
            
            demoContainer.appendChild(memoryBlock);
            
            // 添加说明
            const explanation = document.createElement('div');
            explanation.className = 'cw-callout cw-callout--info';
            explanation.innerHTML = `
                <p>紧凑布局中，变量紧接着前一个变量存储，不考虑对齐要求。</p>
                <p>这种布局节省空间，但可能导致访问效率降低，因为处理器可能需要多次内存访问来读取未对齐的数据。</p>
            `;
            demoContainer.appendChild(explanation);
        }

        // 左值右值演示功能
        function initializeLValueRValueDemo() {
            const analyzeBtn = document.getElementById('analyze-expression');
            if (analyzeBtn) {
                analyzeBtn.addEventListener('click', analyzeExpression);
            }
            
            const executeBtn = document.getElementById('execute-assignment');
            if (executeBtn) {
                executeBtn.addEventListener('click', executeAssignment);
            }
            
            const resetBtn = document.getElementById('reset-values');
            if (resetBtn) {
                resetBtn.addEventListener('click', resetValues);
            }
        }

        function analyzeExpression() {
            const expression = document.getElementById('expression-input').value;
            if (!expression) {
                setMessage('expr-msg', '请输入表达式');
                return;
            }
            setMessage('expr-msg', '');
            
            // 简单的表达式分析（实际应用中需要更复杂的解析）
            const lvalues = [];
            const rvalues = [];
            
            // 提取变量名（简化版）
            const variablePattern = /\b[a-zA-Z_][a-zA-Z0-9_]*\b/g;
            const variables = expression.match(variablePattern) || [];
            
            // 检查赋值操作
            const assignmentMatch = expression.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=/);
            if (assignmentMatch) {
                lvalues.push(assignmentMatch[1]);
                
                // 右侧表达式中的变量作为右值
                const rightSide = expression.substring(expression.indexOf('=') + 1);
                const rightSideVars = rightSide.match(variablePattern) || [];
                rightSideVars.forEach(v => {
                    if (!lvalues.includes(v)) {
                        rvalues.push(v);
                    }
                });
                
                // 添加字面量
                const literalPattern = /\b\d+(\.\d+)?\b|'[^']*'|"[^"]*"/g;
                const literals = rightSide.match(literalPattern) || [];
                literals.forEach(l => rvalues.push(l));
            } else {
                // 没有赋值操作，所有变量都是右值
                variables.forEach(v => rvalues.push(v));
            }
            
            // 显示分析结果
            document.getElementById('expression-analysis').hidden = false;
            const lvalueList = document.getElementById('lvalue-list');
            lvalueList.innerHTML = '';
            lvalues.forEach(lvalue => {
                const li = document.createElement('li');
                li.textContent = lvalue;
                lvalueList.appendChild(li);
            });
            
            const rvalueList = document.getElementById('rvalue-list');
            rvalueList.innerHTML = '';
            rvalues.forEach(rvalue => {
                const li = document.createElement('li');
                li.textContent = rvalue;
                rvalueList.appendChild(li);
            });
        }

        function executeAssignment() {
            const a = 5;
            const b = 10;
            let c = 0;
            
            // 执行赋值 c = a + b
            c = a + b;
            
            // 更新显示
            document.getElementById('var-a').textContent = a;
            document.getElementById('var-b').textContent = b;
            document.getElementById('var-c').textContent = c;
            
            // 显示解释
            document.getElementById('assignment-explanation').hidden = false;
        }

        function resetValues() {
            document.getElementById('var-a').textContent = '5';
            document.getElementById('var-b').textContent = '10';
            document.getElementById('var-c').textContent = '0';
            document.getElementById('assignment-explanation').hidden = true;
        }

        // 指针演示功能
        function initializePointerDemo() {
            const changeValueBtn = document.getElementById('change-value');
            const changePointerBtn = document.getElementById('change-pointer');
            const resetBtn = document.getElementById('reset-pointer-demo');
            
            if (changeValueBtn) {
                changeValueBtn.addEventListener('click', changeVariableValue);
            }
            
            if (changePointerBtn) {
                changePointerBtn.addEventListener('click', changePointerTarget);
            }
            
            if (resetBtn) {
                resetBtn.addEventListener('click', resetPointerDemo);
            }
        }

        function changeVariableValue() {
            const newValue = Math.floor(Math.random() * 100);
            document.getElementById('ptr-var-value').textContent = newValue;
            
            const explanation = document.getElementById('pointer-explanation');
            const text = document.getElementById('pointer-explanation-text');
            explanation.hidden = false;
            text.textContent = `变量num的值已更改为${newValue}。注意，指针ptr仍然指向相同的地址，但现在解引用ptr(*ptr)会得到新的值${newValue}。`;
        }

        function changePointerTarget() {
            const newAddress = '0x' + (0x3000 + Math.floor(Math.random() * 0x1000)).toString(16).toUpperCase();
            document.getElementById('pointer-value').textContent = newAddress;
            
            const explanation = document.getElementById('pointer-explanation');
            const text = document.getElementById('pointer-explanation-text');
            explanation.hidden = false;
            text.textContent = `指针ptr现在指向新的地址${newAddress}。注意，变量num的地址和值都没有改变，只是ptr不再指向它。`;
        }

        function resetPointerDemo() {
            document.getElementById('var-address').textContent = '0x3000';
            document.getElementById('ptr-var-value').textContent = '42';
            document.getElementById('pointer-value').textContent = '0x3000';
            document.getElementById('pointer-explanation').hidden = true;
        }

        // 指针操作功能
        function initializePointerOperations() {
            const showAddressBtn = document.getElementById('show-address');
            const showPointerValueBtn = document.getElementById('show-pointer-value');
            const showDereferencedBtn = document.getElementById('show-dereferenced');
            const modifyBtn = document.getElementById('modify-through-pointer');
            
            if (showAddressBtn) {
                showAddressBtn.addEventListener('click', showAddress);
            }
            
            if (showPointerValueBtn) {
                showPointerValueBtn.addEventListener('click', showPointerValue);
            }
            
            if (showDereferencedBtn) {
                showDereferencedBtn.addEventListener('click', showDereferenced);
            }
            
            if (modifyBtn) {
                modifyBtn.addEventListener('click', modifyThroughPointer);
            }
        }

        function showAddress() {
            const output = document.getElementById('pointer-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">&amp;value = 0x4000</div><div class="term-line term-line--info">这是变量value的内存地址</div>';
        }

        function showPointerValue() {
            const output = document.getElementById('pointer-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">p = 0x4000</div><div class="term-line term-line--info">这是指针p存储的值，也就是value的地址</div>';
        }

        function showDereferenced() {
            const output = document.getElementById('pointer-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">*p = 100</div><div class="term-line term-line--info">这是指针p指向地址处的值，也就是value的值</div>';
        }

        function modifyThroughPointer() {
            const newValue = Math.floor(Math.random() * 200);
            document.getElementById('value-content').textContent = newValue;
            
            const output = document.getElementById('pointer-operation-result');
            output.hidden = false;
            output.innerHTML = `<div class="term-line term-line--ok">*p = ${newValue}</div><div class="term-line term-line--ok">通过指针修改了value的值，现在value = ${newValue}</div>`;
        }

        // 数组演示功能
        function initializeArrayDemo() {
            const initBtn = document.getElementById('init-array');
            const nextBtn = document.getElementById('move-pointer-next');
            const prevBtn = document.getElementById('move-pointer-prev');
            const resetBtn = document.getElementById('reset-array-demo');
            
            if (initBtn) {
                initBtn.addEventListener('click', initArray);
            }
            
            if (nextBtn) {
                nextBtn.addEventListener('click', movePointerNext);
            }
            
            if (prevBtn) {
                prevBtn.addEventListener('click', movePointerPrev);
            }
            
            if (resetBtn) {
                resetBtn.addEventListener('click', resetArrayDemo);
            }
        }

        function initArray() {
            arrayDemo = [10, 20, 30, 40, 50];
            currentPointerIndex = 0;
            renderArrayVisualization();
        }

        function renderArrayVisualization() {
            const container = document.getElementById('array-visualization');
            container.innerHTML = '';
            
            if (arrayDemo.length === 0) {
                container.innerHTML = '<p>请先初始化数组</p>';
                return;
            }
            
            const memoryBlock = document.createElement('div');
            memoryBlock.className = 'mem-block';
            memoryBlock.style.width = '100%';
            
            const title = document.createElement('h3');
            title.textContent = '数组与指针';
            memoryBlock.appendChild(title);
            
            arrayDemo.forEach((value, index) => {
                const cell = document.createElement('div');
                cell.className = 'mem-cell';
                
                // 计算地址
                const address = 0x6000 + (index * 4);
                const addressStr = '0x' + address.toString(16).toUpperCase();
                
                const addressDiv = document.createElement('div');
                addressDiv.className = 'mem-addr';
                addressDiv.textContent = addressStr;
                
                const valueDiv = document.createElement('div');
                valueDiv.className = 'mem-val';
                valueDiv.textContent = value;
                
                // 如果指针指向当前元素，高亮显示
                if (index === currentPointerIndex) {
                    valueDiv.className = 'mem-val is-ptr';
                    valueDiv.innerHTML += '<br><strong>← 指针p指向这里</strong>';
                }
                
                cell.appendChild(addressDiv);
                cell.appendChild(valueDiv);
                memoryBlock.appendChild(cell);
            });
            
            container.appendChild(memoryBlock);
            
            // 更新指针位置信息
            if (arrayDemo.length > 0) {
                document.getElementById('pointer-position').hidden = false;
                document.getElementById('current-index').textContent = currentPointerIndex;
                document.getElementById('current-value').textContent = arrayDemo[currentPointerIndex];
            }
        }

        function movePointerNext() {
            if (arrayDemo.length === 0) {
                setMessage('array-msg', '请先初始化数组');
                return;
            }
            
            if (currentPointerIndex < arrayDemo.length - 1) {
                currentPointerIndex++;
                setMessage('array-msg', '');
                renderArrayVisualization();
            } else {
                setMessage('array-msg', '指针已经指向数组末尾');
            }
        }

        function movePointerPrev() {
            if (arrayDemo.length === 0) {
                setMessage('array-msg', '请先初始化数组');
                return;
            }
            
            if (currentPointerIndex > 0) {
                currentPointerIndex--;
                setMessage('array-msg', '');
                renderArrayVisualization();
            } else {
                setMessage('array-msg', '指针已经指向数组开头');
            }
        }

        function resetArrayDemo() {
            arrayDemo = [];
            currentPointerIndex = 0;
            document.getElementById('array-visualization').innerHTML = '<p>请先初始化数组</p>';
            document.getElementById('pointer-position').hidden = true;
        }

        // 测验功能
        function initializeQuiz() {
            const submitBtn = document.getElementById('submit-answer');
            const nextBtn = document.getElementById('next-question');
            
            if (submitBtn) {
                submitBtn.addEventListener('click', submitAnswer);
            }
            
            if (nextBtn) {
                nextBtn.addEventListener('click', nextQuestion);
            }
            
            // 显示第一题
            showQuestion();
        }

        function showQuestion() {
            const question = quizQuestions[currentQuestionIndex];
            
            document.getElementById('quiz-question').innerHTML = `<p>${question.question}</p>`;
            
            const optionsContainer = document.getElementById('quiz-options');
            optionsContainer.innerHTML = '';
            
            question.options.forEach((option, index) => {
                const optionDiv = document.createElement('div');
                optionDiv.className = 'opt-row';
                
                const input = document.createElement('input');
                input.type = 'radio';
                input.name = 'quiz-answer';
                input.value = index;
                input.id = `option-${index}`;
                
                const label = document.createElement('label');
                label.htmlFor = `option-${index}`;
                label.textContent = option;
                
                optionDiv.appendChild(input);
                optionDiv.appendChild(label);
                optionsContainer.appendChild(optionDiv);
            });
            
            // 隐藏反馈
            document.getElementById('quiz-feedback').hidden = true;
        }

        function submitAnswer() {
            const selectedOption = document.querySelector('input[name="quiz-answer"]:checked');
            const feedback = document.getElementById('quiz-feedback');
            const feedbackText = document.getElementById('feedback-text');
            
            if (!selectedOption) {
                feedbackText.textContent = '请选择一个答案';
                feedback.className = 'cw-callout cw-callout--warn';
                feedback.hidden = false;
                return;
            }
            
            const question = quizQuestions[currentQuestionIndex];
            const selectedIndex = parseInt(selectedOption.value);
            const isCorrect = selectedIndex === question.correct;
            
            feedback.hidden = false;
            feedback.className = 'cw-callout ' + (isCorrect ? 'cw-callout--ok' : 'cw-callout--danger');
            
            if (isCorrect) {
                feedbackText.innerHTML = `<strong>正确！</strong> ${question.explanation}`;
            } else {
                feedbackText.innerHTML = `<strong>错误。</strong> ${question.explanation}`;
            }
        }
        function nextQuestion() {
            currentQuestionIndex = (currentQuestionIndex + 1) % quizQuestions.length;
            showQuestion();
        }

        // 指针练习功能
        function initializePointerExercise() {
            const executeBtn = document.getElementById('execute-pointer-operation');
            const resetBtn = document.getElementById('reset-exercise');
            
            if (executeBtn) {
                executeBtn.addEventListener('click', executePointerOperation);
            }
            
            if (resetBtn) {
                resetBtn.addEventListener('click', resetExercise);
            }
        }

        function executePointerOperation() {
            const operation = document.getElementById('pointer-operation').value;
            
            if (!operation) {
                setMessage('exercise-msg', '请输入指针操作');
                return;
            }
            setMessage('exercise-msg', '');
            
            // 模拟执行指针操作（简化版）
            let a = 5, b = 10;
            let p1 = 'address_of_a';  // 模拟指针，存储地址
            let p2 = 'address_of_b';  // 模拟指针，存储地址
            
            // 这里应该解析并执行操作，但为了简化，我们只显示一些示例结果
            const output = document.getElementById('exercise-feedback');
            output.hidden = false;
            // 更新显示
            document.getElementById('ex-a').textContent = a;
            document.getElementById('ex-b').textContent = b;
            document.getElementById('ex-p1').textContent = '&amp;a';
            document.getElementById('ex-p2').textContent = '&amp;b';
            
            // 根据操作显示结果
            if (operation.includes('*p1 = *p2')) {
                a = b;
                document.getElementById('ex-a').textContent = a;
                output.innerHTML = '<div class="term-line term-line--ok">执行 *p1 = *p2</div><div class="term-line term-line--ok">通过指针p1将a的值修改为b的值</div><div class="term-line term-line--info">现在 a = 10, b = 10</div>';
            } else if (operation.includes('p1 = p2')) {
                p1 = p2;
                document.getElementById('ex-p1').textContent = '&amp;b';
                output.innerHTML = '<div class="term-line term-line--ok">执行 p1 = p2</div><div class="term-line term-line--ok">指针p1现在指向与p2相同的地址</div><div class="term-line term-line--info">现在 p1 和 p2 都指向变量 b</div>';
            } else if (operation.includes('p1 = &amp;b')) {
                p1 = 'address_of_b';
                document.getElementById('ex-p1').textContent = '&amp;b';
                output.innerHTML = '<div class="term-line term-line--ok">执行 p1 = &amp;b</div><div class="term-line term-line--ok">指针p1现在指向变量b的地址</div><div class="term-line term-line--info">现在 p1 指向变量 b</div>';
            } else {
                output.innerHTML = '<div class="term-line term-line--danger">无法识别的操作</div><div class="term-line term-line--info">请尝试: *p1 = *p2, p1 = p2, 或 p1 = &amp;b</div>';
            }
        }

        function resetExercise() {
            document.getElementById('ex-a').textContent = '5';
            document.getElementById('ex-b').textContent = '10';
            document.getElementById('ex-p1').textContent = '&amp;a';
            document.getElementById('ex-p2').textContent = '&amp;b';
            document.getElementById('pointer-operation').value = '';
            document.getElementById('exercise-feedback').hidden = true;
        }

        // 编程挑战功能
        function initializeChallenges() {
            const runChallenge1Btn = document.getElementById('run-challenge1');
            const showSolution1Btn = document.getElementById('show-solution1');
            const runChallenge2Btn = document.getElementById('run-challenge2');
            const showSolution2Btn = document.getElementById('show-solution2');
            
            if (runChallenge1Btn) {
                runChallenge1Btn.addEventListener('click', runChallenge1);
            }
            
            if (showSolution1Btn) {
                showSolution1Btn.addEventListener('click', showSolution1);
            }
            
            if (runChallenge2Btn) {
                runChallenge2Btn.addEventListener('click', runChallenge2);
            }
            
            if (showSolution2Btn) {
                showSolution2Btn.addEventListener('click', showSolution2);
            }
        }

        function runChallenge1() {
            const output = document.getElementById('challenge1-result');
            output.hidden = false;
            // 模拟测试
            output.innerHTML = '<div class="term-line term-line--info">运行测试用例...</div>';
            
            setTimeout(() => {
                output.innerHTML += '<div class="term-line term-line--ok">测试1: swap(5, 10) → 10, 5 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试2: swap(-1, 100) → 100, -1 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试3: swap(0, 0) → 0, 0 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">所有测试通过！</div>';
            }, 1000);
        }

        function showSolution1() {
            const output = document.getElementById('challenge1-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">解答:</div>';
            output.innerHTML += '<div class="term-line"><pre>void swap(int* a, int* b) {\n    int temp = *a;\n    *a = *b;\n    *b = temp;\n}</pre></div>';
            output.innerHTML += '<div class="term-line term-line--info">使用临时变量temp存储*a的值，然后将*b赋给*a，最后将temp赋给*b。</div>';
        }

        function runChallenge2() {
            const output = document.getElementById('challenge2-result');
            output.hidden = false;
            // 模拟测试
            output.innerHTML = '<div class="term-line term-line--info">运行测试用例...</div>';
            
            setTimeout(() => {
                output.innerHTML += '<div class="term-line term-line--ok">测试1: reverseArray([1,2,3,4,5]) → [5,4,3,2,1] ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试2: reverseArray([10,20,30]) → [30,20,10] ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试3: reverseArray([7]) → [7] ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">所有测试通过！</div>';
            }, 1000);
        }

        function showSolution2() {
            const output = document.getElementById('challenge2-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">解答:</div>';
            output.innerHTML += '<div class="term-line"><pre>void reverseArray(int* arr, int size) {\n    int* start = arr;\n    int* end = arr + size - 1;\n    \n    while (start < end) {\n        int temp = *start;\n        *start = *end;\n        *end = temp;\n        \n        start++;\n        end--;\n    }\n}</pre></div>';
            output.innerHTML += '<div class="term-line term-line--info">使用两个指针，一个指向数组开头，一个指向数组末尾，交换它们指向的值，然后向中间移动。</div>';
        }

        // 汇编与内存交互功能
        function initializeAssemblyInteraction() {
            // C与汇编对比功能
            const showAssemblyBtn = document.getElementById('show-assembly');
            if (showAssemblyBtn) {
                showAssemblyBtn.addEventListener('click', showAssemblyComparison);
            }
            
            // 寄存器操作功能
            const loadIntoEaxBtn = document.getElementById('load-into-eax');
            const storeFromEaxBtn = document.getElementById('store-from-eax');
            const copyRegisterBtn = document.getElementById('copy-register');
            const resetRegistersBtn = document.getElementById('reset-registers');
            
            if (loadIntoEaxBtn) {
                loadIntoEaxBtn.addEventListener('click', loadIntoEax);
            }
            
            if (storeFromEaxBtn) {
                storeFromEaxBtn.addEventListener('click', storeFromEax);
            }
            
            if (copyRegisterBtn) {
                copyRegisterBtn.addEventListener('click', copyRegister);
            }
            
            if (resetRegistersBtn) {
                resetRegistersBtn.addEventListener('click', resetRegisters);
            }
            
            // 寻址方式演示功能
            const executeAddressingBtn = document.getElementById('execute-addressing');
            if (executeAddressingBtn) {
                executeAddressingBtn.addEventListener('click', executeAddressingMode);
            }
            
            // 栈操作功能
            const stackPushBtn = document.getElementById('stack-push');
            const stackPopBtn = document.getElementById('stack-pop');
            const stackSubBtn = document.getElementById('stack-sub');
            const stackAddBtn = document.getElementById('stack-add');
            const resetStackBtn = document.getElementById('reset-stack');
            
            if (stackPushBtn) {
                stackPushBtn.addEventListener('click', stackPush);
            }
            
            if (stackPopBtn) {
                stackPopBtn.addEventListener('click', stackPop);
            }
            
            if (stackSubBtn) {
                stackSubBtn.addEventListener('click', stackSub);
            }
            
            if (stackAddBtn) {
                stackAddBtn.addEventListener('click', stackAdd);
            }
            
            if (resetStackBtn) {
                resetStackBtn.addEventListener('click', resetStack);
            }
            
            // 初始化栈可视化
            initializeStackVisualization();
        }

        // C与汇编对比功能
        function showAssemblyComparison() {
            const operation = document.getElementById('c-operation').value;
            const comparisonDiv = document.getElementById('assembly-comparison');
            const cCodeDiv = document.getElementById('c-code');
            const assemblyCodeDiv = document.getElementById('assembly-code');
            const explanationDiv = document.getElementById('assembly-explanation');
            
            let cCode = '';
            let assemblyCode = '';
            let explanation = '';
            
            switch(operation) {
                case 'assignment':
                    cCode = `<span class="code-keyword">int</span> x = <span class="code-number">10</span>;`;
                    assemblyCode = `<span class="code-keyword">mov</span> dword ptr [ebp-<span class="code-number">4</span>], <span class="code-number">0Ah</span>    <span class="code-comment">; 将立即数10存入变量x的内存位置</span>`;
                    explanation = '在C语言中，简单的赋值操作在汇编中通常使用MOV指令完成。变量x存储在栈上的EBP-4位置，立即数10（十六进制为0A）被直接存入该内存位置。';
                    break;
                    
                case 'address':
                    cCode = `<span class="code-keyword">int</span>* p = &amp;x;`;
                    assemblyCode = `<span class="code-keyword">lea</span> eax, [ebp-<span class="code-number">4</span>]                 <span class="code-comment">; 加载x的有效地址到EAX</span>
<span class="code-keyword">mov</span> dword ptr [ebp-<span class="code-number">8</span>], eax        <span class="code-comment">; 将EAX中的地址存入指针p</span>`;
                    explanation = '在C语言中，取地址操作&amp;x在汇编中使用LEA（Load Effective Address）指令实现。LEA计算操作数的有效地址并将其加载到寄存器中，然后MOV指令将这个地址存储到指针变量p中。';
                    break;
                    
                case 'dereference':
                    cCode = `*p = <span class="code-number">20</span>;`;
                    assemblyCode = `<span class="code-keyword">mov</span> eax, [ebp-<span class="code-number">8</span>]                <span class="code-comment">; 加载指针p的值（地址）到EAX</span>
<span class="code-keyword">mov</span> dword ptr [eax], <span class="code-number">14h</span>           <span class="code-comment">; 将20（十六进制为14）存入EAX指向的地址</span>`;
                    explanation = '在C语言中，指针解引用*p在汇编中需要两步：首先使用MOV指令将指针p的值（即它指向的地址）加载到寄存器EAX中，然后使用MOV指令将值20存入EAX指向的内存位置。';
                    break;
                    
                case 'pointer-arithmetic':
                    cCode = `p++;`;
                    assemblyCode = `<span class="code-keyword">mov</span> eax, [ebp-<span class="code-number">8</span>]                <span class="code-comment">; 加载指针p的值到EAX</span>
<span class="code-keyword">add</span> eax, <span class="code-number">4</span>                        <span class="code-comment">; 将EAX增加4（int类型的大小）</span>
<span class="code-keyword">mov</span> [ebp-<span class="code-number">8</span>], eax                   <span class="code-comment">; 将新地址存回指针p</span>`;
                    explanation = '在C语言中，指针算术p++使指针指向下一个元素。在汇编中，这需要加载指针的值，增加它所指向类型的大小（对于int是4字节），然后将新地址存回指针变量。';
                    break;
                    
                case 'array-access':
                    cCode = `<span class="code-keyword">int</span> x = arr[<span class="code-number">2</span>];`;
                    assemblyCode = `<span class="code-keyword">mov</span> eax, [ebp-<span class="code-number">0Ch</span>]               <span class="code-comment">; 加载数组arr的基地址到EAX</span>
<span class="code-keyword">mov</span> edx, [eax + <span class="code-number">8</span>]               <span class="code-comment">; 访问arr[2]（基地址+2*4字节）</span>
<span class="code-keyword">mov</span> [ebp-<span class="code-number">4</span>], edx                  <span class="code-comment">; 将值存入变量x</span>`;
                    explanation = '在C语言中，数组访问arr[2]在汇编中通过基址加偏移的方式实现。首先加载数组的基地址，然后使用变址寻址访问第2个元素（基地址+2*4字节，因为每个int占4字节）。';
                    break;
                    
                case 'function-call':
                    cCode = `<span class="code-keyword">int</span> result = add(<span class="code-number">5</span>, <span class="code-number">3</span>);`;
                    assemblyCode = `<span class="code-keyword">push</span> <span class="code-number">3</span>                         <span class="code-comment">; 压入第二个参数b</span>
<span class="code-keyword">push</span> <span class="code-number">5</span>                         <span class="code-comment">; 压入第一个参数a</span>
<span class="code-keyword">call</span> add                        <span class="code-comment">; 调用add函数</span>
<span class="code-keyword">add</span> esp, <span class="code-number">8</span>                   <span class="code-comment">; 清理栈(移除参数)</span>
<span class="code-keyword">mov</span> dword ptr [ebp-<span class="code-number">4</span>], eax      <span class="code-comment">; result = eax(函数返回值)</span>

<span class="code-comment">; add函数实现</span>
add:
<span class="code-keyword">push</span> ebp                        <span class="code-comment">; 保存旧的基址指针</span>
<span class="code-keyword">mov</span> ebp, esp                    <span class="code-comment">; 设置新的基址指针</span>
<span class="code-keyword">mov</span> eax, [ebp+<span class="code-number">8</span>]               <span class="code-comment">; 加载参数a (EBP+8)</span>
<span class="code-keyword">add</span> eax, [ebp+<span class="code-number">12</span>]              <span class="code-comment">; 加上参数b (EBP+12)</span>
<span class="code-keyword">pop</span> ebp                         <span class="code-comment">; 恢复旧的基址指针</span>
<span class="code-keyword">ret</span>                             <span class="code-comment">; 返回，结果在EAX中</span>`;
                    explanation = '在C语言中，函数调用在汇编中涉及多个步骤：1) 使用PUSH指令将参数从右到左压入栈中；2) 使用CALL指令调用函数，CALL会自动将返回地址压入栈；3) 函数内部设置新的栈帧，通过EBP+偏移量访问参数；4) 函数返回值通过EAX寄存器传递；5) 调用者使用ADD ESP清理栈上的参数。';
                    break;
            }
            
            cCodeDiv.innerHTML = cCode;
            assemblyCodeDiv.innerHTML = assemblyCode;
            explanationDiv.textContent = explanation;
            
            comparisonDiv.hidden = false;
        }

        // 寄存器操作功能
        function loadIntoEax() {
            // 模拟加载内存值到EAX
            const memValue = document.getElementById('mem-local1').textContent;
            document.getElementById('reg-eax').textContent = memValue;
            
            const output = document.getElementById('register-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: mov eax, [0x0012FF7C]</div>';
            output.innerHTML += '<div class="term-line term-line--info">将内存地址0x0012FF7C处的值加载到EAX寄存器</div>';
            output.innerHTML += `<div class="term-line term-line--info">EAX现在包含值: ${memValue}</div>`;
        }

        function storeFromEax() {
            // 模拟将EAX值存入内存
            const eaxValue = document.getElementById('reg-eax').textContent;
            document.getElementById('mem-local3').textContent = eaxValue;
            
            const output = document.getElementById('register-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: mov [0x0012FF74], eax</div>';
            output.innerHTML += '<div class="term-line term-line--info">将EAX寄存器的值存入内存地址0x0012FF74</div>';
            output.innerHTML += `<div class="term-line term-line--info">内存地址0x0012FF74现在包含值: ${eaxValue}</div>`;
        }

        function copyRegister() {
            // 模拟复制寄存器值
            const eaxValue = document.getElementById('reg-eax').textContent;
            document.getElementById('reg-ebx').textContent = eaxValue;
            
            const output = document.getElementById('register-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: mov ebx, eax</div>';
            output.innerHTML += '<div class="term-line term-line--info">将EAX寄存器的值复制到EBX寄存器</div>';
            output.innerHTML += `<div class="term-line term-line--info">EBX现在包含值: ${eaxValue}</div>`;
        }

        function resetRegisters() {
            // 重置所有寄存器
            document.getElementById('reg-eax').textContent = '0x00000000';
            document.getElementById('reg-ebx').textContent = '0x00000000';
            document.getElementById('reg-ecx').textContent = '0x00000000';
            document.getElementById('reg-edx').textContent = '0x00000000';
            document.getElementById('reg-esp').textContent = '0x0012FF00';
            document.getElementById('reg-ebp').textContent = '0x0012FF80';
            
            // 重置内存
            document.getElementById('mem-ebp-content').textContent = '0x0012FFA0';
            document.getElementById('mem-local1').textContent = '0x0000000A';
            document.getElementById('mem-local2').textContent = '0x00000014';
            document.getElementById('mem-local3').textContent = '0x00000000';
            
            const output = document.getElementById('register-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">所有寄存器和内存已重置为初始值</div>';
        }

        // 寻址方式演示功能
        function executeAddressingMode() {
            const mode = document.getElementById('addressing-mode').value;
            const resultDiv = document.getElementById('addressing-result');
            const beforeStateDiv = document.getElementById('before-state');
            const afterStateDiv = document.getElementById('after-state');
            const instructionDiv = document.getElementById('executed-instruction');
            const explanationDiv = document.getElementById('addressing-explanation');
            
            // 设置初始状态
            const registers = {
                eax: '0x00000010',
                ebx: '0x00100000',
                ecx: '0x00000004'
            };
            
            const memory = {
                '0x00100000': '0x12345678',
                '0x00100004': '0xABCDEF00'
            };
            
            // 显示操作前状态
            let beforeState = '<div class="mem-cell"><div class="mem-addr">EAX</div><div class="mem-val">' + registers.eax + '</div></div>';
            beforeState += '<div class="mem-cell"><div class="mem-addr">EBX</div><div class="mem-val">' + registers.ebx + '</div></div>';
            beforeState += '<div class="mem-cell"><div class="mem-addr">ECX</div><div class="mem-val">' + registers.ecx + '</div></div>';
            beforeState += '<div class="mem-cell"><div class="mem-addr">[0x00100000]</div><div class="mem-val">' + memory['0x00100000'] + '</div></div>';
            beforeStateDiv.innerHTML = beforeState;
            
            let instruction = '';
            let explanation = '';
            let afterState = '';
            
            switch(mode) {
                case 'immediate':
                    instruction = '<span class="code-keyword">mov</span> eax, <span class="code-number">2Ah</span>    <span class="code-comment">; 将立即数42加载到EAX寄存器</span>';
                    explanation = '立即寻址：操作数直接包含在指令中。值42（十六进制为2A）被直接加载到EAX寄存器。';
                    registers.eax = '0x0000002A';
                    break;
                    
                case 'register':
                    instruction = '<span class="code-keyword">mov</span> eax, ebx       <span class="code-comment">; 将EBX寄存器的值复制到EAX寄存器</span>';
                    explanation = '寄存器寻址：操作数位于寄存器中。EBX的值被复制到EAX寄存器。';
                    registers.eax = registers.ebx;
                    break;
                    
                case 'direct':
                    instruction = '<span class="code-keyword">mov</span> eax, [<span class="code-number">1000h</span>]    <span class="code-comment">; 将内存地址0x1000处的值加载到EAX寄存器</span>';
                    explanation = '直接寻址：操作数位于内存中，指令中直接包含内存地址。内存地址0x1000处的值被加载到EAX寄存器。';
                    registers.eax = memory['0x00100000'];
                    break;
                    
                case 'indirect':
                    instruction = '<span class="code-keyword">mov</span> eax, [ebx]      <span class="code-comment">; 将EBX寄存器指向的内存地址处的值加载到EAX寄存器</span>';
                    explanation = '间接寻址：操作数的地址存储在寄存器中。EBX寄存器包含地址0x00100000，该地址处的值被加载到EAX寄存器。';
                    registers.eax = memory['0x00100000'];
                    break;
                    
                case 'indexed':
                    instruction = '<span class="code-keyword">mov</span> eax, [ebx + <span class="code-number">4</span>]  <span class="code-comment">; 将EBX+4地址处的值加载到EAX寄存器</span>';
                    explanation = '变址寻址：操作数的地址由基址寄存器和偏移量相加得到。EBX包含地址0x00100000，加上偏移量4得到地址0x00100004，该地址处的值被加载到EAX寄存器。';
                    registers.eax = memory['0x00100004'];
                    break;
            }
            
            // 显示操作后状态
            afterState = '<div class="mem-cell"><div class="mem-addr">EAX</div><div class="mem-val">' + registers.eax + '</div></div>';
            afterState += '<div class="mem-cell"><div class="mem-addr">EBX</div><div class="mem-val">' + registers.ebx + '</div></div>';
            afterState += '<div class="mem-cell"><div class="mem-addr">ECX</div><div class="mem-val">' + registers.ecx + '</div></div>';
            afterState += '<div class="mem-cell"><div class="mem-addr">[0x00100000]</div><div class="mem-val">' + memory['0x00100000'] + '</div></div>';
            afterStateDiv.innerHTML = afterState;
            
            instructionDiv.innerHTML = instruction;
            explanationDiv.textContent = explanation;
            
            resultDiv.hidden = false;
        }

        // 栈操作功能
        let stackMemory = [];
        let stackESP = 0x0012FF00;
        let stackEBP = 0x0012FF80;
        
        function initializeStackVisualization() {
            // 初始化栈
            stackMemory = [];
            stackESP = 0x0012FF00;
            stackEBP = 0x0012FF80;
            
            // 添加一些初始值
            stackMemory.push({ address: 0x0012FFFC, value: '0x00000000', description: '栈顶' });
            stackMemory.push({ address: 0x0012FFF8, value: '0x12345678', description: '数据1' });
            stackMemory.push({ address: 0x0012FFF4, value: '0x87654321', description: '数据2' });
            
            updateStackVisualization();
        }
        
        function updateStackVisualization() {
            const container = document.getElementById('stack-visualization');
            container.innerHTML = '';
            
            // 更新寄存器显示
            document.getElementById('stack-esp').textContent = '0x' + stackESP.toString(16).toUpperCase();
            document.getElementById('stack-ebp').textContent = '0x' + stackEBP.toString(16).toUpperCase();
            
            // 创建栈可视化
            const memoryBlock = document.createElement('div');
            memoryBlock.className = 'mem-block';
            memoryBlock.style.width = '100%';
            
            const title = document.createElement('h3');
            title.textContent = '栈内存 (高地址 → 低地址)';
            memoryBlock.appendChild(title);
            
            // 按地址从高到低排序
            stackMemory.sort((a, b) => b.address - a.address);
            
            stackMemory.forEach(item => {
                const cell = document.createElement('div');
                cell.className = 'mem-cell';
                
                // 如果是ESP指向的位置，高亮显示
                if (item.address === stackESP) {
                    cell.className = 'mem-cell is-esp';
                }
                
                const addressDiv = document.createElement('div');
                addressDiv.className = 'mem-addr';
                addressDiv.textContent = '0x' + item.address.toString(16).toUpperCase();
                
                const valueDiv = document.createElement('div');
                valueDiv.className = 'mem-val';
                valueDiv.textContent = item.value;
                
                if (item.address === stackESP) {
                    valueDiv.innerHTML += '<br><strong>← ESP</strong>';
                }
                
                cell.appendChild(addressDiv);
                cell.appendChild(valueDiv);
                memoryBlock.appendChild(cell);
            });
            
            container.appendChild(memoryBlock);
        }
        
        function stackPush() {
            // 模拟压栈操作
            const newValue = '0x' + Math.floor(Math.random() * 0xFFFFFFFF).toString(16).toUpperCase().padStart(8, '0');
            const newAddress = stackESP - 4;
            
            stackMemory.push({ 
                address: newAddress, 
                value: newValue, 
                description: '压入的数据' 
            });
            
            stackESP = newAddress;
            
            updateStackVisualization();
            
            const output = document.getElementById('stack-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: push 0x' + newValue + '</div>';
            output.innerHTML += '<div class="term-line term-line--info">将值0x' + newValue + '压入栈顶</div>';
            output.innerHTML += '<div class="term-line term-line--info">ESP从0x' + (stackESP + 4).toString(16).toUpperCase() + '减少到0x' + stackESP.toString(16).toUpperCase() + '</div>';
        }
        
        function stackPop() {
            if (stackMemory.length === 0) {
                const output = document.getElementById('stack-operation-result');
                output.hidden = false;
                output.innerHTML = '<div class="term-line term-line--danger">栈为空，无法执行POP操作</div>';
                return;
            }
            
            // 找到ESP指向的元素
            const poppedItem = stackMemory.find(item => item.address === stackESP);
            
            if (!poppedItem) {
                const output = document.getElementById('stack-operation-result');
                output.hidden = false;
                output.innerHTML = '<div class="term-line term-line--danger">ESP指向的位置没有数据</div>';
                return;
            }
            
            const poppedValue = poppedItem.value;
            
            // 从栈中移除该项
            stackMemory = stackMemory.filter(item => item.address !== stackESP);
            
            // 更新ESP
            stackESP += 4;
            
            updateStackVisualization();
            
            const output = document.getElementById('stack-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: pop eax</div>';
            output.innerHTML += '<div class="term-line term-line--info">从栈顶弹出值: ' + poppedValue + '</div>';
            output.innerHTML += '<div class="term-line term-line--info">ESP从0x' + (stackESP - 4).toString(16).toUpperCase() + '增加到0x' + stackESP.toString(16).toUpperCase() + '</div>';
            output.innerHTML += '<div class="term-line term-line--info">弹出的值现在在EAX寄存器中</div>';
        }
        
        function stackSub() {
            // 模拟SUB ESP, 4操作
            const newESP = stackESP - 4;
            
            stackESP = newESP;
            
            // 添加一个未初始化的内存位置
            stackMemory.push({ 
                address: newESP, 
                value: '????????', 
                description: '未初始化' 
            });
            
            updateStackVisualization();
            
            const output = document.getElementById('stack-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: sub esp, 4</div>';
            output.innerHTML += '<div class="term-line term-line--info">在栈上分配4字节空间</div>';
            output.innerHTML += '<div class="term-line term-line--info">ESP从0x' + (stackESP + 4).toString(16).toUpperCase() + '减少到0x' + stackESP.toString(16).toUpperCase() + '</div>';
        }
        
        function stackAdd() {
            // 模拟ADD ESP, 4操作
            if (stackESP >= 0x00130000) {
                const output = document.getElementById('stack-operation-result');
                output.hidden = false;
                output.innerHTML = '<div class="term-line term-line--danger">ESP已达到栈底，无法执行ADD ESP, 4</div>';
                return;
            }
            
            // 找到ESP指向的元素
            const itemToRemove = stackMemory.find(item => item.address === stackESP);
            
            if (itemToRemove) {
                // 从栈中移除该项
                stackMemory = stackMemory.filter(item => item.address !== stackESP);
            }
            
            // 更新ESP
            stackESP += 4;
            
            updateStackVisualization();
            
            const output = document.getElementById('stack-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--ok">执行: add esp, 4</div>';
            output.innerHTML += '<div class="term-line term-line--info">释放栈上4字节空间</div>';
            output.innerHTML += '<div class="term-line term-line--info">ESP从0x' + (stackESP - 4).toString(16).toUpperCase() + '增加到0x' + stackESP.toString(16).toUpperCase() + '</div>';
        }
        
        function resetStack() {
            initializeStackVisualization();
            
            const output = document.getElementById('stack-operation-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">栈已重置为初始状态</div>';
        }

        // 汇编练习功能
        let currentAssemblyQuestion = 0;
        let currentAddressingQuestion = 0;
        const assemblyQuestions = [
            {
                question: "在x86汇编中，哪个寄存器通常用作累加器？",
                options: ["EBX", "EAX", "ECX", "EDX"],
                correct: 1,
                explanation: "EAX寄存器通常用作累加器，许多算术运算默认使用EAX作为目标寄存器。"
            },
            {
                question: "在x86汇编中，哪个指令用于将数据从内存加载到寄存器？",
                options: ["STORE", "LOAD", "MOV", "PUSH"],
                correct: 2,
                explanation: "MOV指令用于在寄存器和内存之间传输数据，包括从内存加载到寄存器。"
            },
            {
                question: "在x86汇编中，哪个指令用于调用子程序？",
                options: ["JMP", "CALL", "RET", "INT"],
                correct: 1,
                explanation: "CALL指令用于调用子程序，它会将返回地址压入栈并跳转到目标地址。"
            },
            {
                question: "在x86汇编中，哪个寄存器通常用作栈指针？",
                options: ["EBP", "ESP", "EIP", "ESI"],
                correct: 1,
                explanation: "ESP（Extended Stack Pointer）寄存器用作栈指针，指向栈顶位置。"
            },
            {
                question: "在x86汇编中，哪个指令用于从栈中弹出数据？",
                options: ["POP", "PUSH", "MOV", "LEA"],
                correct: 0,
                explanation: "POP指令用于从栈中弹出数据到寄存器，同时增加ESP寄存器的值。"
            }
        ];

        const addressingQuestions = [
            {
                question: "指令 'mov eax, [ebx+4]' 使用了哪种寻址方式？",
                options: ["立即寻址", "直接寻址", "变址寻址", "寄存器寻址"],
                correct: 2,
                explanation: "变址寻址（Indexed Addressing）使用基址寄存器（EBX）加上偏移量（4）来计算有效地址。"
            },
            {
                question: "指令 'mov eax, 10' 使用了哪种寻址方式？",
                options: ["立即寻址", "直接寻址", "变址寻址", "寄存器寻址"],
                correct: 0,
                explanation: "立即寻址（Immediate Addressing）直接使用指令中包含的常数值作为操作数。"
            },
            {
                question: "指令 'mov eax, ebx' 使用了哪种寻址方式？",
                options: ["立即寻址", "直接寻址", "变址寻址", "寄存器寻址"],
                correct: 3,
                explanation: "寄存器寻址（Register Addressing）使用寄存器中的值作为操作数。"
            },
            {
                question: "指令 'mov eax, [0x1000]' 使用了哪种寻址方式？",
                options: ["立即寻址", "直接寻址", "变址寻址", "寄存器寻址"],
                correct: 1,
                explanation: "直接寻址（Direct Addressing）使用指令中指定的内存地址来访问数据。"
            },
            {
                question: "指令 'mov eax, [ebx]' 使用了哪种寻址方式？",
                options: ["立即寻址", "直接寻址", "间接寻址", "寄存器寻址"],
                correct: 2,
                explanation: "间接寻址（Indirect Addressing）使用寄存器中的值作为内存地址来访问数据。"
            }
        ];

        function initializeAssemblyExercises() {
            // 汇编知识测验
            const submitAssemblyAnswerBtn = document.getElementById('submit-assembly-answer');
            const nextAssemblyQuestionBtn = document.getElementById('next-assembly-question');
            
            if (submitAssemblyAnswerBtn) {
                submitAssemblyAnswerBtn.addEventListener('click', submitAssemblyAnswer);
            }
            
            if (nextAssemblyQuestionBtn) {
                nextAssemblyQuestionBtn.addEventListener('click', nextAssemblyQuestion);
            }
            
            // 寻址方式测验
            const submitAddressingAnswerBtn = document.getElementById('submit-addressing-answer');
            const nextAddressingQuestionBtn = document.getElementById('next-addressing-question');
            
            if (submitAddressingAnswerBtn) {
                submitAddressingAnswerBtn.addEventListener('click', submitAddressingAnswer);
            }
            
            if (nextAddressingQuestionBtn) {
                nextAddressingQuestionBtn.addEventListener('click', nextAddressingQuestion);
            }
            
            // 汇编编程挑战
            const runAssemblyChallenge1Btn = document.getElementById('run-assembly-challenge1');
            const showAssemblySolution1Btn = document.getElementById('show-assembly-solution1');
            const runAssemblyChallenge2Btn = document.getElementById('run-assembly-challenge2');
            const showAssemblySolution2Btn = document.getElementById('show-assembly-solution2');
            const runAssemblyChallenge3Btn = document.getElementById('run-assembly-challenge3');
            const showAssemblySolution3Btn = document.getElementById('show-assembly-solution3');
            
            if (runAssemblyChallenge1Btn) {
                runAssemblyChallenge1Btn.addEventListener('click', runAssemblyChallenge1);
            }
            
            if (showAssemblySolution1Btn) {
                showAssemblySolution1Btn.addEventListener('click', showAssemblySolution1);
            }
            
            if (runAssemblyChallenge2Btn) {
                runAssemblyChallenge2Btn.addEventListener('click', runAssemblyChallenge2);
            }
            
            if (showAssemblySolution2Btn) {
                showAssemblySolution2Btn.addEventListener('click', showAssemblySolution2);
            }
            
            if (runAssemblyChallenge3Btn) {
                runAssemblyChallenge3Btn.addEventListener('click', runAssemblyChallenge3);
            }
            
            if (showAssemblySolution3Btn) {
                showAssemblySolution3Btn.addEventListener('click', showAssemblySolution3);
            }
            
            // 初始化第一个问题
            displayAssemblyQuestion();
            displayAddressingQuestion();
        }

        function displayAssemblyQuestion() {
            const question = assemblyQuestions[currentAssemblyQuestion];
            const questionDiv = document.getElementById('assembly-quiz-question');
            const optionsDiv = document.getElementById('assembly-quiz-options');
            const feedbackDiv = document.getElementById('assembly-quiz-feedback');
            
            questionDiv.innerHTML = `<p>${currentAssemblyQuestion + 1}. ${question.question}</p>`;
            
            let optionsHTML = '';
            for (let i = 0; i < question.options.length; i++) {
                optionsHTML += `
                    <div class="opt-row">
                        <input type="radio" id="assembly-option-${i}" name="assembly-option" value="${i}">
                        <label for="assembly-option-${i}">${question.options[i]}</label>
                    </div>
                `;
            }
            optionsDiv.innerHTML = optionsHTML;
            
            feedbackDiv.hidden = true;
        }

        function submitAssemblyAnswer() {
            const selectedOption = document.querySelector('input[name="assembly-option"]:checked');
            const feedbackDiv = document.getElementById('assembly-quiz-feedback');
            const feedbackText = document.getElementById('assembly-feedback-text');
            
            if (!selectedOption) {
                feedbackText.textContent = '请选择一个答案！';
                feedbackDiv.className = 'cw-callout cw-callout--warn';
                feedbackDiv.hidden = false;
                return;
            }
            
            const question = assemblyQuestions[currentAssemblyQuestion];
            const isCorrect = parseInt(selectedOption.value) === question.correct;
            
            feedbackDiv.className = 'cw-callout ' + (isCorrect ? 'cw-callout--ok' : 'cw-callout--danger');
            feedbackText.textContent = (isCorrect ? '正确！' : '错误。') + question.explanation;
            feedbackDiv.hidden = false;
        }
        function nextAssemblyQuestion() {
            currentAssemblyQuestion = (currentAssemblyQuestion + 1) % assemblyQuestions.length;
            displayAssemblyQuestion();
        }

        function displayAddressingQuestion() {
            const question = addressingQuestions[currentAddressingQuestion];
            const questionDiv = document.getElementById('addressing-quiz-question');
            const optionsDiv = document.getElementById('addressing-quiz-options');
            const feedbackDiv = document.getElementById('addressing-quiz-feedback');
            
            questionDiv.innerHTML = `<p>${currentAddressingQuestion + 1}. ${question.question}</p>`;
            
            let optionsHTML = '';
            for (let i = 0; i < question.options.length; i++) {
                optionsHTML += `
                    <div class="opt-row">
                        <input type="radio" id="addressing-option-${i}" name="addressing-option" value="${i}">
                        <label for="addressing-option-${i}">${question.options[i]}</label>
                    </div>
                `;
            }
            optionsDiv.innerHTML = optionsHTML;
            
            feedbackDiv.hidden = true;
        }

        function submitAddressingAnswer() {
            const selectedOption = document.querySelector('input[name="addressing-option"]:checked');
            const feedbackDiv = document.getElementById('addressing-quiz-feedback');
            const feedbackText = document.getElementById('addressing-feedback-text');
            
            if (!selectedOption) {
                feedbackText.textContent = '请选择一个答案！';
                feedbackDiv.className = 'cw-callout cw-callout--warn';
                feedbackDiv.hidden = false;
                return;
            }
            
            const question = addressingQuestions[currentAddressingQuestion];
            const isCorrect = parseInt(selectedOption.value) === question.correct;
            
            feedbackDiv.className = 'cw-callout ' + (isCorrect ? 'cw-callout--ok' : 'cw-callout--danger');
            feedbackText.textContent = (isCorrect ? '正确！' : '错误。') + question.explanation;
            feedbackDiv.hidden = false;
        }
        function nextAddressingQuestion() {
            currentAddressingQuestion = (currentAddressingQuestion + 1) % addressingQuestions.length;
            displayAddressingQuestion();
        }

        function runAssemblyChallenge1() {
            const output = document.getElementById('assembly-challenge1-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">运行测试用例...</div>';
            
            setTimeout(() => {
                output.innerHTML += '<div class="term-line term-line--ok">测试1: a=5, b=10 → a=10, b=5 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试2: a=-1, b=100 → a=100, b=-1 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试3: a=0, b=0 → a=0, b=0 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">所有测试通过！</div>';
            }, 1000);
        }

        function showAssemblySolution1() {
            const output = document.getElementById('assembly-challenge1-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">解答:</div>';
            output.innerHTML += '<div class="term-line"><pre><span class="code-keyword">mov</span> eax, [a]     <span class="code-comment">; 将变量a的值加载到EAX</span><br>' +
                '<span class="code-keyword">mov</span> ebx, [b]     <span class="code-comment">; 将变量b的值加载到EBX</span><br>' +
                '<span class="code-keyword">mov</span> [a], ebx     <span class="code-comment">; 将EBX的值存入变量a</span><br>' +
                '<span class="code-keyword">mov</span> [b], eax     <span class="code-comment">; 将EAX的值存入变量b</span></pre></div>';
            output.innerHTML += '<div class="term-line term-line--info">使用EAX和EBX作为临时寄存器，先加载a和b的值，然后交换存储。</div>';
        }

        function runAssemblyChallenge2() {
            const output = document.getElementById('assembly-challenge2-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">运行测试用例...</div>';
            
            setTimeout(() => {
                output.innerHTML += '<div class="term-line term-line--ok">测试1: [1,2,3,4,5] → 15 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试2: [10,20,30] → 60 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试3: [7] → 7 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">所有测试通过！</div>';
            }, 1000);
        }

        function showAssemblySolution2() {
            const output = document.getElementById('assembly-challenge2-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">解答:</div>';
            output.innerHTML += '<div class="term-line"><pre><span class="code-keyword">mov</span> esi, array     <span class="code-comment">; ESI指向数组开头</span><br>' +
                '<span class="code-keyword">mov</span> ecx, <span class="code-number">5</span>        <span class="code-comment">; ECX = 数组元素个数</span><br>' +
                '<span class="code-keyword">xor</span> eax, eax        <span class="code-comment">; EAX = 0 (用于存储和)</span><br><br>' +
                'sum_loop:<br>' +
                '<span class="code-keyword">add</span> eax, [esi]     <span class="code-comment">; 将当前元素加到EAX</span><br>' +
                '<span class="code-keyword">add</span> esi, <span class="code-number">4</span>       <span class="code-comment">; 移动到下一个元素(int占4字节)</span><br>' +
                '<span class="code-keyword">loop</span> sum_loop      <span class="code-comment">; ECX--, 如果ECX≠0则跳转到sum_loop</span><br><br>' +
                '<span class="code-keyword">mov</span> [sum], eax      <span class="code-comment">; 将和存入sum变量</span></pre></div>';
            output.innerHTML += '<div class="term-line term-line--info">使用ESI作为数组指针，ECX作为计数器，EAX存储累加和，通过循环遍历数组元素。</div>';
        }

        function runAssemblyChallenge3() {
            const output = document.getElementById('assembly-challenge3-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">运行测试用例...</div>';
            
            setTimeout(() => {
                output.innerHTML += '<div class="term-line term-line--ok">测试1: "Hello" → 5 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试2: "World" → 5 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">测试3: "" → 0 ✓</div>';
                output.innerHTML += '<div class="term-line term-line--ok">所有测试通过！</div>';
            }, 1000);
        }

        function showAssemblySolution3() {
            const output = document.getElementById('assembly-challenge3-result');
            output.hidden = false;
            output.innerHTML = '<div class="term-line term-line--info">解答:</div>';
            output.innerHTML += '<div class="term-line"><pre><span class="code-keyword">mov</span> esi, str       <span class="code-comment">; ESI指向字符串开头</span><br>' +
                '<span class="code-keyword">xor</span> eax, eax       <span class="code-comment">; EAX = 0 (用于存储长度)</span><br><br>' +
                'len_loop:<br>' +
                '<span class="code-keyword">cmp</span> byte ptr [esi], <span class="code-number">0</span>  <span class="code-comment">; 比较当前字符是否为null</span><br>' +
                '<span class="code-keyword">je</span> done           <span class="code-comment">; 如果是null，跳转到结束</span><br>' +
                '<span class="code-keyword">inc</span> eax            <span class="code-comment">; 长度加1</span><br>' +
                '<span class="code-keyword">inc</span> esi            <span class="code-comment">; 移动到下一个字符</span><br>' +
                '<span class="code-keyword">jmp</span> len_loop       <span class="code-comment">; 跳回循环开始</span><br><br>' +
                'done:<br>' +
                '<span class="code-keyword">mov</span> [len], eax      <span class="code-comment">; 将长度存入len变量</span></pre></div>';
            output.innerHTML += '<div class="term-line term-line--info">使用ESI作为字符串指针，EAX存储长度，通过循环遍历字符串直到遇到null终止符。</div>';
        }

})();
