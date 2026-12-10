/* memlayoutdrag.js —— 内存显示布局一：把一维线性内存行拖到二维调试器视图
   迁移自 .cache/originals/memlayoutdrag.html，判定与拖拽逻辑保持原样：
   memoryData / generateMemoryData / createCellElement / initialize /
   handleDragStart / handleDragEnd / handleDragOver / handleDragLeave / handleDrop。
   成功条件仍是 draggedRowIndex === targetRowIndex 且目标槽未 dropped。 */

const linearContainer = document.getElementById('linear-container');
const gridContainer = document.getElementById('grid-container');
const resetButton = document.getElementById('reset-btn');

const TOTAL_CELLS = 256;
const CELLS_PER_ROW = 16;
const NUM_ROWS = TOTAL_CELLS / CELLS_PER_ROW;

let memoryData = [];
let draggedElement = null;

function generateMemoryData() {
    memoryData = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
        const address = '0x' + i.toString(16).padStart(4, '0').toUpperCase();
        const value = Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase();
        memoryData.push({ address, value });
    }
}

function createCellElement({ address, value }) {
    const cell = document.createElement('div');
    cell.className = 'memory-cell';

    const addrEl = document.createElement('div');
    addrEl.className = 'cell-address';
    addrEl.textContent = address;

    const valEl = document.createElement('div');
    valEl.className = 'cell-value';
    valEl.textContent = value;

    cell.appendChild(addrEl);
    cell.appendChild(valEl);
    return cell;
}

function initialize() {
    // Clear containers
    linearContainer.innerHTML = '';
    gridContainer.innerHTML = '';

    generateMemoryData();

    // Populate Linear View
    for (let i = 0; i < NUM_ROWS; i++) {
        const row = document.createElement('div');
        row.className = 'linear-row';
        row.draggable = true;
        row.dataset.rowIndex = i;

        const rowData = memoryData.slice(i * CELLS_PER_ROW, (i + 1) * CELLS_PER_ROW);
        rowData.forEach(cellData => {
            row.appendChild(createCellElement(cellData));
        });

        row.addEventListener('dragstart', handleDragStart);
        row.addEventListener('dragend', handleDragEnd);

        linearContainer.appendChild(row);
    }

    // Populate Grid View
    for (let i = 0; i < NUM_ROWS; i++) {
        const dropZone = document.createElement('div');
        dropZone.className = 'drop-zone';
        dropZone.dataset.rowIndex = i;

        const addressLabel = document.createElement('div');
        addressLabel.className = 'row-address-label';
        const startAddress = (i * CELLS_PER_ROW).toString(16).padStart(4, '0').toUpperCase();
        addressLabel.textContent = `0x${startAddress}`;

        dropZone.appendChild(addressLabel);

        dropZone.addEventListener('dragover', handleDragOver);
        dropZone.addEventListener('dragleave', handleDragLeave);
        dropZone.addEventListener('drop', handleDrop);

        gridContainer.appendChild(dropZone);
    }
}

function handleDragStart(e) {
    draggedElement = e.target;
    e.dataTransfer.setData('text/plain', e.target.dataset.rowIndex);
    setTimeout(() => {
        e.target.classList.add('dragging');
    }, 0);
}

function handleDragEnd(e) {
    draggedElement.classList.remove('dragging');
    draggedElement = null;
}

function handleDragOver(e) {
    e.preventDefault();
    const targetDropZone = e.currentTarget;
    if (targetDropZone.classList.contains('drop-zone') && !targetDropZone.classList.contains('dropped')) {
         targetDropZone.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    const targetDropZone = e.currentTarget;
    targetDropZone.classList.remove('drag-over');

    const draggedRowIndex = e.dataTransfer.getData('text/plain');
    const targetRowIndex = targetDropZone.dataset.rowIndex;

    // Only allow drop if the row index matches and the zone is not already filled
    if (draggedRowIndex === targetRowIndex && !targetDropZone.classList.contains('dropped')) {
        const draggedRow = document.querySelector(`.linear-row[data-row-index="${draggedRowIndex}"]`);
        if (draggedRow) {
            draggedRow.draggable = false;
            draggedRow.style.cursor = 'default';
            draggedRow.style.border = '2px solid transparent';
            targetDropZone.appendChild(draggedRow);
            targetDropZone.classList.add('dropped');
        }
    }
}

resetButton.addEventListener('click', initialize);

// Initial setup
document.addEventListener('DOMContentLoaded', initialize);
