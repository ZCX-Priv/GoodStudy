/* 关联合并演示 —— 交互脚本（拖拽拼接 + 自动完成 + 重置）。
   来源：原 cmd.goodstudy.fun/datajoinprac/ 页内脚本，逻辑原样保留。
   唯一改动：把写死颜色的内联赋值（高亮黄 / 白底 / 灰边框 / 匹配绿）换成 class 切换，
   颜色声明移入 datajoinprac.css，主题切换才能生效。 */

        /* 动画定时器登记。
   原页面「重置」只清样式，不取消已排队的动画回调：
   点自动拼接后立刻点重置，几秒后旧回调仍会把高亮加回来、飞入克隆也会留在页面顶部。
   这里统一登记与取消，重置后视觉状态才真的回到初始。 */
var DJP_TIMERS = [];

function djpLater(fn, ms) {
  var id = window.setTimeout(function () {
    var idx = DJP_TIMERS.indexOf(id);
    if (idx >= 0) DJP_TIMERS.splice(idx, 1);
    fn();
  }, ms);
  DJP_TIMERS.push(id);
  return id;
}

function djpClearTimers() {
  for (var i = 0; i < DJP_TIMERS.length; i += 1) window.clearTimeout(DJP_TIMERS[i]);
  DJP_TIMERS.length = 0;
  var flying = document.querySelectorAll(".is-flying");
  for (var k = 0; k < flying.length; k += 1) {
    if (flying[k].parentNode) flying[k].parentNode.removeChild(flying[k]);
  }
}

document.addEventListener('DOMContentLoaded', function() {
            // 获取所有可拖拽元素
            const draggables = document.querySelectorAll('.draggable');
            const droppables = document.querySelectorAll('.droppable');
            const resultTableBody = document.querySelector('#result-table tbody');
            
            let draggedRow = null;
            
            // 为每个可拖拽元素添加事件监听器
            draggables.forEach(draggable => {
                // 设置元素为可拖拽
                draggable.setAttribute('draggable', true);
                
                draggable.addEventListener('dragstart', function(e) {
                    draggedRow = this;
                    // 设置拖拽效果
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/html', this.innerHTML);
                    djpLater(() => {
                        this.classList.add('highlight');
                        // 高亮显示拖拽行的员工ID单元格
                        const cells = this.cells;
                        if (cells.length > 0) {
                            cells[0].classList.add('id-highlight');
                        }
                    }, 0);
                });
                
                draggable.addEventListener('dragend', function() {
                    this.classList.remove('highlight');
                    // 移除员工ID高亮
                    const cells = this.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                    // 移除所有高亮
                    droppables.forEach(droppable => {
                        droppable.classList.remove('highlight');
                        const droppableCells = droppable.cells;
                        if (droppableCells.length > 0) {
                            droppableCells[0].classList.remove('id-highlight');
                        }
                    });
                });
            });
            
            // 为每个放置区域添加事件监听器
            droppables.forEach(droppable => {
                droppable.addEventListener('dragover', function(e) {
                    e.preventDefault();
                    this.classList.add('drag-over');
                    
                    // 高亮显示匹配的行和员工ID
                    if (draggedRow) {
                        const leftId = draggedRow.getAttribute('data-id');
                        const rightId = this.getAttribute('data-id');
                        
                        if (leftId === rightId) {
                            this.classList.add('highlight');
                            // 高亮显示匹配的员工ID单元格
                            const rightCells = this.cells;
                            if (rightCells.length > 0) {
                                rightCells[0].classList.add('id-highlight');
                            }
                            
                            // 同时高亮显示拖拽行的员工ID单元格
                            const leftCells = draggedRow.cells;
                            if (leftCells.length > 0) {
                                leftCells[0].classList.add('id-highlight');
                            }
                        } else {
                            this.classList.remove('highlight');
                            // 移除员工ID高亮
                            const rightCells = this.cells;
                            if (rightCells.length > 0) {
                                rightCells[0].classList.remove('id-highlight');
                            }
                        }
                    }
                });
                
                droppable.addEventListener('dragleave', function() {
                    this.classList.remove('drag-over');
                    this.classList.remove('highlight');
                    // 移除员工ID高亮
                    const cells = this.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                });
                
                droppable.addEventListener('drop', function(e) {
                    e.preventDefault();
                    this.classList.remove('drag-over');
                    // 移除员工ID高亮会在动画结束后处理
                    
                    if (draggedRow) {
                        const leftId = draggedRow.getAttribute('data-id');
                        const rightId = this.getAttribute('data-id');
                        
                        // 检查ID是否匹配
                        if (leftId === rightId) {
                            // 保持高亮状态以显示动画效果
                            // 动画结束后会移除高亮
                            
                            // 获取左右表的数据
                            const leftData = Array.from(draggedRow.cells).map(cell => cell.textContent);
                            const rightData = Array.from(this.cells).map(cell => cell.textContent);
                            
                            // 创建新行（合并左右表数据，但去掉重复的ID）
                            const newRow = document.createElement('tr');
                            const combinedData = [...leftData, ...rightData.slice(1)]; // 跳过重复的ID
                        
                            // 为每个单元格创建td元素
                            const newCells = combinedData.map(text => {
                                const cell = document.createElement('td');
                                cell.textContent = text;
                                cell.style.opacity = '0';
                                return cell;
                            });
                            
                            // 将单元格添加到新行中
                            newCells.forEach(cell => newRow.appendChild(cell));
                            
                            // 将新行添加到结果表中
                            resultTableBody.appendChild(newRow);
                            
                            // 执行跨表格飞入动画效果
                            const leftCells = draggedRow.cells;
                            const rightCells = this.cells;
                            
                            // 先将新行隐藏
                            newRow.style.opacity = '0';
                            
                            // 起飞前高亮闪烁源单元格
                            newCells.forEach((cell, index) => {
                                let sourceCell;
                                if (index < leftCells.length) {
                                    sourceCell = leftCells[index];
                                } else {
                                    sourceCell = rightCells[index - leftCells.length + 1]; // +1 because we skip the ID in right table
                                }
                                
                                // 添加闪烁效果
                                
                                sourceCell.classList.add('is-source-flash');
                                sourceCell.style.transform = 'scale(1.1)';
                                
                                
                                // 恢复原样式
                                djpLater(() => {
                                    sourceCell.classList.remove('is-source-flash');
                                    sourceCell.style.transform = '';
                                    
                                }, 1000);
                            });
                            
                            // 等待闪烁效果完成后执行飞入动画
                            djpLater(() => {
                                // 等待下一帧以确保新行已渲染
                                requestAnimationFrame(() => {
                                    newCells.forEach((cell, index) => {
                                        // 创建动画元素
                                        const animElement = cell.cloneNode(true);
                                        animElement.style.position = 'fixed';
                                        animElement.style.zIndex = '1000';
                                        animElement.classList.add('is-flying');
                                        
                                        animElement.style.padding = '10px';
                                        animElement.style.borderRadius = '4px';
                                        /* 阴影交给 .is-flying，见 datajoinprac.css */
                                        animElement.style.opacity = '0';
                                        
                                        // 设置起始位置
                                        let sourceCell;
                                        if (index < leftCells.length) {
                                            sourceCell = leftCells[index];
                                        } else {
                                            sourceCell = rightCells[index - leftCells.length + 1]; // +1 because we skip the ID in right table
                                        }
                                        
                                        const sourceRect = sourceCell.getBoundingClientRect();
                                        animElement.style.left = sourceRect.left + 'px';
                                        animElement.style.top = sourceRect.top + 'px';
                                        animElement.style.width = sourceRect.width + 'px';
                                        
                                        document.body.appendChild(animElement);
                                        
                                        // 淡入动画元素
                                        djpLater(() => {
                                            animElement.style.transition = 'opacity 0.8s ease';
                                            animElement.style.opacity = '1';
                                        }, 10);
                                        
                                        // 计算目标位置（在结果表格中的正确位置）
                                        const targetRect = cell.getBoundingClientRect();
                                        
                                        // 执行飞入动画
                                        djpLater(() => {
                                            animElement.style.transition = 'all 2s cubic-bezier(0.25, 0.1, 0.25, 1)';
                                            animElement.style.left = targetRect.left + 'px';
                                            animElement.style.top = targetRect.top + 'px';
                                            animElement.style.width = targetRect.width + 'px';
                                            
                                            // 动画结束后移除动画元素并显示真实单元格
                                            djpLater(() => {
                                                cell.style.opacity = '1';
                                                document.body.removeChild(animElement);
                                                
                                                // 当所有动画完成后，显示整行
                                                if (index === newCells.length - 1) {
                                                    newRow.style.opacity = '1';
                                                    newRow.style.transition = 'opacity 0.8s ease';
                                                }
                                            }, 2000);
                                        }, index * 500); // 每个单元格延迟500ms
                                    });
                                });
                            }, 1200); // 等待闪烁效果完成
                            
                            // 延迟移除高亮状态
                            djpLater(() => {
                                // 移除拖拽行的员工ID高亮
                                if (leftCells.length > 0) {
                                    leftCells[0].classList.remove('id-highlight');
                                }
                                
                                // 移除放置行的员工ID高亮
                                if (rightCells.length > 0) {
                                    rightCells[0].classList.remove('id-highlight');
                                }
                                
                                this.classList.remove('highlight');
                                
                                // 禁用已使用的拖拽行
                                draggedRow.classList.remove('draggable');
                                draggedRow.draggable = false;
                                draggedRow.style.opacity = '0.5';
                                
                                // 高亮显示成功匹配的行
                                this.classList.add('is-matched');
                            }, combinedData.length * 500 + 3000);
                        } else {
                            // 移除拖拽行的员工ID高亮
                            const leftCells = draggedRow.cells;
                            if (leftCells.length > 0) {
                                leftCells[0].classList.remove('id-highlight');
                            }
                            
                            // 移除放置行的员工ID高亮
                            const rightCells = this.cells;
                            if (rightCells.length > 0) {
                                rightCells[0].classList.remove('id-highlight');
                            }
                            
                            this.classList.remove('highlight');
                            alert('员工ID不匹配，无法拼接！');
                        }
                    }
                });
            });
            
            // 自动完成拼接按钮
            document.getElementById('auto-join').addEventListener('click', function() {
                // 清空结果表
                resultTableBody.innerHTML = '';
                
                // 获取所有数据
                const leftRows = Array.from(document.querySelectorAll('#left-table tbody tr'));
                const rightRows = Array.from(document.querySelectorAll('#right-table tbody tr'));
                
                // 重置左表样式
                leftRows.forEach(row => {
                    row.classList.add('draggable');
                    row.setAttribute('draggable', true);
                    row.style.opacity = '1';
                    row.classList.remove('is-matched');
                    // 移除可能存在的高亮类
                    row.classList.remove('highlight');
                    const cells = row.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                });
                
                // 重置右表样式
                rightRows.forEach(row => {
                    row.classList.remove('is-matched');
                    // 移除可能存在的高亮类
                    row.classList.remove('highlight');
                    const cells = row.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                });
                
                // 执行自动拼接（带动画效果）
                let rowIndex = 0;
                leftRows.forEach(leftRow => {
                    const leftId = leftRow.getAttribute('data-id');
                    
                    rightRows.forEach(rightRow => {
                        const rightId = rightRow.getAttribute('data-id');
                        
                        if (leftId === rightId) {
                            // 获取数据并创建新行
                            const leftData = Array.from(leftRow.cells).map(cell => cell.textContent);
                            const rightData = Array.from(rightRow.cells).map(cell => cell.textContent);
                            
                            const newRow = document.createElement('tr');
                            const combinedData = [...leftData, ...rightData.slice(1)];
                            
                            // 为每个单元格创建td元素
                            const newCells = combinedData.map(text => {
                                const cell = document.createElement('td');
                                cell.textContent = text;
                                cell.style.opacity = '0';
                                return cell;
                            });
                            
                            // 将单元格添加到新行中
                            newCells.forEach(cell => newRow.appendChild(cell));
                            
                            // 将新行添加到结果表中
                            resultTableBody.appendChild(newRow);
                            
                            // 执行跨表格飞入动画效果
                            djpLater(() => {
                                // 先将新行隐藏
                                newRow.style.opacity = '0';
                                
                                const leftCells = leftRow.cells;
                                const rightCells = rightRow.cells;
                                
                                // 起飞前高亮闪烁源单元格
                                newCells.forEach((cell, index) => {
                                    let sourceCell;
                                    if (index < leftCells.length) {
                                        sourceCell = leftCells[index];
                                    } else {
                                        sourceCell = rightCells[index - leftCells.length + 1]; // +1 because we skip the ID in right table
                                    }
                                    
                                    // 添加闪烁效果
                                    
                                    sourceCell.classList.add('is-source-flash');
                                    sourceCell.style.transform = 'scale(1.1)';
                                    
                                    
                                    // 恢复原样式
                                    djpLater(() => {
                                        sourceCell.classList.remove('is-source-flash');
                                        sourceCell.style.transform = '';
                                        
                                    }, 1000);
                                });
                                
                                // 等待闪烁效果完成后执行飞入动画
                                djpLater(() => {
                                    // 等待下一帧以确保新行已渲染
                                    requestAnimationFrame(() => {
                                        newCells.forEach((cell, index) => {
                                            // 创建动画元素
                                            const animElement = cell.cloneNode(true);
                                            animElement.style.position = 'fixed';
                                            animElement.style.zIndex = '1000';
                                            animElement.classList.add('is-flying');
                                            
                                            animElement.style.padding = '10px';
                                            animElement.style.borderRadius = '4px';
                                            /* 阴影交给 .is-flying，见 datajoinprac.css */
                                            animElement.style.opacity = '0';
                                            
                                            // 设置起始位置
                                            let sourceCell;
                                            if (index < leftCells.length) {
                                                sourceCell = leftCells[index];
                                            } else {
                                                sourceCell = rightCells[index - leftCells.length + 1]; // +1 because we skip the ID in right table
                                            }
                                            
                                            const sourceRect = sourceCell.getBoundingClientRect();
                                            animElement.style.left = sourceRect.left + 'px';
                                            animElement.style.top = sourceRect.top + 'px';
                                            animElement.style.width = sourceRect.width + 'px';
                                            
                                            document.body.appendChild(animElement);
                                            
                                            // 淡入动画元素
                                            djpLater(() => {
                                                animElement.style.transition = 'opacity 0.8s ease';
                                                animElement.style.opacity = '1';
                                            }, 10);
                                            
                                            // 计算目标位置（在结果表格中的正确位置）
                                            const targetRect = cell.getBoundingClientRect();
                                            
                                            // 执行飞入动画
                                            djpLater(() => {
                                                animElement.style.transition = 'all 2s cubic-bezier(0.25, 0.1, 0.25, 1)';
                                                animElement.style.left = targetRect.left + 'px';
                                                animElement.style.top = targetRect.top + 'px';
                                                animElement.style.width = targetRect.width + 'px';
                                                
                                                // 动画结束后移除动画元素并显示真实单元格
                                                djpLater(() => {
                                                    cell.style.opacity = '1';
                                                    document.body.removeChild(animElement);
                                                    
                                                    // 当所有动画完成后，显示整行
                                                    if (index === newCells.length - 1) {
                                                        newRow.style.opacity = '1';
                                                        newRow.style.transition = 'opacity 0.8s ease';
                                                    }
                                                }, 2000);
                                            }, index * 500); // 每个单元格延迟500ms
                                        });
                                    });
                                }, 1200); // 等待闪烁效果完成
                            }, rowIndex * 5000); // 每行延迟5000ms
                            
                            rowIndex++;
                            
                            // 标记已处理的行
                            djpLater(() => {
                                leftRow.classList.remove('draggable');
                                leftRow.setAttribute('draggable', false);
                                leftRow.style.opacity = '0.5';
                                rightRow.classList.add('is-matched');
                            }, rowIndex * 5000);
                        }
                    });
                });
            });
            
            // 重置按钮
            document.getElementById('reset').addEventListener('click', function() {
                // 先取消排队中的动画，再清样式（见文件顶部 djpClearTimers 的说明）
                djpClearTimers();
                // 清空结果表
                resultTableBody.innerHTML = '';
                
                // 重置左表
                const leftRows = document.querySelectorAll('#left-table tbody tr');
                leftRows.forEach(row => {
                    row.classList.add('draggable');
                    row.setAttribute('draggable', true);
                    row.style.opacity = '1';
                    row.classList.remove('is-matched');
                    // 移除可能存在的高亮类
                    row.classList.remove('highlight');
                    const cells = row.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                });
                
                // 重置右表
                const rightRows = document.querySelectorAll('#right-table tbody tr');
                rightRows.forEach(row => {
                    row.classList.remove('is-matched');
                    // 移除可能存在的高亮类
                    row.classList.remove('highlight');
                    const cells = row.cells;
                    if (cells.length > 0) {
                        cells[0].classList.remove('id-highlight');
                    }
                });
            });
        });
    