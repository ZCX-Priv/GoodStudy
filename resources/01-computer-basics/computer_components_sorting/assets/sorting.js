/* 原 computer_components_sorting 页面的拖拽建树逻辑，原样保留 */
const correctHierarchy = {
            "计算机系统": ["硬件", "软件"],
            "硬件": ["CPU", "存储器", "输入设备", "输出设备"],
            "软件": ["系统软件", "应用软件"],
            "CPU": ["运算器", "控制器"],
            "存储器": ["内部存储器", "外部存储器"],
            "内部存储器": ["随机访问存储器RAM（内存）", "只读存储器ROM", "高速缓存Cache"],
            "外部存储器": ["机械硬盘", "固态硬盘", "U盘", "光盘", "移动硬盘", "磁带"],
            "输入设备": ["键盘", "鼠标", "麦克风"],
            "输出设备": ["显示器", "音箱"],
            "系统软件": ["操作系统"],
            "应用软件": ["办公软件", "游戏娱乐软件"]
        };

        let draggedItem = null;
        let currentLevel = 0;
        let treeData = {};
        
        // 初始化拖放功能
        function initDragAndDrop() {
            const draggableItems = document.querySelectorAll('.drag-module');
            
            draggableItems.forEach(item => {
                item.addEventListener('dragstart', dragStart);
                item.addEventListener('dragend', dragEnd);
            });

            const operationArea = document.getElementById('operationArea');
            operationArea.addEventListener('dragover', dragOver);
            operationArea.addEventListener('dragenter', dragEnter);
            operationArea.addEventListener('dragleave', dragLeave);
            operationArea.addEventListener('drop', dropOnArea);
            
            // 为待归类区添加拖放事件监听器，支持从操作区拖回节点
            const sortingArea = document.querySelector('.sorting-area');
            sortingArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                this.classList.add('drag-over');
            });
            sortingArea.addEventListener('dragenter', function(e) {
                e.preventDefault();
                this.classList.add('drag-over');
            });
            sortingArea.addEventListener('dragleave', function() {
                this.classList.remove('drag-over');
            });
            sortingArea.addEventListener('drop', function(e) {
                e.preventDefault();
                this.classList.remove('drag-over');
                
                const text = e.dataTransfer.getData('text/plain');
                const type = e.dataTransfer.getData('text/html');
                
                // 只有从操作区拖来的节点才处理
                if (type === 'tree-node') {
                    // 将节点（包括子树）拖回待归类区
                    moveNodeBackToSorting(text);
                }
            });
        }

        function dragStart(e) {
            draggedItem = this;
            setTimeout(() => {
                this.style.opacity = '0.4';
            }, 0);
            e.dataTransfer.setData('text/plain', this.textContent.trim());
            e.dataTransfer.setData('text/html', this.dataset.type);
        }

        function dragEnd() {
            this.style.opacity = '1';
            const nodes = document.querySelectorAll('.tree-node');
            nodes.forEach(node => node.classList.remove('drag-over'));
        }

        function dragOver(e) {
            e.preventDefault();
        }

        function dragEnter(e) {
            e.preventDefault();
            if (e.target.classList.contains('tree-node')) {
                e.target.classList.add('drag-over');
            }
        }

        function dragLeave(e) {
            if (e.target.classList.contains('tree-node')) {
                e.target.classList.remove('drag-over');
            }
        }

        function dropOnArea(e) {
            e.preventDefault();
            
            const text = e.dataTransfer.getData('text/plain');
            const type = e.dataTransfer.getData('text/html');
            
            if (e.target.classList.contains('tree-node')) {
                // 拖放到现有节点上，创建子节点或移动子树
                if (type === 'tree-node') {
                    // 处理拖拽整个子树的情况
                    moveSubtreeToParent(text, e.target.textContent.trim());
                } else {
                    // 从待归类区拖来的模块
                    addChildNode(e.target, text, type);
                }
            } else if (e.currentTarget.id === 'operationArea') {
                // 拖放到操作区域，创建根节点或移动已有的子树到根级别
                if (type === 'tree-node') {
                    // 移动已有子树到根级别
                    moveSubtreeToRoot(text);
                } else {
                    // 创建根节点
                    addRootNode(text, type);
                    // 根节点添加后也强制更新
                    setTimeout(forceUpdateConnections, 0);
                }
            }
        }

        function addRootNode(text, type) {
            const treeContainer = document.getElementById('treeContainer');
            
            // 检查是否已存在该节点
            const existingNode = findNodeByText(text, treeContainer);
            if (existingNode) return;
            
            // 检查是否已有层级0
            let level0 = treeContainer.querySelector(`.tree-level[data-level="0"]`);
            if (!level0) {
                level0 = document.createElement('div');
                level0.className = 'tree-level';
                level0.dataset.level = '0';
                treeContainer.appendChild(level0);
            }
            
            const node = createTreeNode(text, type, 0);
            level0.appendChild(node);
            
            // 更新树数据
            treeData[text] = {
                parent: null,
                children: [],
                level: 0,
                element: node
            };
            
            // 从待归类区移除
            removeFromDraggable(text);
        }

        function addChildNode(parentNode, text, type) {
            const parentText = parentNode.textContent.trim();
            const parentData = treeData[parentText];
            const childLevel = parentData.level + 1;
            
            // 检查是否已存在该子节点
            if (parentData.children.includes(text)) return;
            
            // 检查是否已有目标层级
            let targetLevel = document.querySelector(`.tree-level[data-level="${childLevel}"]`);
            if (!targetLevel) {
                targetLevel = document.createElement('div');
                targetLevel.className = 'tree-level';
                targetLevel.dataset.level = childLevel;
                
                // 找到插入位置
                const treeContainer = document.getElementById('treeContainer');
                const levels = treeContainer.querySelectorAll('.tree-level');
                let inserted = false;
                
                for (let i = 0; i < levels.length; i++) {
                    const levelNum = parseInt(levels[i].dataset.level);
                    if (childLevel < levelNum) {
                        treeContainer.insertBefore(targetLevel, levels[i]);
                        inserted = true;
                        break;
                    }
                }
                
                if (!inserted) {
                    treeContainer.appendChild(targetLevel);
                }
            }
            
            const node = createTreeNode(text, type, childLevel);
            
            // 改进的节点放置逻辑：根据父节点位置确定子节点插入位置
            // 获取父节点在其层级中的位置索引
            const parentLevel = document.querySelector(`.tree-level[data-level="${parentData.level}"]`);
            let parentIndex = -1;
            if (parentLevel) {
                const siblings = Array.from(parentLevel.children);
                parentIndex = siblings.indexOf(parentNode);
            }
            
            // 根据父节点位置确定子节点插入位置
            const targetChildren = Array.from(targetLevel.children);
            let insertIndex = targetChildren.length; // 默认插入到末尾
            
            if (parentIndex >= 0) {
                // 查找同层级中，其他来自相同父节点的子节点
                const sameParentChildren = [];
                for (let i = 0; i < targetChildren.length; i++) {
                    const childText = targetChildren[i].textContent.trim();
                    const childData = treeData[childText];
                    if (childData && childData.parent === parentText) {
                        sameParentChildren.push(i);
                    }
                }
                
                if (sameParentChildren.length > 0) {
                    // 如果有同父节点的子节点，插入到最后一个同父节点子节点的后面
                    insertIndex = Math.max(...sameParentChildren) + 1;
                } else {
                    // 没有同父节点的子节点，尝试根据父节点位置找到合适的插入位置
                    // 查找父节点位置附近的其他父节点的子节点组
                    for (let i = 0; i < targetChildren.length; i++) {
                        const childText = targetChildren[i].textContent.trim();
                        const childData = treeData[childText];
                        if (childData && childData.parent) {
                            const grandParentLevel = document.querySelector(`.tree-level[data-level="${parentData.level}"]`);
                            if (grandParentLevel) {
                                const grandParentChildren = Array.from(grandParentLevel.children);
                                const relatedParentIndex = grandParentChildren.findIndex(
                                    node => node.textContent.trim() === childData.parent
                                );
                                // 如果找到的父节点索引大于当前父节点索引，就在此插入
                                if (relatedParentIndex > parentIndex) {
                                    insertIndex = i;
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            
            // 插入节点到计算的位置
            if (insertIndex >= targetChildren.length) {
                targetLevel.appendChild(node);
            } else {
                targetLevel.insertBefore(node, targetChildren[insertIndex]);
            }
            
            // 更新树数据
            treeData[text] = {
                parent: parentText,
                children: [],
                level: childLevel,
                element: node
            };
            
            parentData.children.push(text);
            
            // 从待归类区移除
            removeFromDraggable(text);
            
            // 强制重绘和连线更新 - 立即执行并延迟多次执行确保连线正确显示
            updateConnections();
            setTimeout(updateConnections, 50);
            setTimeout(updateConnections, 150);
            setTimeout(updateConnections, 300);
        }
        
        // 移动整个子树到新的父节点下
        function moveSubtreeToParent(subtreeRootText, newParentText) {
            // 检查是否尝试将节点拖放到自己或自己的子节点上（避免循环引用）
            if (subtreeRootText === newParentText) return;
            
            const subtreeRootData = treeData[subtreeRootText];
            const newParentData = treeData[newParentText];
            
            if (!subtreeRootData || !newParentData) return;
            
            // 检查是否会形成循环引用
            if (wouldCauseCycle(subtreeRootText, newParentText)) {
                alert('不能将节点拖放到其子节点或自身上，这会形成循环引用！');
                return;
            }
            
            // 从原父节点的子列表中移除
            if (subtreeRootData.parent) {
                const oldParentData = treeData[subtreeRootData.parent];
                if (oldParentData) {
                    oldParentData.children = oldParentData.children.filter(child => child !== subtreeRootText);
                }
            }
            
            // 更新子树根节点的父节点和层级
            const newLevel = newParentData.level + 1;
            updateSubtreeLevel(subtreeRootText, newLevel);
            
            // 更新父节点关系
            subtreeRootData.parent = newParentText;
            newParentData.children.push(subtreeRootText);
            
            // 移动DOM元素到新的层级容器，并根据父节点位置确定插入位置
            moveSubtreeDOM(subtreeRootText);
            
            // 重新定位子树，根据父节点位置优化排列
            const newParentElement = newParentData.element;
            const subtreeRootElement = subtreeRootData.element;
            
            if (newParentElement && subtreeRootElement) {
                const targetLevel = document.querySelector(`.tree-level[data-level="${newLevel}"]`);
                if (targetLevel) {
                    // 获取父节点在其层级中的位置索引
                    const parentLevel = document.querySelector(`.tree-level[data-level="${newParentData.level}"]`);
                    let parentIndex = -1;
                    if (parentLevel) {
                        const siblings = Array.from(parentLevel.children);
                        parentIndex = siblings.indexOf(newParentElement);
                    }
                    
                    // 根据父节点位置确定子节点插入位置
                    const targetChildren = Array.from(targetLevel.children);
                    let insertIndex = targetChildren.length; // 默认插入到末尾
                    
                    if (parentIndex >= 0) {
                        // 查找同层级中，其他来自相同父节点的子节点
                        const sameParentChildren = [];
                        for (let i = 0; i < targetChildren.length; i++) {
                            const childText = targetChildren[i].textContent.trim();
                            const childData = treeData[childText];
                            if (childData && childData.parent === newParentText && childText !== subtreeRootText) {
                                sameParentChildren.push(i);
                            }
                        }
                        
                        if (sameParentChildren.length > 0) {
                            // 如果有同父节点的子节点，插入到最后一个同父节点子节点的后面
                            insertIndex = Math.max(...sameParentChildren) + 1;
                        } else {
                            // 没有同父节点的子节点，尝试根据父节点位置找到合适的插入位置
                            // 查找父节点位置附近的其他父节点的子节点组
                            for (let i = 0; i < targetChildren.length; i++) {
                                const childText = targetChildren[i].textContent.trim();
                                // 跳过当前正在移动的子树
                                if (childText === subtreeRootText) continue;
                                
                                const childData = treeData[childText];
                                if (childData && childData.parent) {
                                    const grandParentLevel = document.querySelector(`.tree-level[data-level="${newParentData.level}"]`);
                                    if (grandParentLevel) {
                                        const grandParentChildren = Array.from(grandParentLevel.children);
                                        const relatedParentIndex = grandParentChildren.findIndex(
                                            node => node.textContent.trim() === childData.parent
                                        );
                                        // 如果找到的父节点索引大于当前父节点索引，就在此插入
                                        if (relatedParentIndex > parentIndex) {
                                            insertIndex = i;
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                    }
                    
                    // 确保当前子树不在目标位置
                    const currentIndex = targetChildren.indexOf(subtreeRootElement);
                    if (currentIndex !== insertIndex) {
                        // 先从当前位置移除
                        if (subtreeRootElement.parentNode === targetLevel) {
                            targetLevel.removeChild(subtreeRootElement);
                        }
                        
                        // 插入到计算的位置
                        if (insertIndex >= targetLevel.children.length) {
                            targetLevel.appendChild(subtreeRootElement);
                        } else {
                            targetLevel.insertBefore(subtreeRootElement, targetLevel.children[insertIndex]);
                        }
                    }
                }
            }
            
            // 更新连线
            updateConnections();
            setTimeout(updateConnections, 50);
            setTimeout(updateConnections, 150);
            setTimeout(updateConnections, 300);
        }
        
        // 移动子树到根级别
        function moveSubtreeToRoot(subtreeRootText) {
            const subtreeRootData = treeData[subtreeRootText];
            if (!subtreeRootData) return;
            
            // 从原父节点的子列表中移除
            if (subtreeRootData.parent) {
                const oldParentData = treeData[subtreeRootData.parent];
                if (oldParentData) {
                    oldParentData.children = oldParentData.children.filter(child => child !== subtreeRootText);
                }
            }
            
            // 更新子树的层级
            updateSubtreeLevel(subtreeRootText, 0);
            
            // 更新父节点关系
            subtreeRootData.parent = null;
            
            // 移动DOM元素到根级别
            moveSubtreeDOM(subtreeRootText);
            
            // 更新连线
            updateConnections();
            setTimeout(updateConnections, 50);
            setTimeout(updateConnections, 150);
            setTimeout(updateConnections, 300);
        }
        
        // 更新子树中所有节点的层级
        function updateSubtreeLevel(rootText, newRootLevel) {
            const rootData = treeData[rootText];
            if (!rootData) return;
            
            // 计算层级偏移
            const levelOffset = newRootLevel - rootData.level;
            
            // 递归更新所有节点的层级
            function updateLevel(nodeText, currentOffset) {
                const nodeData = treeData[nodeText];
                if (!nodeData) return;
                
                // 更新节点层级
                nodeData.level += currentOffset;
                if (nodeData.element) {
                    nodeData.element.dataset.level = nodeData.level;
                }
                
                // 递归更新子节点
                nodeData.children.forEach(child => {
                    updateLevel(child, currentOffset);
                });
            }
            
            // 开始更新
            updateLevel(rootText, levelOffset);
        }
        
        // 移动子树的DOM元素到正确的层级容器
        function moveSubtreeDOM(rootText) {
            const rootData = treeData[rootText];
            if (!rootData || !rootData.element) return;
            
            // 确保目标层级容器存在
            let targetLevel = document.querySelector(`.tree-level[data-level="${rootData.level}"]`);
            if (!targetLevel) {
                targetLevel = document.createElement('div');
                targetLevel.className = 'tree-level';
                targetLevel.dataset.level = rootData.level;
                
                // 找到插入位置
                const treeContainer = document.getElementById('treeContainer');
                const levels = treeContainer.querySelectorAll('.tree-level');
                let inserted = false;
                
                for (let i = 0; i < levels.length; i++) {
                    const levelNum = parseInt(levels[i].dataset.level);
                    if (rootData.level < levelNum) {
                        treeContainer.insertBefore(targetLevel, levels[i]);
                        inserted = true;
                        break;
                    }
                }
                
                if (!inserted) {
                    treeContainer.appendChild(targetLevel);
                }
            }
            
            // 移动根节点到新的层级容器
            if (rootData.element.parentNode !== targetLevel) {
                targetLevel.appendChild(rootData.element);
            }
            
            // 递归移动所有子节点
            function moveChildren(nodeText) {
                const nodeData = treeData[nodeText];
                if (!nodeData) return;
                
                nodeData.children.forEach(child => {
                    const childData = treeData[child];
                    if (childData && childData.element) {
                        // 确保子节点层级容器存在
                        let childLevel = document.querySelector(`.tree-level[data-level="${childData.level}"]`);
                        if (!childLevel) {
                            childLevel = document.createElement('div');
                            childLevel.className = 'tree-level';
                            childLevel.dataset.level = childData.level;
                            
                            // 找到插入位置
                            const treeContainer = document.getElementById('treeContainer');
                            const levels = treeContainer.querySelectorAll('.tree-level');
                            let inserted = false;
                            
                            for (let i = 0; i < levels.length; i++) {
                                const levelNum = parseInt(levels[i].dataset.level);
                                if (childData.level < levelNum) {
                                    treeContainer.insertBefore(childLevel, levels[i]);
                                    inserted = true;
                                    break;
                                }
                            }
                            
                            if (!inserted) {
                                treeContainer.appendChild(childLevel);
                            }
                        }
                        
                        // 移动子节点到对应层级容器
                        if (childData.element.parentNode !== childLevel) {
                            childLevel.appendChild(childData.element);
                        }
                    }
                    
                    // 递归处理子节点的子节点
                    moveChildren(child);
                });
            }
            
            // 开始递归移动子节点
            moveChildren(rootText);
            
            // 清理空的层级容器
            cleanupEmptyLevels();
        }
        
        // 清理空的层级容器
        function cleanupEmptyLevels() {
            const treeContainer = document.getElementById('treeContainer');
            const levels = treeContainer.querySelectorAll('.tree-level');
            
            levels.forEach(level => {
                if (level.children.length === 0) {
                    treeContainer.removeChild(level);
                }
            });
        }
        
        // 检查移动节点是否会导致循环引用
        function wouldCauseCycle(movingNodeText, newParentText) {
            // 检查newParentText是否是movingNodeText的子节点
            function isDescendant(nodeText, targetText) {
                const nodeData = treeData[nodeText];
                if (!nodeData) return false;
                
                // 如果找到目标节点，说明存在循环
                if (nodeData.children.includes(targetText)) {
                    return true;
                }
                
                // 递归检查所有子节点
                for (const child of nodeData.children) {
                    if (isDescendant(child, targetText)) {
                        return true;
                    }
                }
                
                return false;
            }
            
            return isDescendant(movingNodeText, newParentText);
        }

        function createTreeNode(text, type, level) {
            const node = document.createElement('div');
            node.className = 'tree-node';
            node.textContent = text;
            node.dataset.type = type;
            node.dataset.level = level;
            node.draggable = true;
            
            // 添加双击删除功能
            node.addEventListener('dblclick', function() {
                deleteNode(text);
            });
            
            // 添加拖拽开始事件，支持拖拽整个子树
            node.addEventListener('dragstart', function(e) {
                e.dataTransfer.setData('text/plain', text);
                e.dataTransfer.setData('text/html', 'tree-node'); // 标记为树节点类型
                e.dataTransfer.effectAllowed = 'move';
                // 设置拖拽时的视觉效果
                this.classList.add('dragging');
                setTimeout(() => {
                    this.classList.remove('dragging');
                }, 0);
            });
            
            // 添加拖放事件
            node.addEventListener('dragover', dragOver);
            node.addEventListener('dragenter', dragEnter);
            node.addEventListener('dragleave', dragLeave);
            node.addEventListener('drop', function(e) {
                e.stopPropagation();
                const droppedText = e.dataTransfer.getData('text/plain');
                const droppedType = e.dataTransfer.getData('text/html');
                
                // 判断是从待归类区拖来的模块还是已在操作区的节点
                if (droppedType === 'tree-node') {
                    // 处理拖拽整个子树的情况
                    moveSubtreeToParent(droppedText, this.textContent.trim());
                } else {
                    // 从待归类区拖来的模块
                    addChildNode(this, droppedText, droppedType);
                }
            });
            
            return node;
        }

        function removeFromDraggable(text) {
            const draggableItems = document.getElementById('draggableItems');
            const items = draggableItems.querySelectorAll('.drag-module');
            
            items.forEach(item => {
                if (item.textContent.trim() === text) {
                    item.style.display = 'none';
                }
            });
        }

        function restoreToDraggable(text) {
            const draggableItems = document.getElementById('draggableItems');
            const items = draggableItems.querySelectorAll('.drag-module');
            
            items.forEach(item => {
                if (item.textContent.trim() === text) {
                    item.style.display = '';
                }
            });
        }

        function findNodeByText(text, container) {
            const nodes = container.querySelectorAll('.tree-node');
            for (let node of nodes) {
                if (node.textContent.trim() === text) {
                    return node;
                }
            }
            return null;
        }

        // 将节点及其子树从操作区移回待归类区
        function moveNodeBackToSorting(text) {
            const nodeData = treeData[text];
            if (!nodeData) return;
            
            // 移除所有子节点（包括递归删除）
            const children = [...nodeData.children]; // 创建副本以避免迭代中修改
            children.forEach(child => {
                deleteNode(child);
            });
            
            // 从父节点的子列表中移除
            if (nodeData.parent) {
                const parentData = treeData[nodeData.parent];
                if (parentData) {
                    parentData.children = parentData.children.filter(child => child !== text);
                }
            }
            
            // 从DOM中移除
            if (nodeData.element && nodeData.element.parentNode) {
                nodeData.element.parentNode.removeChild(nodeData.element);
                
                // 检查是否需要移除空的层级
                const level = nodeData.element.dataset.level;
                const levelElement = document.querySelector(`.tree-level[data-level="${level}"]`);
                if (levelElement && levelElement.children.length === 0) {
                    levelElement.parentNode.removeChild(levelElement);
                }
            }
            
            // 从树数据中删除
            delete treeData[text];
            
            // 恢复到待归类区
            restoreToDraggable(text);
            
            // 更新连线
            updateConnections();
            setTimeout(updateConnections, 50);
            setTimeout(updateConnections, 150);
        }
        
        function deleteNode(text) {
            const nodeData = treeData[text];
            if (!nodeData) return;
            
            // 删除所有子节点
            const children = [...nodeData.children]; // 创建副本以避免迭代中修改
            children.forEach(child => {
                deleteNode(child);
            });
            
            // 从父节点的子列表中移除
            if (nodeData.parent) {
                const parentData = treeData[nodeData.parent];
                if (parentData) {
                    parentData.children = parentData.children.filter(child => child !== text);
                }
            }
            
            // 从DOM中移除
            if (nodeData.element && nodeData.element.parentNode) {
                nodeData.element.parentNode.removeChild(nodeData.element);
                
                // 检查是否需要移除空的层级
                const level = nodeData.element.dataset.level;
                const levelElement = document.querySelector(`.tree-level[data-level="${level}"]`);
                if (levelElement && levelElement.children.length === 0) {
                    levelElement.parentNode.removeChild(levelElement);
                }
            }
            
            // 从树数据中删除
            delete treeData[text];
            
            // 恢复到待归类区
            restoreToDraggable(text);
            
            // 更新连线
            updateConnections();
        }

        function updateConnections() {
            const svg = document.getElementById('connectionSvg');
            svg.innerHTML = '';
            
            // 设置SVG尺寸
            const operationArea = document.getElementById('operationArea');
            const rect = operationArea.getBoundingClientRect();
            svg.setAttribute('width', rect.width);
            svg.setAttribute('height', rect.height);
            
            // 为每个有父节点的节点绘制连线
            Object.keys(treeData).forEach(nodeText => {
                const nodeData = treeData[nodeText];
                if (nodeData.parent) {
                    const parentData = treeData[nodeData.parent];
                    if (parentData && parentData.element && nodeData.element) {
                        // 确保元素可见并且在DOM中
                        if (parentData.element.isConnected && nodeData.element.isConnected) {
                            drawConnection(parentData.element, nodeData.element);
                        }
                    }
                }
            });
        }
        
        // 强制更新连线，确保DOM完全渲染后再绘制
        function forceUpdateConnections() {
            // 立即更新一次
            updateConnections();
            // 使用setTimeout确保DOM更新完成后再次更新
            setTimeout(() => {
                updateConnections();
                // 第三次更新以确保所有连线都正确绘制
                setTimeout(() => {
                    updateConnections();
                }, 200);
            }, 100);
        }

        function drawConnection(parentElement, childElement) {
            const svg = document.getElementById('connectionSvg');
            
            // 确保元素可见
            if (!parentElement.offsetParent || !childElement.offsetParent) {
                return;
            }
            
            // 重新获取元素位置，确保DOM更新后获取最新位置
            const parentRect = parentElement.getBoundingClientRect();
            const childRect = childElement.getBoundingClientRect();
            const operationArea = document.getElementById('operationArea');
            const areaRect = operationArea.getBoundingClientRect();
            
            // 计算相对位置（相对于操作区域）
            const startX = parentRect.right - areaRect.left;
            const startY = parentRect.top + parentRect.height / 2 - areaRect.top;
            const endX = childRect.left - areaRect.left;
            const endY = childRect.top + childRect.height / 2 - areaRect.top;
            
            // 创建贝塞尔曲线
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            
            // 使用贝塞尔曲线使连线更平滑
            const controlPointOffset = (endX - startX) / 2;
            const d = `M ${startX} ${startY} C ${startX + controlPointOffset} ${startY}, ${endX - controlPointOffset} ${endY}, ${endX} ${endY}`;
            
            path.setAttribute('d', d);
            /* 颜色交给 sorting.css 的 .connection-line（原站写死 #3498db，令牌封闭下由 CSS 驱动） */
            path.setAttribute('class', 'connection-line');
            path.setAttribute('stroke-width', '2');
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('stroke-linejoin', 'round');
            
            // 添加连线到SVG
            svg.appendChild(path);
        }

        function clearAll() {
            // 清空操作区
            const treeContainer = document.getElementById('treeContainer');
            treeContainer.innerHTML = '';
            
            // 清空SVG连线
            const svg = document.getElementById('connectionSvg');
            svg.innerHTML = '';
            
            // 重置树数据
            treeData = {};
            
            // 恢复所有待归类项
            const draggableItems = document.querySelectorAll('.drag-module');
            draggableItems.forEach(item => {
                item.style.display = '';
            });
            
            // 隐藏结果提示
            const resultMessage = document.getElementById('resultMessage');
            resultMessage.style.display = 'none';
        }

        function resetAll() {
            clearAll();
        }

        function checkAnswer() {
            const resultMessage = document.getElementById('resultMessage');
            let isCorrect = true;
            let errorMessages = [];
            
            // 检查是否包含所有必要的节点
            const allItems = document.querySelectorAll('.drag-module');
            const usedItems = [];
            
            allItems.forEach(item => {
                if (item.style.display === 'none') {
                    usedItems.push(item.textContent.trim());
                }
            });
            
            // 检查层次结构
            Object.keys(correctHierarchy).forEach(parent => {
                if (treeData[parent]) {
                    const expectedChildren = correctHierarchy[parent];
                    const actualChildren = treeData[parent].children;
                    
                    // 检查每个预期的子节点是否存在
                    expectedChildren.forEach(child => {
                        if (!actualChildren.includes(child)) {
                            isCorrect = false;
                            errorMessages.push(`错误：「${parent}」缺少子节点「${child}」`);
                        }
                    });
                    
                    // 检查是否有多余的子节点
                    actualChildren.forEach(child => {
                        if (!expectedChildren.includes(child)) {
                            isCorrect = false;
                            errorMessages.push(`错误：「${parent}」不应该包含子节点「${child}」`);
                        }
                    });
                }
            });
            
            // 检查根节点是否正确
            const level0Nodes = document.querySelectorAll('.tree-level[data-level="0"] .tree-node');
            if (level0Nodes.length !== 1 || level0Nodes[0].textContent.trim() !== '计算机系统') {
                isCorrect = false;
                errorMessages.push('错误：根节点必须是「计算机系统」且只能有一个根节点');
            }
            
            // 显示结果
            resultMessage.style.display = 'block';
            
            if (isCorrect) {
                resultMessage.className = 'result-message correct';
                resultMessage.innerHTML = '<h3><i class="cw-icon" data-lucide="CircleCheck" data-lucide-size="18"></i> 恭喜！你的归类完全正确！</h3><p>你成功构建了计算机组成部分的正确层次结构。</p>';
            } else {
                resultMessage.className = 'result-message incorrect';
                resultMessage.innerHTML = `<h3><i class="cw-icon" data-lucide="CircleX" data-lucide-size="18"></i> 归类有错误</h3><ul>${errorMessages.map(msg => `<li>${msg}</li>`).join('')}</ul>`;
            }

            /* 结果文案里带图标，插入 DOM 后渲染一次（正确/错误都要，否则答对时图标是空壳） */
            if (window.CoursewareKit && window.CoursewareKit.renderIcons) {
                window.CoursewareKit.renderIcons();
            }
        }

        // 窗口大小改变时更新连线
        window.addEventListener('resize', updateConnections);
        
        // 页面加载完成后初始化
        window.addEventListener('DOMContentLoaded', initDragAndDrop);
