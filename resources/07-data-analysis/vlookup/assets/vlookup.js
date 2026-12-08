/* VLOOKUP 函数用法 —— 交互演示脚本。
   来源：原 cmd.goodstudy.fun/vlookup/ 页内脚本，查找与步骤逻辑原样保留。
   唯一改动：把参数高亮写死的内联底色换成 is-param-1..4 四个类，颜色移入 vlookup.css。 */

        document.addEventListener('DOMContentLoaded', function() {
            // 获取DOM元素
            const lookupValueSelect = document.getElementById('lookupValue');
            const columnIndexSelect = document.getElementById('columnIndex');
            const matchTypeSelect = document.getElementById('matchType');
            const runButton = document.getElementById('runVlookup');
            const resetButton = document.getElementById('resetDemo');
            const resultBox = document.getElementById('resultBox');
            const resultValue = document.getElementById('resultValue');
            const dataTable = document.getElementById('dataTable');
            const formulaLookup = document.getElementById('formulaLookup');
            const formulaCol = document.getElementById('formulaCol');
            const formulaMatch = document.getElementById('formulaMatch');
            const step1Value = document.getElementById('step1Value');
            const step2Value = document.getElementById('step2Value');
            const step3Col = document.getElementById('step3Col');
            const step3Value = document.getElementById('step3Value');
            const param1 = document.getElementById('param1');
            const param2 = document.getElementById('param2');
            const param3 = document.getElementById('param3');
            const param4 = document.getElementById('param4');
            
            // 初始化高亮参数
            function highlightParams() {
                /* 颜色来自 assets/vlookup.css 的 .is-param-N，脚本只切类，主题切换才能生效 */
                param1.classList.add('is-param-1');
                param2.classList.add('is-param-2');
                param3.classList.add('is-param-3');
                param4.classList.add('is-param-4');

                setTimeout(() => {
                    param1.classList.remove('is-param-1');
                    param2.classList.remove('is-param-2');
                    param3.classList.remove('is-param-3');
                    param4.classList.remove('is-param-4');
                }, 1500);
            }
            
            // 执行VLOOKUP演示
            function runVlookupDemo() {
                // 获取用户选择的值
                const lookupValue = lookupValueSelect.value;
                const columnIndex = parseInt(columnIndexSelect.value);
                const matchType = matchTypeSelect.value === 'true';
                
                // 更新公式显示
                formulaLookup.textContent = lookupValue;
                formulaCol.textContent = columnIndex;
                formulaMatch.textContent = matchType ? 'TRUE' : 'FALSE';
                
                // 更新步骤显示
                step1Value.textContent = lookupValue;
                step3Col.textContent = columnIndex;
                
                // 清除之前的高亮
                clearHighlights();
                
                // 高亮参数
                highlightParams();
                
                // 查找匹配的行
                let foundRow = -1;
                const rows = dataTable.rows;
                
                // 在第一列中查找匹配值
                for (let i = 1; i < rows.length; i++) {
                    const firstCell = rows[i].cells[0];
                    if (firstCell.textContent === lookupValue) {
                        foundRow = i;
                        break;
                    }
                }
                
                // 显示结果
                if (foundRow > -1) {
                    // 高亮查找列
                    rows[foundRow].cells[0].classList.add('highlight', 'lookup-col');
                    
                    // 高亮匹配行
                    for (let j = 0; j < rows[foundRow].cells.length; j++) {
                        rows[foundRow].cells[j].classList.add('match-row');
                    }
                    
                    // 获取结果值
                    const result = rows[foundRow].cells[columnIndex - 1].textContent;
                    
                    // 高亮结果列
                    rows[0].cells[columnIndex - 1].classList.add('highlight', 'result-col');
                    rows[foundRow].cells[columnIndex - 1].classList.add('highlight', 'result-col');
                    
                    // 更新显示
                    resultValue.textContent = result;
                    step2Value.textContent = `第${foundRow}行`;
                    step3Value.textContent = result;
                    
                    // 显示结果框
                    resultBox.classList.add('show');
                } else {
                    // 未找到匹配值
                    resultValue.textContent = matchType ? '近似匹配结果' : '#N/A';
                    step2Value.textContent = '未找到';
                    step3Value.textContent = matchType ? '近似值' : '#N/A';
                    
                    // 显示结果框
                    resultBox.classList.add('show');
                    
                    // 如果是精确匹配，高亮所有查找列
                    if (!matchType) {
                        for (let i = 1; i < rows.length; i++) {
                            rows[i].cells[0].classList.add('lookup-col');
                        }
                    }
                }
            }
            
            // 清除高亮
            function clearHighlights() {
                const cells = dataTable.querySelectorAll('td, th');
                cells.forEach(cell => {
                    cell.classList.remove('highlight', 'lookup-col', 'result-col', 'match-row');
                });
                
                resultBox.classList.remove('show');
            }
            
            // 重置演示
            function resetDemo() {
                clearHighlights();
                lookupValueSelect.value = 'E003';
                columnIndexSelect.value = '3';
                matchTypeSelect.value = 'false';
                
                // 重置步骤显示
                step1Value.textContent = 'E003';
                step2Value.textContent = '第3行';
                step3Col.textContent = '3';
                step3Value.textContent = '财务部';
                
                // 重置公式显示
                formulaLookup.textContent = 'E003';
                formulaCol.textContent = '3';
                formulaMatch.textContent = 'FALSE';
                
                // 重置结果
                resultValue.textContent = '财务部';
            }
            
            // 事件监听
            runButton.addEventListener('click', runVlookupDemo);
            resetButton.addEventListener('click', resetDemo);
            
            // 当下拉选择变化时更新步骤显示
            lookupValueSelect.addEventListener('change', function() {
                step1Value.textContent = this.value;
            });
            
            columnIndexSelect.addEventListener('change', function() {
                step3Col.textContent = this.value;
                
                // 根据列索引更新列名
                const columnNames = ['员工ID', '姓名', '部门', '职位', '薪资'];
                const colIndex = parseInt(this.value) - 1;
                if (colIndex >= 0 && colIndex < columnNames.length) {
                    // 在步骤3中显示列名
                    step3Value.textContent = columnNames[colIndex];
                }
            });
            
            // 初始演示
            runVlookupDemo();
        });
    